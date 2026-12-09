/** Etapa 1: coleta manual. Não instala gatilhos e não envia mensagens. */
var RADAR_HEADERS = {
  'Configurações': ['chave', 'valor', 'observacao'],
  'Calendário': ['id','evento','origem','tipo','publicos','pauta','antecedenciaSemanas','regra','data2026','data2027','fonte','status'],
  'Notícias': ['id','chave','titulo','resumo','url','fonte','publicacao','coleta','diaColeta','estado','diaSelecao','temasColeta'],
  'Oportunidades': ['id','chave','titulo','origem','dataReferencia','dataExibicao','fonte','coleta','estado','categoria','prioridade','explicacao'],
  'Execuções': ['instante','tipo','estado','detalhe'],
  'Análises': ['entrada','oportunidade','instante','dados'],
  'Calibração': ['instante','rubrica','modelo','caso','estado','comparacao'],
  'Entregas': ['chave','tipo','periodo','estado','instante','mensagem','itens','detalhe','tentarApos']
};
function radarBook() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Configure SPREADSHEET_ID nas propriedades do script.');
  return SpreadsheetApp.openById(id);
}
function readRows(book, name) {
  var sheet = book.getSheetByName(name);
  if (!sheet) throw new Error('Aba ausente: ' + name);
  var headers = RADAR_HEADERS[name];
  var actual = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  if (JSON.stringify(actual) !== JSON.stringify(headers)) throw new Error('Cabeçalho incompatível: ' + name);
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues().map(function (row) {
    var object = {}; headers.forEach(function (key, i) { object[key] = row[i]; }); return object;
  });
}
function radarValues(name, records) {
  return records.map(function (record) { return RADAR_HEADERS[name].map(function (h) {
    var v = record[h] === undefined ? '' : record[h];
    // Textos externos nunca podem se tornar fórmulas da planilha.
    return typeof v === 'string' && /^[=+@-]/.test(v) ? "'" + v : v;
  }); });
}
function appendRadar(book, name, records) {
  if (!records.length) return;
  var sheet = book.getSheetByName(name), headers = RADAR_HEADERS[name];
  var values = radarValues(name, records);
  var end = sheet.getLastRow() + values.length;
  if (end > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), end - sheet.getMaxRows());
  sheet.getRange(sheet.getLastRow() + 1, 1, values.length, headers.length).setValues(values);
  SpreadsheetApp.flush();
}
function logRadar(book, type, status, detail) {
  appendRadar(book, 'Execuções', [{instante: new Date().toISOString(), tipo: type, estado: status, detalhe: detail}]);
}
function radarConfig(book) {
  var conf = {};
  readRows(book, 'Configurações').forEach(function (row) { conf[row.chave] = String(row.valor); });
  return conf;
}
function radarTetoSuspenso(book, config) {
  var start = Date.parse(config.SUSPENDER_TETO_ATE_ALERTA_DESDE);
  if (!Number.isFinite(start) || start > Date.now()) return false;
  return !readRows(book, 'Entregas').some(function (row) {
    return row.tipo === 'ALERTA' && row.estado === 'ENVIADO' && Date.parse(row.instante) >= start;
  });
}
function radarReadFeeds(feeds) {
  var result = {items:[], errors:[], googleAlertsLidos:0};
  var requests = [];
  feeds.forEach(function (feed, index) {
    if (!/^https:\/\//.test(feed.url || '')) {
      result.errors.push('Fonte ' + index + ': URL HTTPS inválida');
      return;
    }
    requests.push({feed:feed, index:index, request:{url:feed.url, muteHttpExceptions:true}});
  });
  function read(entry, response) {
    try {
      var status = response.getResponseCode();
      if (status !== 200) throw new Error('HTTP ' + status);
      result.items = result.items.concat(parseFeedXml(response.getContentText(), entry.feed.nome || 'Fonte ' + entry.index));
      if (isRadarGoogleAlerts(entry.feed.url)) result.googleAlertsLidos++;
    } catch (error) {
      result.errors.push('Fonte ' + entry.index + ': ' + (String(error.message).match(/HTTP \d+/) || ['falha de leitura/XML'])[0]);
    }
  }
  function readOne(entry) {
    var response;
    try { response = UrlFetchApp.fetch(entry.feed.url, {muteHttpExceptions:true}); }
    catch (error) {
      result.errors.push('Fonte ' + entry.index + ': falha de conexão');
      return;
    }
    read(entry, response);
  }
  for (var offset = 0; offset < requests.length; offset += 10) {
    var batch = requests.slice(offset, offset + 10);
    if (batch.length === 1) {
      readOne(batch[0]);
      continue;
    }
    var responses;
    try { responses = UrlFetchApp.fetchAll(batch.map(function (entry) { return entry.request; })); }
    catch (error) {
      batch.forEach(readOne);
      continue;
    }
    batch.forEach(function (entry, index) { read(entry, responses[index]); });
  }
  return result;
}

