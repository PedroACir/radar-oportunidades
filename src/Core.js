/** Regras puras da etapa 1. Datas civis em ISO (YYYY-MM-DD). */
var RadarCore = (function () {
  function normalize(text) {
    return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }
  function plain(text) {
    return String(text || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&')
      .replace(/&#(x[0-9a-f]+|[0-9]+);/gi, function (_, n) { var code = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n); return code >= 0 && code <= 1114111 ? String.fromCodePoint(code) : ''; }).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function canonicalUrl(raw) {
    var text = plain(raw), match = text.match(/^https?:\/\/([^/?#]+)([^?#]*)(?:\?([^#]*))?/i);
    if (!match) return '';
    // Google Alerts costuma encapsular a URL de destino.
    if (/^(www\.)?google\.[a-z.]+$/i.test(match[1]) && match[2] === '/url') {
      var target = (match[3] || '').split('&').find(function (p) { return /^(url|q)=/.test(p); });
      if (target) {
        try { return canonicalUrl(decodeURIComponent(target.substring(target.indexOf('=') + 1))); }
        catch (e) { return ''; }
      }
    }
    var query = (match[3] || '').split('&').filter(function (p) {
      return p && !/^(utm_[^=]*|fbclid|gclid)=/i.test(p);
    }).sort().join('&');
    return 'https://' + match[1].toLowerCase().replace(/:443$/, '') + (match[2] || '/') + (query ? '?' + query : '');
  }
  function terms(value) { return String(value || '').split(';').map(normalize).filter(Boolean); }
  function contains(text, phrase) {
    var escaped = normalize(phrase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return escaped && new RegExp('(?:^|[^a-z0-9])' + escaped + '(?:$|[^a-z0-9])').test(text);
  }
  function matchesRules(item, rules) {
    var title = normalize(plain(item.title));
    var text = title + ' ' + normalize(plain(item.summary));
    var headlineRequired = isGoogleAlertNews(item);
    return rules.filter(function (rule) {
      return rule.clauses.some(function (clause) {
        return !(clause.exclude || []).some(function (term) { return contains(text, term); }) &&
          clause.all.every(function (group) { return group.some(function (term) { return contains(text, term); }); }) &&
          (!headlineRequired || clause.all.some(function (group) {
            return group.some(function (term) { return contains(title, term); });
          }));
      });
    }).map(function (rule) { return rule.tema; });
  }
  function isGoogleAlertNews(item) {
    return /^google alerts\b/i.test(item.source || '') ||
      /^https:\/\/(www\.)?google\.com(?:\.br)?\/url(?:\?|$)/i.test(item.url || '');
  }
  function allowed(item, include, exclude, rules) {
    var text = normalize(plain(item.title) + ' ' + plain(item.summary));
    return !exclude.some(function (x) { return contains(text, x); }) &&
      (!include.length || include.some(function (x) { return contains(text, x); })) &&
      (!rules || !rules.length || matchesRules(item, rules).length > 0);
  }
  function dayNumber(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return NaN;
    var date = new Date(iso + 'T00:00:00Z');
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso ? NaN : date.getTime() / 86400000;
  }
  function iso(date) { return date.toISOString().slice(0, 10); }
  function shift(date, days) { return iso(new Date((dayNumber(date) + days) * 86400000)); }
  function dateOf(year, month, day) {
    var text = year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    return Number.isFinite(dayNumber(text)) ? text : '';
  }
  function calendarSelection(event, today) {
    if (!Number.isFinite(dayNumber(today))) throw new Error('Data de referência inválida.');
    var status = normalize(event.status), title = normalize(event.evento), rule = normalize(event.regra);
    var school = title.includes('volta as aulas');
    var pending = !status || /conferir|confirmar|previsao|proposta|a definir|calculad|divergencia/.test(status);
    var reference = false, date = '';
    var dates = [event.data2026, event.data2027].filter(function (d) { return Number.isFinite(dayNumber(d)); }).sort();
    if (school && pending) {
      var source = dates.find(function (d) { return d.slice(0, 4) >= today.slice(0, 4); });
      if (source) { date = source.slice(0, 4) + '-01-01'; reference = true; }
    } else if (pending) {
      return {eligible: false, reason: 'SEM_DATA_CONFIRMADA'};
    } else if (/^mensal/.test(rule)) {
      // O calendário recebido contém somente a recorrência mensal do dia 20.
      if (!/dia 20/.test(rule)) return {eligible: false, reason: 'REGRA_MENSAL_NAO_SUPORTADA'};
      var y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
      date = dateOf(y, m, 20);
      if (date < today) date = dateOf(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 20);
    } else {
      // Não extrapolar para anos sem data registrada nem repetir eventos únicos.
      date = dates.find(function (d) { return d >= today; }) || '';
    }
    if (!date) return {eligible: false, reason: 'SEM_OCORRENCIA'};
    var weeks = Number(event.antecedenciaSemanas) || 0, windowDays = Math.max(60, weeks * 7);
    var remaining = dayNumber(date) - dayNumber(today);
    return {eligible: remaining >= 0 && remaining <= windowDays, date: date,
      display: reference ? 'janeiro' : date, referenceOnly: reference,
      days: remaining, windowDays: windowDays, reason: remaining < 0 ? 'PASSADO' : remaining > windowDays ? 'FORA_DA_JANELA' : 'NA_JANELA',
      key: event.id + ':' + date};
  }
  function selectNews(items, knownKeys, include, exclude, limit, rules) {
    var seen = new Set(knownKeys), selected = [], overflow = 0;
    items.forEach(function (item) {
      var key = canonicalUrl(item.url);
      if (!key || seen.has(key) || !allowed(item, include, exclude, rules)) return;
      seen.add(key);
      if (selected.length >= limit) { overflow++; return; }
      selected.push(Object.assign({}, item, {key: key, title: plain(item.title), summary: plain(item.summary)}));
    });
    return {items: selected, overflow: overflow};
  }
  function queueSelection(rows, today, include, exclude, rules, noDailyLimit) {
    var used = rows.filter(function (r) {
      return noDailyLimit ? r.estado === 'AGUARDANDO_ANALISE' : r.diaSelecao === today;
    }).length;
    return rows.filter(function (r) {
      return r.estado === 'NA_FILA' && allowed({title:r.titulo, summary:r.resumo, source:r.fonte, url:r.url}, include, exclude, rules);
    }).sort(function (a,b) { return String(a.coleta).localeCompare(String(b.coleta)) || String(a.chave).localeCompare(String(b.chave)); })
      .slice(0, Math.max(0, 10 - used)).map(function (r) { return r.chave; });
  }
  return {matchesRules: matchesRules, isGoogleAlertNews:isGoogleAlertNews, queueSelection: queueSelection, normalize: normalize, plain: plain, canonicalUrl: canonicalUrl, terms: terms,
    allowed: allowed, dayNumber: dayNumber, shift: shift, calendarSelection: calendarSelection, selectNews: selectNews};
}());
if (typeof module !== 'undefined') module.exports = RadarCore;
