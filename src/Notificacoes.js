var RADAR_DELIVERIES = 'Entregas';

function radarMonth(yearMonth) {
  var start = yearMonth + '-01';
  if (!Number.isFinite(RadarCore.dayNumber(start))) throw new Error('Informe o mês no formato YYYY-MM.');
  var next = RadarCore.shift(start, 32).slice(0, 7) + '-01';
  var last = RadarCore.shift(next, -1);
  return {month:yearMonth, start:new Date(start + 'T00:00:00-03:00').toISOString(),
    cutoff:new Date(last + 'T18:00:00-03:00').toISOString(), next:next.slice(0, 7)};
}

function radarSlackWebhook(props) {
  var url = props.getProperty('SLACK_WEBHOOK_URL');
  if (!/^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/[A-Za-z0-9_-]+$/.test(url || '')) {
    throw new Error('Configure SLACK_WEBHOOK_URL para o canal #radar-oportunidades.');
  }
  return url;
}

function radarSlackTestKey(webhook) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, webhook);
  return 'TESTE_SLACK:' + Utilities.base64EncodeWebSafe(digest);
}

function testarWebhookRadar() {
  return radarLocked(function () {
    var props = PropertiesService.getScriptProperties();
    var webhook = radarSlackWebhook(props);
    var book = radarBook(), rows = radarEnsureSheet(book, RADAR_DELIVERIES);
    var key = radarSlackTestKey(webhook);
    var index = rows.findIndex(function (row) { return row.chave === key; });
    if (index === -1) {
      index = rows.length;
      var job = {chave:key, tipo:'TESTE_SLACK', estado:'PENDENTE', itens:'[]',
        mensagem:'Radar de Oportunidades | Teste de integração\n\nEsta mensagem confirma que o Radar consegue publicar neste canal.'};
      appendRadar(book, RADAR_DELIVERIES, [job]);
      rows.push(job);
    }
    var row = rows[index];
    row.index = index + 2;
    if (row.estado === 'PENDENTE') radarSendPending(book, [row], webhook, 'TESTE_SLACK');
    return {estado:row.estado, detalhe:row.detalhe || ''};
  });
}

function ativarEnvioSlackRadar() {
  return radarLocked(function () {
    var props = PropertiesService.getScriptProperties();
    var webhook = radarSlackWebhook(props);
    var book = radarBook(), triggerId = props.getProperty('RADAR_GATILHO');
    var active = ScriptApp.getProjectTriggers().some(function (trigger) {
      return trigger.getHandlerFunction() === 'executarCicloRadar' && trigger.getUniqueId() === triggerId;
    });
    if (!active) throw new Error('Ative a automação em prévia com a conta que vai manter o gatilho.');
    var key = radarSlackTestKey(webhook);
    var confirmed = radarEnsureSheet(book, RADAR_DELIVERIES).some(function (row) {
      return row.chave === key && row.estado === 'ENVIADO';
    });
    if (!confirmed) throw new Error('Teste o webhook atual no menu Radar e confira a mensagem no canal.');
    var validation = readRows(book, 'Execuções').reverse().find(function (row) {
      return row.tipo === 'VALIDACAO_ANALISE_PREVIA';
    });
    if (!validation || validation.estado !== 'OK') {
      throw new Error('O envio depende de uma notícia e uma ocorrência do calendário analisadas pelo Gemini. Confira a validação na aba Execuções.');
    }
    props.setProperty('SLACK_ENVIO_ATIVO', 'SIM');
    logRadar(book, 'ATIVACAO_SLACK', 'OK', 'Envio automático habilitado no gatilho do Radar.');
  });
}

