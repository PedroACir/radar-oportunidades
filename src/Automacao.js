function onOpen() {
  SpreadsheetApp.getUi().createMenu('Radar')
    .addItem('Validar e ativar em prévia', 'ativarPreviaPelaPlanilha')
    .addItem('Testar webhook do Slack', 'testarSlackPelaPlanilha')
    .addItem('Ativar envio automático ao Slack', 'ativarSlackPelaPlanilha')
    .addToUi();
}

function ativarPreviaPelaPlanilha() {
  var report = validarEAtivarRadarEmPrevia();
  var message = report.estado === 'PENDENCIAS' ? report.pendencias.join('\n')
    : 'Automação ativa. O Radar verifica o horário a cada 15 minutos. Envios ao Slack desativados.';
  if (report.estado === 'EM_VALIDACAO') message += '\nO calendário continua em validação e será retomado automaticamente.';
  SpreadsheetApp.getUi().alert(message);
}

function testarSlackPelaPlanilha() {
  var report = testarWebhookRadar();
  var message = report.estado === 'ENVIADO'
    ? 'Mensagem de teste registrada como ENVIADA. Confira o canal do Radar.'
    : 'Teste do Slack: ' + report.estado + '. ' + report.detalhe;
  SpreadsheetApp.getUi().alert(message);
}

function ativarSlackPelaPlanilha() {
  ativarEnvioSlackRadar();
  SpreadsheetApp.getUi().alert('Envio ativado. O gatilho enviará alertas elegíveis e o resumo mensal.');
}

function radarRuntimeStatus() {
  var props = PropertiesService.getScriptProperties();
  var config = radarConfig(radarBook());
  var feeds = radarFeeds(config);
  return {
    filtrosConfirmados:config.FILTROS_CONFIRMADOS === 'SIM',
    fontes:feeds.map(function (row) { return row.nome; }),
    googleAlerts:feeds.some(function (row) { return isRadarGoogleAlerts(row.url); }),
    geminiConfigurado:!!props.getProperty('GEMINI_API_KEY') && !!props.getProperty('GEMINI_MODEL'),
    geminiUsoGratuitoConfirmado:props.getProperty('GEMINI_USO_GRATUITO_CONFIRMADO') === 'SIM',
    slackConfigurado:!!props.getProperty('SLACK_WEBHOOK_URL'),
    envioSlackAtivo:props.getProperty('SLACK_ENVIO_ATIVO') === 'SIM',
    automacaoAtiva:!!props.getProperty('RADAR_GATILHO')
  };
}

function revisarAtivacaoRadar() {
  var result = radarRuntimeStatus();
  console.log(JSON.stringify(result));
  return result;
}

function prepararAbasRadar() {
  return radarLocked(function () {
    var book = radarBook();
    radarEnsureSheet(book, RADAR_ANALYSIS);
    radarEnsureSheet(book, RADAR_DELIVERIES);
    return revisarAtivacaoRadar();
  });
}

function executarCicloRadar(event) {
  var now = new Date();
  var local = Utilities.formatDate(now, 'America/Sao_Paulo', "yyyy-MM-dd'T'HH:mm");
  var props = PropertiesService.getScriptProperties();
  if (event && event.triggerUid && event.triggerUid !== props.getProperty('RADAR_GATILHO')) return;
  var result = {}, problems = [];
  function run(name, operation) {
    try { result[name] = operation(); }
    catch (error) { problems.push(name); }
  }
  // O corte mensal usa o instante de início, mesmo se o ciclo terminar mais tarde.
  if (event && event.triggerUid) {
    if (local.slice(11) >= '08:00') run('coleta', function () { return collectRadar(true, true); });
  } else {
    run('coleta', function () { return collectRadar(true); });
  }
  if (props.getProperty('GEMINI_USO_GRATUITO_CONFIRMADO') === 'SIM') {
    run('analise', function () {
      var analysis = analisarRadarManual();
      if ((analysis.noticias || analysis.calendario) && props.getProperty('SLACK_ENVIO_ATIVO') !== 'SIM') {
        registrarValidacaoAnaliseRadar(analysis);
      }
      return analysis;
    });
  }
  run('notificacoes', function () { return radarNotify(now, true); });
  if (problems.length) {
    logRadar(radarBook(), 'CICLO', 'PARCIAL', JSON.stringify({falhas:problems}));
    result.falhas = problems;
  }
  console.log(JSON.stringify(result));
  return result;
}

function instalarAutomacaoRadar() {
  return radarLocked(function () {
    var props = PropertiesService.getScriptProperties();
    if (props.getProperty('RADAR_TOLERANCIA_GATILHO_CONFIRMADA') !== 'SIM') {
      throw new Error('Confirme a tolerância de horário do Apps Script antes de instalar o gatilho.');
    }
    radarAnalysisConfig(props);
    if (props.getProperty('SLACK_ENVIO_ATIVO') === 'SIM') radarSlackWebhook(props);
    var book = radarBook();
    radarEnsureSheet(book, RADAR_ANALYSIS);
    radarEnsureSheet(book, RADAR_DELIVERIES);
    var id = props.getProperty('RADAR_GATILHO');
    var existing = ScriptApp.getProjectTriggers().find(function (trigger) {
      return trigger.getHandlerFunction() === 'executarCicloRadar' && trigger.getUniqueId() === id;
    });
    if (existing) return {estado:'ATIVO'};
    if (id) throw new Error('O gatilho registrado pertence a outra conta ou foi removido no editor.');
    if (!props.getProperty('RADAR_PROXIMO_RESUMO')) {
      props.setProperty('RADAR_PROXIMO_RESUMO', radarDay(new Date()).slice(0, 7));
    }
    var trigger = ScriptApp.newTrigger('executarCicloRadar').timeBased().everyMinutes(15).create();
    try { props.setProperty('RADAR_GATILHO', trigger.getUniqueId()); }
    catch (error) {
      ScriptApp.deleteTrigger(trigger);
      throw error;
    }
    return {estado:'ATIVO', intervaloMinutos:15};
  });
}

function desativarAutomacaoRadar() {
  return radarLocked(function () {
    var props = PropertiesService.getScriptProperties();
    var id = props.getProperty('RADAR_GATILHO');
    ScriptApp.getProjectTriggers().filter(function (trigger) {
      return trigger.getUniqueId() === id && trigger.getHandlerFunction() === 'executarCicloRadar';
    }).forEach(function (trigger) { ScriptApp.deleteTrigger(trigger); });
    props.deleteProperty('RADAR_GATILHO');
  });
}
