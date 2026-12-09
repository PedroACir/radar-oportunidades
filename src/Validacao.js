function validarColetaRealRadar() {
  var started = new Date();
  var first = executarColetaManual();
  var second = executarColetaManual();
  // O endereço é propositalmente de uma página HTML, sem alteração de FEEDS_JSON.
  var failure = collectRadar(false, false, {nome:'Teste de falha RSS',url:'https://example.com/'});
  var book = radarBook(), today = radarDay(started);
  var news = readRows(book, 'Notícias');
  var events = readRows(book, 'Oportunidades').filter(function (row) { return row.origem === 'CALENDARIO'; });
  function unique(rows) {
    var keys = rows.map(function (row) { return row.chave; });
    return keys.every(Boolean) && new Set(keys).size === keys.length;
  }
  var selectedToday = news.filter(function (row) { return radarDay(row.diaSelecao) === today; }).length;
  var result = {primeira:first, repeticao:second, selecionadasNoDia:selectedToday,
    noticiasSemDuplicacao:unique(news), calendarioSemDuplicacao:unique(events),
    falhaDeTesteIsolada:failure.falhas.length === 1,
    mesmoDia:radarDay(new Date()) === today};
  var ok = result.mesmoDia && result.noticiasSemDuplicacao && result.calendarioSemDuplicacao &&
    result.falhaDeTesteIsolada && selectedToday <= 10 && !first.falhas.length && !second.falhas.length &&
    first.googleAlertsLidos > 0 && first.googleAlertsLidos === second.googleAlertsLidos;
  result.estado = ok ? 'OK' : 'PENDENCIAS';
  logRadar(book, 'VALIDACAO_COLETA', result.estado, JSON.stringify(result));
  console.log(JSON.stringify(result));
  return result;
}

function validarAnaliseEPreviaRadar() {
  return registrarValidacaoAnaliseRadar(analisarRadar(true));
}

function registrarValidacaoAnaliseRadar(result) {
  var preview = simularNotificacoes();
  var book = radarBook();
  var journal = radarActiveAnalysis(readRows(book, RADAR_ANALYSIS));
  var report = {analise:result, noticiasAnalisadas:journal.filter(function (row) {
    return row.entrada.startsWith('N:');
  }).length, calendarioAnalisado:journal.filter(function (row) {
    return row.entrada.startsWith('C:');
  }).length, alertasNaPrevia:preview.alertas.length, partesDoResumo:preview.resumo.length};
  report.estado = report.noticiasAnalisadas && report.calendarioAnalisado && report.partesDoResumo ? 'OK' : 'PENDENCIAS';
  if (report.estado === 'PENDENCIAS') {
    report.pendencias = radarAnalysisValidationIssues(report, PropertiesService.getScriptProperties(), radarDay(new Date()));
  }
  logRadar(book, 'VALIDACAO_ANALISE_PREVIA', report.estado, JSON.stringify(report));
  console.log(JSON.stringify(report));
  return report;
}

function radarAnalysisValidationIssues(report, props, today) {
  var issues = [];
  var attempts = radarAnalysisAttempts(props, today);
  [['noticiasAnalisadas','NOTICIA','notícia'], ['calendarioAnalisado','CALENDARIO','ocorrência do calendário']]
    .forEach(function (item) {
      if (report[item[0]]) return;
      if (item[1] === 'CALENDARIO') {
        var failure = report.analise && report.analise.falhas.find(function (entry) {
          return entry.entrada.startsWith('C:');
        });
        issues.push('Falta analisar uma ocorrência do calendário.' +
          (failure ? ' Último resultado: ' + failure.motivo.replace(/\.?$/, '.') : '') +
          ' A validação manual pode fazer uma tentativa extra mesmo após o limite do Radar.');
        return;
      }
      if (attempts[item[1]] >= RADAR_ANALYSIS_LIMITS[item[1]]) {
        issues.push('Falta analisar uma ' + item[2] + '. Limite de ' + RADAR_ANALYSIS_LIMITS[item[1]] +
          ' tentativas do dia atingido. Rode validarAnaliseEPreviaRadar a partir de ' + RadarCore.shift(today, 1) +
          ' no horário de Brasília.');
      } else {
        issues.push('Falta analisar uma ' + item[2] + '. Rode validarAnaliseEPreviaRadar.');
      }
    });
  if (!report.partesDoResumo) issues.push('Falta gerar a prévia do resumo.');
  return issues;
}

function ativarRadarEmPrevia() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SLACK_ENVIO_ATIVO') === 'SIM') {
    throw new Error('Desative SLACK_ENVIO_ATIVO antes de ativar o ciclo em prévia.');
  }
  var book = radarBook();
  var logs = readRows(book, 'Execuções').reverse();
  var collection = logs.find(function (row) { return row.tipo === 'VALIDACAO_COLETA'; });
  if (!collection || collection.estado !== 'OK' || !radarRuntimeStatus().googleAlerts) {
    throw new Error('A coleta precisa de validação OK com o Google Alerts configurado. Rode validarColetaRealRadar.');
  }
  var analysis = logs.find(function (row) { return row.tipo === 'VALIDACAO_ANALISE_PREVIA'; });
  var evidence = analysis ? JSON.parse(analysis.detalhe) : {};
  if (!evidence.noticiasAnalisadas || !evidence.partesDoResumo) {
    var issues = analysis ? radarAnalysisValidationIssues(evidence, props, radarDay(new Date())) : [];
    throw new Error(issues.join(' ') || 'Rode validarAnaliseEPreviaRadar para registrar a validação.');
  }
  props.setProperty('RADAR_TOLERANCIA_GATILHO_CONFIRMADA', 'SIM');
  var result = instalarAutomacaoRadar();
  if (analysis.estado !== 'OK') {
    result.estado = 'EM_VALIDACAO';
    result.pendencias = radarAnalysisValidationIssues(evidence, props, radarDay(new Date()));
  }
  logRadar(book, 'ATIVACAO_PREVIA', result.estado, JSON.stringify(result));
  console.log(JSON.stringify(result));
  return result;
}

function validarEAtivarRadarEmPrevia() {
  var report = validarAnaliseEPreviaRadar();
  if (!report.noticiasAnalisadas || !report.partesDoResumo) return report;
  return ativarRadarEmPrevia();
}