function radarMessage(row, alerted) {
  var lines = [String(row.titulo).slice(0, 300), row.categoria + ' | Prioridade ' + row.prioridade + (alerted ? ' | já alertado' : ''),
    row.resumo, row.explicacao];
  if (row.prazo || row.dataExibicao) lines.push('Prazo ou data: ' + (row.prazo || row.dataExibicao));
  if (row.fontes.length) lines.push('Fonte: ' + row.fontes[row.fontes.length - 1]);
  return lines.join('\n').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function radarAlertJobs(snapshots, deliveries, now) {
  var existing = new Set(deliveries.map(function (row) { return row.chave; }));
  var unresolved = new Set(deliveries.filter(function (row) {
    return row.tipo === 'ALERTA' && ['EM_ENVIO','INCERTO'].includes(row.estado);
  }).map(function (row) { return row.periodo; }));
  return Array.from(snapshots.values()).filter(function (row) {
    return row.prioridade === 'Alta' && !existing.has('ALERTA:' + row.alerta) && !unresolved.has(row.chave);
  }).map(function (row) {
    var late = Date.parse(now) - Date.parse(row.alertaColeta) > 5 * 86400000;
    return {chave:'ALERTA:' + row.alerta, tipo:'ALERTA', periodo:row.chave, estado:'PENDENTE',
      mensagem:'Radar de Oportunidades | Alerta\n\n' + radarMessage(row, false), itens:'[]',
      detalhe:late ? 'Prazo de cinco dias excedido' : ''};
  });
}

function radarDigestJobs(period, journal, deliveries) {
  if (deliveries.some(function (row) { return row.tipo === 'RESUMO' && row.periodo === 'MES:' + period.month; })) return [];
  var included = new Set();
  var alerts = new Set();
  deliveries.forEach(function (row) {
    if (row.tipo === 'RESUMO') JSON.parse(row.itens || '[]').forEach(function (key) { included.add(key); });
    if (row.tipo === 'ALERTA' && row.estado === 'ENVIADO') alerts.add(row.periodo);
  });
  var lastCutoff = radarMonth(period.month.slice(5) === '01'
    ? String(Number(period.month.slice(0,4)) - 1) + '-12'
    : period.month.slice(0,5) + String(Number(period.month.slice(5)) - 1).padStart(2, '0')).cutoff;
  var rows = Array.from(radarSnapshots(journal, period.cutoff).values()).filter(function (row) {
    return !included.has(row.revisao) && (row.coleta >= period.start || row.disponivel > lastCutoff);
  });
  var parts = [{text:[], items:[]}];
  rows.forEach(function (row) {
    var message = radarMessage(row, alerts.has(row.chave)).slice(0, 3000);
    var part = parts[parts.length - 1];
    if (part.text.join('\n\n').length + message.length > 3500) {
      part = {text:[], items:[]};
      parts.push(part);
    }
    part.text.push(message);
    part.items.push(row.revisao);
  });
  return parts.map(function (part, index) {
    var title = 'Radar de Oportunidades | Resumo ' + period.month + (parts.length > 1 ? ' (' + (index + 1) + '/' + parts.length + ')' : '');
    return {chave:'RESUMO:' + period.month + ':' + (index + 1), tipo:'RESUMO', periodo:'MES:' + period.month,
      estado:'PENDENTE', mensagem:title + '\n\n' + (part.text.join('\n\n') || 'Nenhuma oportunidade no período.'),
      itens:JSON.stringify(part.items)};
  });
}

function radarDeliveryStatus(book, row, state, detail, retryAt) {
  var sheet = book.getSheetByName(RADAR_DELIVERIES);
  var updated = Object.assign({}, row, {estado:state, instante:new Date().toISOString(),
    detalhe:detail, tentarApos:retryAt || ''});
  sheet.getRange(row.index, 4, 1, 6).setValues([radarValues(RADAR_DELIVERIES, [updated])[0].slice(3)]);
  SpreadsheetApp.flush();
  row.estado = state;
  row.detalhe = detail;
  row.tentarApos = updated.tentarApos;
}

function radarSendPending(book, deliveries, webhook, type) {
  var count = 0;
  var late = 0;
  var failures = 0;
  for (var row of deliveries) {
    if (row.tipo !== type || row.estado !== 'PENDENTE' || Date.parse(row.tentarApos) > Date.now()) continue;
    if (count >= 8) break;
    var prior = row.detalhe || '';
    radarDeliveryStatus(book, row, 'EM_ENVIO', prior);
    var status, body, retryAfter;
    try {
      var response = UrlFetchApp.fetch(webhook, {method:'post', contentType:'application/json',
        followRedirects:false, muteHttpExceptions:true,
        payload:JSON.stringify({text:row.mensagem, mrkdwn:false, unfurl_links:false, unfurl_media:false})});
      status = response.getResponseCode();
      body = response.getContentText().trim();
      retryAfter = response.getHeaders()['Retry-After'];
    } catch (error) {
      status = 0;
    }
    if (status === 200 && body === 'ok') {
      radarDeliveryStatus(book, row, 'ENVIADO', prior);
      if (/cinco dias excedido/.test(prior)) late++;
      count++;
      continue;
    }
    // Respostas 4xx rejeitam a mensagem. Timeout e 5xx podem ocultar uma entrega.
    var rejected = status >= 400 && status < 500;
    var retry = status === 429 ? new Date(Date.now() + (Number(retryAfter) || 60) * 1000).toISOString() : '';
    var sla = /cinco dias excedido/.test(prior) ? ' Prazo de cinco dias excedido.' : '';
    radarDeliveryStatus(book, row, rejected ? 'PENDENTE' : 'INCERTO',
      (status ? 'Slack HTTP ' + status : 'Falha de comunicação com Slack') + sla, retry);
    failures++;
    break;
  }
  return {enviadas:count, falhas:failures, foraDoPrazo:late};
}

function simularNotificacoes() {
  var book = radarBook();
  var journal = book.getSheetByName(RADAR_ANALYSIS) ? readRows(book, RADAR_ANALYSIS) : [];
  var deliveries = book.getSheetByName(RADAR_DELIVERIES) ? readRows(book, RADAR_DELIVERIES) : [];
  var now = new Date();
  var period = radarMonth(radarDay(now).slice(0, 7));
  var preview = {
    alertas:radarAlertJobs(radarSnapshots(journal), deliveries, now.toISOString()).map(function (row) { return row.mensagem; }),
    resumo:deliveries.filter(function (row) { return row.tipo === 'RESUMO' && row.periodo === 'MES:' + period.month; })
      .concat(radarDigestJobs(period, journal, deliveries)).map(function (row) { return row.mensagem; })
  };
  console.log(JSON.stringify(preview));
  return preview;
}

function registrarEntregaConferida(chave, entregue) {
  if (!chave || typeof entregue !== 'boolean') throw new Error('Informe a chave e se a mensagem foi entregue.');
  return radarLocked(function () {
    var book = radarBook();
    var rows = readRows(book, RADAR_DELIVERIES);
    var index = rows.findIndex(function (row) { return row.chave === chave; });
    var row = rows[index];
    if (!row || !['INCERTO','EM_ENVIO'].includes(row.estado)) throw new Error('A entrega não está aguardando conferência.');
    row.index = index + 2;
    radarDeliveryStatus(book, row, entregue ? 'ENVIADO' : 'PENDENTE', 'Conferência manual no Slack');
  });
}

function radarNotify(now, allowDigest) {
  return radarLocked(function () {
    var book = radarBook(), props = PropertiesService.getScriptProperties();
    if (props.getProperty('SLACK_ENVIO_ATIVO') !== 'SIM') return {estado:'ENVIO_DESATIVADO'};
    var webhook = radarSlackWebhook(props);
    var journal = radarEnsureSheet(book, RADAR_ANALYSIS);
    var deliveries = radarEnsureSheet(book, RADAR_DELIVERIES);
    function appendJobs(jobs) {
      appendRadar(book, RADAR_DELIVERIES, jobs);
      deliveries = deliveries.concat(jobs);
      deliveries.forEach(function (row, index) { row.index = index + 2; });
    }
    deliveries.forEach(function (row, index) { row.index = index + 2; });
    var snapshots = radarSnapshots(journal);
    deliveries.filter(function (row) { return row.tipo === 'ALERTA' && row.estado === 'PENDENTE'; })
      .forEach(function (row) {
        var current = snapshots.get(row.periodo);
        if (current && current.prioridade === 'Alta' && row.chave === 'ALERTA:' + current.alerta) {
          if (Date.parse(now) - Date.parse(current.alertaColeta) > 5 * 86400000 && !/cinco dias excedido/.test(row.detalhe)) {
            radarDeliveryStatus(book, row, 'PENDENTE', 'Prazo de cinco dias excedido', row.tentarApos);
          }
        } else {
          radarDeliveryStatus(book, row, 'SUPERADO', 'A avaliação foi atualizada antes do envio');
        }
      });
    appendJobs(radarAlertJobs(snapshots, deliveries, now.toISOString()));
    var alerts = radarSendPending(book, deliveries, webhook, 'ALERTA');
    var period = props.getProperty('RADAR_PROXIMO_RESUMO');
    if (allowDigest && period) {
      var month = radarMonth(period);
      if (now.toISOString() >= month.cutoff) appendJobs(radarDigestJobs(month, journal, deliveries));
    }
    var digests = radarSendPending(book, deliveries, webhook, 'RESUMO');
    if (allowDigest && period) {
      var parts = deliveries.filter(function (row) { return row.tipo === 'RESUMO' && row.periodo === 'MES:' + period; });
      if (parts.length && parts.every(function (row) { return row.estado === 'ENVIADO'; })) {
        props.setProperty('RADAR_PROXIMO_RESUMO', radarMonth(period).next);
      }
    }
    var uncertain = deliveries.filter(function (row) { return ['EM_ENVIO','INCERTO'].includes(row.estado); }).length;
    var summary = {alertas:alerts, resumos:digests, pendentesDeConferencia:uncertain};
    if (alerts.enviadas || alerts.falhas || digests.enviadas || digests.falhas || uncertain) {
      logRadar(book, 'NOTIFICACOES', alerts.falhas || digests.falhas || uncertain ? 'PARCIAL' : 'OK', JSON.stringify(summary));
    }
    return summary;
  });
}

function conferirEntregaRadar() {
  var props = PropertiesService.getScriptProperties();
  var confirmed = props.getProperty('RADAR_ENTREGA_CONFIRMADA');
  if (!['SIM','NAO'].includes(confirmed)) throw new Error('Informe RADAR_ENTREGA_CONFIRMADA como SIM ou NAO.');
  registrarEntregaConferida(props.getProperty('RADAR_ENTREGA_CHAVE'), confirmed === 'SIM');
  props.deleteProperty('RADAR_ENTREGA_CHAVE');
  props.deleteProperty('RADAR_ENTREGA_CONFIRMADA');
}

function enviarNotificacoesRadarManual() {
  return radarNotify(new Date(), true);
}
