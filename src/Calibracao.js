var RADAR_CALIBRATION = 'Calibração';

function radarCalibrationCases() {
  var edital = {
    chave:'EDITAL-A', titulo:'Edital A de capacitação gratuita para MEIs de Alfa, edição 2026',
    prazo:'2026-12-12', acao:'Inscrever-se no edital A', resumo:'Curso gratuito para MEIs de Alfa; 30 vagas.'
  };
  return [
    {
      id:'regra-simples', tipo:'NOTICIA',
      titulo:'Resultados de adesão ao Simples Nacional e ao regime regular de IBS e CBS',
      texto:'A Agência Sebrae reportou a divulgação dos resultados dos pedidos de adesão e informou que o prazo para cancelar as opções terminava em 20 de dezembro de 2026. A vigência começava em janeiro de 2027.',
      candidatos:[], esperado:{categoria:'Mudança e dúvida', prioridade:'Alta', evento:'', prazo:'2026-12-20', mudancaMaterial:false}
    },
    {
      id:'golpe-boleto', tipo:'NOTICIA',
      titulo:'Alerta sobre boletos falsos enviados a pequenos negócios',
      texto:'Uma associação comercial recebeu relatos de cobranças falsas que imitam boletos de fornecedores. Lojas e prestadores de serviços relatam prejuízos. O aviso pede conferência imediata do beneficiário antes dos pagamentos em andamento.',
      candidatos:[], esperado:{categoria:'Risco', prioridade:'Alta', evento:'', prazo:'', mudancaMaterial:false}
    },
    {
      id:'mesmo-edital', tipo:'NOTICIA',
      titulo:'Associação local divulga curso gratuito do Edital A',
      texto:'A associação republicou a notícia do Edital A, edição 2026. O programa oferece 30 vagas para MEIs de Alfa e mantém as inscrições até 12 de dezembro de 2026. A instrução continua sendo inscrever-se no Edital A.',
      candidatos:[edital], esperado:{categoria:'Oportunidade', evento:'EDITAL-A', prazo:'2026-12-12', mudancaMaterial:false}
    },
    {
      id:'prazo-prorrogado', tipo:'NOTICIA',
      titulo:'Edital A prorroga inscrições',
      texto:'A organização do mesmo Edital A, edição 2026, mantém as 30 vagas para MEIs de Alfa e prorroga o prazo de 12 para 22 de dezembro de 2026. O prazo anterior deixa de valer.',
      candidatos:[edital], esperado:{categoria:'Oportunidade', evento:'EDITAL-A', prazo:'2026-12-22', mudancaMaterial:true}
    },
    {
      id:'edicao-distinta', tipo:'NOTICIA',
      titulo:'Edital A abre nova edição em Beta',
      texto:'O Edital A de 2027 abre 30 vagas para MEIs de Beta. O processo de inscrição é independente da edição de Alfa de 2026 e termina em 12 de março de 2027.',
      candidatos:[edital], esperado:{categoria:'Oportunidade', evento:'', prazo:'2027-03-12', mudancaMaterial:false}
    },
    {
      id:'tendencia-local', tipo:'NOTICIA',
      titulo:'Pesquisa local observa preferência por embalagens retornáveis',
      texto:'Uma pesquisa exploratória com uma pequena amostra de clientes de duas cafeterias registrou interesse por embalagens retornáveis. A amostra é restrita e a publicação sugere acompanhar o tema nas próximas pesquisas.',
      candidatos:[], esperado:{categoria:'Comportamento', prioridade:'Baixa', evento:'', prazo:'', mudancaMaterial:false}
    },
    {
      id:'volta-as-aulas', tipo:'CALENDARIO',
      titulo:'Volta às aulas na rede estadual',
      texto:'Referência de planejamento para papelarias e comércio local. O período costuma trazer demanda de materiais escolares.',
      dataExibicao:'janeiro', candidatos:[],
      esperado:{categoria:'Momento', evento:'', prazo:'', mudancaMaterial:false}
    },
    {
      id:'data-evento-sem-prazo', tipo:'CALENDARIO',
      titulo:'Natal',
      texto:'Data comemorativa em 25 de dezembro de 2026 para planejamento de varejo. A pauta não informa uma data-limite para ações comerciais.',
      dataExibicao:'2026-12-25', candidatos:[],
      esperado:{categoria:'Momento', evento:'', prazo:'', mudancaMaterial:false}
    }
  ];
}

function radarCompareCalibration(expected, result) {
  var obtained = {};
  var differences = [];
  Object.keys(expected).forEach(function (field) {
    obtained[field] = result[field];
    if (expected[field] !== result[field]) differences.push(field);
  });
  return {esperado:expected, obtido:obtained, divergencias:differences,
    pontos:result.pontos, notas:result.notas, explicacao:result.explicacao};
}

function executarCalibracaoRadar() {
  return radarLocked(function () {
    var props = PropertiesService.getScriptProperties();
    var config = radarAnalysisConfig(props);
    var book = radarBook();
    var rows = radarEnsureSheet(book, RADAR_CALIBRATION);
    var cases = radarCalibrationCases();
    var requested = String(props.getProperty('RADAR_CALIBRACAO_CASO') || '').trim();
    var today = radarDay(new Date());
    var attempts = radarAnalysisAttempts(props, today);
    var eligible = cases.filter(function (entry) {
      if (requested) return entry.id === requested;
      return !rows.some(function (row) {
        return String(row.rubrica) === RADAR_RUBRIC_VERSION && row.modelo === config.model &&
          row.caso === entry.id && ['OK','DIVERGENCIA'].includes(row.estado);
      });
    });
    if (requested && !eligible.length) throw new Error('RADAR_CALIBRACAO_CASO não corresponde a um caso conhecido.');
    if (!eligible.length) return {estado:'CONCLUIDA', rubrica:RADAR_RUBRIC_VERSION, modelo:config.model};
    var entry = eligible.find(function (work) { return attempts[work.tipo] < RADAR_ANALYSIS_LIMITS[work.tipo]; });
    if (!entry) return {estado:'LIMITE_DIARIO', pendentes:eligible.map(function (work) { return work.id; })};

    var item = {titulo:entry.titulo, texto:entry.texto, tipo:entry.tipo, dataExibicao:entry.dataExibicao || ''};
    var reference = '2026-12-07';
    radarReserveAnalysisAttempt(props, attempts, entry.tipo);
    var comparison, state;
    try {
      var result = radarValidateAnalysis(radarGemini(config, item, entry.candidatos, reference), entry.candidatos, item, reference);
      comparison = radarCompareCalibration(entry.esperado, result);
      state = comparison.divergencias.length ? 'DIVERGENCIA' : 'OK';
    } catch (error) {
      var http = String(error.message).match(/^Gemini HTTP \d{3}$/);
      comparison = {motivo:http ? http[0] : 'Falha de comunicação ou resposta inválida'};
      state = 'FALHA_API';
    }
    appendRadar(book, RADAR_CALIBRATION, [{instante:new Date().toISOString(), rubrica:RADAR_RUBRIC_VERSION,
      modelo:config.model, caso:entry.id, estado:state, comparacao:JSON.stringify(comparison)}]);
    var report = {caso:entry.id, estado:state, comparacao:comparison};
    console.log(JSON.stringify(report));
    return report;
  });
}