function collectRadar(save, scheduled, testFeed) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) throw new Error('Outra coleta está em execução.');
  try {
    var book = radarBook(), config = radarConfig(book);
    if (config.FILTROS_CONFIRMADOS !== 'SIM') throw new Error('Preencha os filtros e marque FILTROS_CONFIRMADOS como SIM. Os grupos de FILTROS_JSON serão usados na seleção.');
    var rules = JSON.parse(config.FILTROS_JSON || '[]');
    if (!Array.isArray(rules) || !rules.length || rules.some(function (r) {
      return !r.tema || !Array.isArray(r.clauses) || !r.clauses.length || r.clauses.some(function (c) {
        return !Array.isArray(c.all) || !c.all.length || c.all.some(function (g) { return !Array.isArray(g) || !g.length; });
      });
    })) throw new Error('Configure os cinco grupos de FILTROS_JSON.');
    var feeds = radarFeeds(config);
    if (!feeds.length) throw new Error('Configure ao menos um feed.');
    if (!save && testFeed) feeds.push(testFeed);
    var now = new Date(), today = Utilities.formatDate(now, 'America/Sao_Paulo', 'yyyy-MM-dd');
    var noDailyLimit = radarTetoSuspenso(book, config);
    var existing = readRows(book, 'Notícias'), opportunities = readRows(book, 'Oportunidades');
    existing.forEach(function (row) {
      // O Sheets pode interpretar os dias ISO gravados como células de data.
      if (row.diaSelecao instanceof Date) {
        row.diaSelecao = Utilities.formatDate(row.diaSelecao, 'America/Sao_Paulo', 'yyyy-MM-dd');
      }
    });
    var feedsRead = radarReadFeeds(feeds);
    var items = feedsRead.items, errors = feedsRead.errors;
    // Ordem determinística: publicações mais recentes primeiro, URL para desempate.
    items.sort(function (a, b) {
      return (Date.parse(b.published) || 0) - (Date.parse(a.published) || 0) || String(a.url).localeCompare(String(b.url));
    });
    var selection = RadarCore.selectNews(items, existing.map(function (r) { return r.chave; }),
      RadarCore.terms(config.TERMOS_INCLUSAO), RadarCore.terms(config.TERMOS_EXCLUSAO), Number.MAX_SAFE_INTEGER, rules);
    var news = selection.items.map(function (item) { return {id: Utilities.getUuid(), chave: item.key,
      titulo: item.title, resumo: item.summary.length > 40000 ? item.summary.slice(0, 39960) + ' [texto limitado; consultar fonte]' : item.summary, url: item.url, fonte: item.source,
      publicacao: item.published, coleta: now.toISOString(), diaColeta: today, estado: 'NA_FILA', diaSelecao: '', temasColeta: RadarCore.matchesRules(item, rules).join('; ')}; });
    var chosen = new Set(RadarCore.queueSelection(existing.concat(news), today,
      RadarCore.terms(config.TERMOS_INCLUSAO), RadarCore.terms(config.TERMOS_EXCLUSAO), rules, noDailyLimit));
    news.forEach(function (row) { if (chosen.has(row.chave)) { row.estado = 'AGUARDANDO_ANALISE'; row.diaSelecao = today; } });
    var calendar = [], calendarPending = 0, keys = new Set(opportunities.map(function (r) { return r.chave; }));
    readRows(book, 'Calendário').forEach(function (event) {
      ['data2026', 'data2027'].forEach(function (key) {
        if (event[key] instanceof Date) event[key] = Utilities.formatDate(event[key], 'America/Sao_Paulo', 'yyyy-MM-dd');
      });
      var selected = RadarCore.calendarSelection(event, today);
      if (!selected.eligible) { calendarPending++; return; }
      if (keys.has(selected.key)) return;
      keys.add(selected.key);
      calendar.push({id: Utilities.getUuid(), chave: selected.key, titulo: selected.referenceOnly ? String(event.evento).replace(/\s*\([^)]*\)\s*$/, '') : event.evento,
        origem: 'CALENDARIO', dataReferencia: selected.date, dataExibicao: selected.display,
        fonte: event.fonte, coleta: now.toISOString(), estado: 'AGUARDANDO_ANALISE'});
    });
    var summary = {modo: save ? 'GRAVACAO' : 'SIMULACAO', noticias: news.length, calendario: calendar.length,
      tetoDiarioSuspenso:noDailyLimit,
      selecionadasParaAnalise: chosen.size, naFila: existing.concat(news).filter(function (r) { return r.estado === 'NA_FILA' && !chosen.has(r.chave); }).length, calendarioNaoSelecionado: calendarPending, googleAlertsLidos: feedsRead.googleAlertsLidos, falhas: errors};
    if (save) {
      // Persistir os dados antes do log permite retomar após falha parcial sem repetir URLs.
      appendRadar(book, 'Notícias', news);
      existing.forEach(function (row, index) {
        if (chosen.has(row.chave)) book.getSheetByName('Notícias').getRange(index + 2, 10, 1, 2)
          .setValues([['AGUARDANDO_ANALISE', today]]);
      });
      SpreadsheetApp.flush();
      appendRadar(book, 'Oportunidades', calendar);
      logRadar(book, scheduled ? 'COLETA_AGENDADA' : 'COLETA_MANUAL', errors.length ? 'PARCIAL' : 'OK', JSON.stringify(summary));
    }
    console.log(JSON.stringify(summary));
    return summary;
  } finally { lock.releaseLock(); }
}
function isRadarGoogleAlerts(url) {
  return /^https:\/\/(www\.)?google\.com(?:\.br)?\/alerts\/feeds\/[^\s]+$/i.test(url || '');
}
function radarFeeds(config) {
  var feeds = JSON.parse(config.FEEDS_JSON || '[]');
  if (!Array.isArray(feeds)) throw new Error('FEEDS_JSON precisa ser uma lista de fontes.');
  var alerts = (config.GOOGLE_ALERTS_RSS || '').split(/\s+/).filter(Boolean);
  if (alerts.some(function (url) { return !isRadarGoogleAlerts(url); })) {
    throw new Error('Use os endereços RSS do Google Alerts em GOOGLE_ALERTS_RSS.');
  }
  var seen = new Set(feeds.map(function (feed) { return feed.url; }));
  alerts.forEach(function (url, index) {
    if (seen.has(url)) return;
    seen.add(url);
    feeds.push({nome:'Google Alerts ' + (index + 1), url:url});
  });
  return feeds;
}
function simularColeta() { return collectRadar(false); }
function executarColetaManual() { return collectRadar(true); }
function diagnosticarConfiguracao() {
  var book = radarBook(), config = radarConfig(book);
  ['Calendário','Notícias','Oportunidades','Execuções'].forEach(function (name) { readRows(book, name); });
  var result = {planilha: book.getId(), filtrosConfirmados: config.FILTROS_CONFIRMADOS === 'SIM',
    limiteDiario: 10, automacaoAtiva: !!PropertiesService.getScriptProperties().getProperty('RADAR_GATILHO'), etapa: 1};
  console.log(JSON.stringify(result)); return result;
}
