/**
 * Auditoria STA – Santa Therezinha (versão 104)
 * Recebe os lançamentos do aplicativo e grava na planilha:
 *   - Auditoria_Ruas     (permissão aud_rua)
 *   - Auditoria_Retorno  (permissão aud_ret)
 *   - Auditoria_Cargas   (permissão aud_car)
 *   - Auditoria_Aero     (permissão aud_aer) – operadores de empilhadeira
 *   - aba de sobras de separação (rotina 8074, importada pelo ADM)
 * Login pela aba Permissionamento (Matrícula, Permissão, Observação, Senha, Status).
 * Quem tem a permissão aud_adm administra os acessos pelo aplicativo.
 * Fotos vão para a pasta "Fotos Auditoria de Ruas" no Google Drive.
 *
 * Implantar → Gerenciar implantações → lápis → Nova versão
 *   Executar como: Eu   |   Quem pode acessar: Qualquer pessoa
 */

/** Rode no editor uma vez: autoriza o acesso a sites externos e mostra quantas notícias cada fonte trouxe. */
function testeNoticias() { ['logistica', 'gdf', 'empresas', 'entretenimento'].forEach(function (c) { const r = noticias(c, true); console.log(c + ': ' + (r.itens ? r.itens.length : 0) + ' · ' + (r.diag || [r.erro]).join(' | ')); }); }

const SHEET_ID = '1Srs2JdL1WEGsaa-SaLec2TaYQYX_eUmNsU2zE1M4CAA';
const PASTA_FOTOS = 'Fotos Auditoria de Ruas';
const ABA_PERMISSOES = 'Permissionamento';
const ABA_QUADRO = 'Quadro_Repositores';
const VALIDADE_LOGIN_DIAS = 180;

const ABAS = {
  ruas: {
    nome: 'Auditoria_Ruas', perm: 'aud_rua',
    colunas: ['ID_Auditoria', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Produto', 'Descricao_Produto',
      'Endereco', 'Rua', 'Predio', 'Nivel', 'Apto', 'Erro_Produto', 'Endereco_Correto', 'Prox_Vencimento',
      'Data_Vencimento', 'Sem_Saldo', 'Avaria', 'Tipo_Avaria', 'Foto_Avaria', 'Qtd_Divergencia_Un',
      'Vl_Ult_Entrada', 'Valor_Divergencia', 'Observacao', 'Possui_NC', 'Matricula_Colaborador_NC',
      'Nome_Colaborador_NC', 'Funcao_Colaborador_NC', 'Status_NC', 'Responsavel_Tratativa',
      'Acao_Corretiva', 'Data_Resolucao', 'Ultima_Atualizacao', 'ID_Sessao', 'Links_Fotos', 'Recebido_Em'],
    texto: ['ID_Auditoria', 'Matricula_Auditor', 'Produto', 'Endereco', 'Endereco_Correto',
      'Matricula_Colaborador_NC', 'ID_Sessao', 'DataHora', 'Data_Vencimento', 'Ultima_Atualizacao']
  },
  retorno: {
    nome: 'Auditoria_Retorno', perm: 'aud_ret',
    colunas: ['ID_Auditoria', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Produto', 'Descricao_Produto',
      'Rua', 'Prox_Vencimento', 'Data_Vencimento', 'Foto_Retorno', 'Foto_Etiqueta', 'Qtd_Etiqueta', 'Qtd_Fisico',
      'Observacao', 'Possui_NC', 'Matricula_Colaborador_NC', 'Nome_Colaborador_NC', 'Funcao_Colaborador_NC', 'Status_NC',
      'Responsavel_Tratativa', 'ID_Sessao', 'Links_Fotos', 'Recebido_Em',
      'Vl_Ult_Entrada', 'Valor_Total', 'Divergencia_Un', 'Valor_Divergencia', 'Numero_OS'],
    texto: ['ID_Auditoria', 'Matricula_Auditor', 'Produto', 'Matricula_Colaborador_NC', 'ID_Sessao',
      'DataHora', 'Data_Vencimento', 'Numero_OS']
  },
  cargas: {
    nome: 'Auditoria_Cargas', perm: 'aud_car',
    colunas: ['ID_Auditoria', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Matricula_Conferente',
      'Nome_Conferente', 'Box', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade',
      'Motivo', 'Links_Fotos', 'ID_Sessao', 'Recebido_Em', 'Valor_Total', 'Causador', 'Matricula_Causador', 'Nome_Causador', 'Observacao'],
    texto: ['ID_Auditoria', 'DataHora', 'Matricula_Auditor', 'Matricula_Conferente', 'Box', 'Numero_OS',
      'Codigo_Produto', 'ID_Sessao', 'Matricula_Causador']
  },
  aero: {
    nome: 'Auditoria_Aero', perm: 'aud_aer',
    colunas: ['Data', 'Operador', 'Código', 'Descrição', 'Rua', 'O.S', 'Tipo de O.S', 'Quantidade', 'Vlr. Total',
      'ID_Auditoria', 'DataHora', 'Matricula_Operador', 'Vl_Ult_Entrada', 'Observacao', 'Matricula_Auditor', 'Nome_Auditor', 'Status_NC', 'Recebido_Em', 'Links_Fotos'],
    texto: ['Data', 'Código', 'O.S', 'ID_Auditoria', 'DataHora', 'Matricula_Operador', 'Matricula_Auditor']
  },
  pp: {
    nome: 'Prevencao_Perdas', perm: 'aud_pp',
    colunas: ['Data', 'Matricula_Seguranca', 'Nome_Seguranca', 'Codigo_Produto', 'Descricao', 'Quantidade', 'Valor',
      'Rua', 'Predio', 'Nivel', 'Apartamento', 'Motivo', 'Matricula_Colaborador', 'Colaborador_Responsavel', 'Funcao_Colaborador',
      'Matricula_Encarregado', 'Encarregado_Setor', 'Assinatura_Encarregado', 'Status_Vale', 'Vale_Confirmado_Por', 'Vale_Confirmado_Em',
      'Observacao', 'Vl_Unitario', 'Links_Fotos', 'ID_Auditoria', 'DataHora', 'Recebido_Em'],
    texto: ['Data', 'DataHora', 'Matricula_Seguranca', 'Codigo_Produto', 'Rua', 'Predio', 'Nivel', 'Apartamento',
      'Matricula_Colaborador', 'Matricula_Encarregado', 'ID_Auditoria']
  }
};
ABAS.sac = {
  nome: 'SAC_Ocorrencias', perm: 'aud_sac',
  colunas: ['Data', 'Carregamento', 'NF', 'Codigo_Produto', 'Descricao', 'Quantidade', 'Vl_Unitario', 'Valor', 'Motivo',
    'Matricula_Conferente', 'Conferente', 'Funcao_Conferente', 'Observacao', 'Status_NC', 'Historico',
    'Matricula_Registrou', 'Nome_Registrou', 'Origem', 'Links_Fotos', 'ID_Auditoria', 'DataHora', 'Recebido_Em'],
  texto: ['Data', 'DataHora', 'Carregamento', 'NF', 'Codigo_Produto', 'Matricula_Conferente', 'Matricula_Registrou', 'ID_Auditoria']
};
const MOTIVOS_SAC = ['Falta', 'Sobra'];
ABAS.procura = {
  nome: 'Auditoria_Procura', perm: 'aud_pro',
  colunas: ['Data', 'Carregamento', 'Box', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'Vl_Unitario', 'Valor_Total', 'Motivo', 'Motivo_Procura',
    'Qtd_Pedida', 'Qtd_Encontrada', 'Qtd_Falta', 'Valor_Encontrado', 'Valor_Falta', 'Observacao', 'Matricula_Auditor', 'Nome_Auditor', 'ID_Auditoria', 'DataHora', 'Recebido_Em'],
  texto: ['Data', 'DataHora', 'Carregamento', 'Box', 'Numero_OS', 'Codigo_Produto', 'Matricula_Auditor', 'ID_Auditoria']
};
ABAS.adega = {
  nome: 'Ocorrencias_Adega', perm: 'aud_adg',
  colunas: ['Data', 'Cod_Cliente', 'Nome_Cliente', 'Municipio_CNPJ', 'Tipo', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'Vl_Unitario', 'Valor',
    'Numero_Carga', 'Numero_Nota', 'Matricula_Conferente', 'Conferente', 'Funcao_Conferente', 'Observacao', 'Matricula_Registrou', 'Nome_Registrou',
    'Links_Fotos', 'ID_Auditoria', 'DataHora', 'Recebido_Em'],
  texto: ['Data', 'DataHora', 'Cod_Cliente', 'Codigo_Produto', 'Numero_Carga', 'Numero_Nota', 'Matricula_Conferente', 'Matricula_Registrou', 'ID_Auditoria']
};
const TIPOS_ADEGA = ['Falta', 'Sobra', 'Avaria'];
ABAS.contagem = {
  nome: 'Contagem_Ruas', perm: ['aud_ret', 'aud_aer', 'aud_rua'],
  colunas: ['Data', 'Rua_Inicial', 'Rua_Final', 'Ruas', 'Qtd_Ruas', 'Qtd_Enderecos', 'Observacao', 'Matricula_Auditor', 'Nome_Auditor', 'ID_Auditoria', 'DataHora', 'Recebido_Em', 'Metodo', 'Enderecos', 'Data_Relatorio', 'Links_Fotos', 'Sem_Foto', 'Qtd_Fotos'],
  texto: ['Data', 'DataHora', 'Rua_Inicial', 'Rua_Final', 'Ruas', 'Enderecos', 'Data_Relatorio', 'Matricula_Auditor', 'ID_Auditoria']
};
ABAS.saldo = {
  nome: 'Auditoria_Saldo_Picking', perm: 'aud_spk',
  colunas: ['Data', 'Modo', 'Codigo_Produto', 'Descricao_Produto', 'Rua', 'Endereco', 'Qtd_Sistema', 'Qtd_Auditada', 'Diferenca', 'Situacao', 'Vl_Unitario', 'Valor_Diferenca',
    'Matricula_Auditor', 'Nome_Auditor', 'ID_Auditoria', 'DataHora', 'Recebido_Em'],
  texto: ['Data', 'DataHora', 'Codigo_Produto', 'Rua', 'Endereco', 'Matricula_Auditor', 'ID_Auditoria']
};
const CAMPOS_SPK = ['ID_Auditoria', 'Data', 'DataHora', 'Modo', 'Codigo_Produto', 'Descricao_Produto', 'Rua', 'Endereco', 'Qtd_Sistema', 'Qtd_Auditada', 'Diferenca', 'Situacao', 'Vl_Unitario', 'Valor_Diferenca', 'Matricula_Auditor', 'Nome_Auditor'];
ABAS.solicit = {
  nome: 'Solicitacao_Contagens', perm: 'aud_sol',
  colunas: ['ID_Auditoria', 'Data', 'DataHora', 'Tipo_Contagem', 'Filial', 'Carregamento', 'Matricula_Motorista', 'Motorista', 'UF', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'NF', 'Motivo',
    'Matricula_Solicitante', 'Nome_Solicitante', 'Status', 'DataHora_Resposta', 'Qtd_Contada', 'Resultado', 'Respondido_Por', 'Tempo_Resposta_Min', 'Recebido_Em', 'Codigo_Invertido', 'Descricao_Invertido'],
  texto: ['ID_Auditoria', 'Data', 'DataHora', 'Carregamento', 'Codigo_Produto', 'NF', 'Matricula_Solicitante', 'DataHora_Resposta', 'Codigo_Invertido']
};
/* contagem física (auditores): quem pegar a contagem fica com ela; as colunas entram na mesma aba da solicitação */
const SCT_COLS = ['Contagem_Status', 'Contagem_Assumida_Mat', 'Contagem_Assumida_Por', 'Contagem_Assumida_Em', 'Endereco_Contagem', 'Qtd_Caixas', 'Qtd_Unidades', 'Un_Por_Caixa',
  'Qtd_Contada_Total', 'Diferenca_Contagem', 'Contado_Por_Mat', 'Contado_Por', 'Contado_Em', 'Tempo_Assumir_Min', 'Tempo_Contagem_Min', 'Obs_Contagem'];
ABAS.solicit.colunas = ABAS.solicit.colunas.concat(SCT_COLS);
ABAS.solicit.texto = ABAS.solicit.texto.concat(['Contagem_Assumida_Mat', 'Contagem_Assumida_Em', 'Contado_Por_Mat', 'Contado_Em']);
const CAMPOS_SOL = ['ID_Auditoria', 'Data', 'DataHora', 'Tipo_Contagem', 'Filial', 'Carregamento', 'Matricula_Motorista', 'Motorista', 'UF', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'NF', 'Motivo', 'Matricula_Solicitante', 'Nome_Solicitante', 'Status', 'DataHora_Resposta', 'Qtd_Contada', 'Resultado', 'Respondido_Por', 'Tempo_Resposta_Min', 'Codigo_Invertido', 'Descricao_Invertido'].concat(SCT_COLS);
/* Auditoria de BOX: auditoria dirigida dos conferentes com ocorrência (1 linha por box sem divergência ou 1 linha por divergência) */
ABAS.box = {
  nome: 'Auditoria_Box', perm: 'aud_box',
  colunas: ['ID_Auditoria', 'Data', 'DataHora', 'ID_Sessao', 'Matricula_Auditor', 'Nome_Auditor', 'Carregamento', 'Box', 'Numero_OS', 'Tipo_Veiculo',
    'Matricula_Conferente', 'Nome_Conferente', 'Matricula_Separador', 'Nome_Separador', 'Resultado', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade',
    'Vl_Unitario', 'Valor_Total', 'Motivo', 'Causador', 'Matricula_Causador', 'Nome_Causador', 'Conferente_Em_Alerta', 'Observacao', 'Links_Fotos', 'Recebido_Em'],
  texto: ['ID_Auditoria', 'Data', 'DataHora', 'ID_Sessao', 'Matricula_Auditor', 'Carregamento', 'Box', 'Numero_OS', 'Matricula_Conferente', 'Matricula_Separador', 'Codigo_Produto', 'Matricula_Causador']
};
const CAMPOS_BOX = ABAS.box.colunas.filter(function (c) { return c !== 'Recebido_Em'; });
const MOTIVOS_CARGA_BOX = ['Falta', 'Avaria', 'Abastecimento', 'Sobras', 'Produto trocado', 'Produto próximo ao vencimento'];
/* auditores que recebem as contagens do SAC (outros entram pela permissão aud_sct) */
const CONTADORES_SAC = ['10003725', '10003583', '10002703'];
const SCT_EXPIRA_MIN = 120;
/* ===================== Setor Chep: PDFs de notas de paletes e ajustes de inventário ===================== */
const ABA_CHEP = 'Chep_Documentos', PASTA_CHEP = 'Auditoria_Chep';
const COLS_CHEP = ['ID', 'Data_Importacao', 'Tipo', 'Numero_Documento', 'Data_Documento', 'Destino', 'Quantidade_Paletes', 'Arquivo', 'Paginas', 'Link_Arquivo', 'Matricula', 'Importado_Por', 'Importado_Em', 'Paletes_CHEP', 'Paletes_PBR', 'Origem'];
function chepSalvar(doc, b64, sessao) {
  if (!doc || !sessao) return { ok: false, erro: 'chepSalvar é chamada pelo aplicativo. Para testar as notícias, escolha testeNoticias no menu de funções.' };
  const A = abaRot(ABA_CHEP, COLS_CHEP), sh = A.sh, cab = A.cab, tipo = doc.Tipo === 'Inventário' ? 'Inventário' : 'Nota', num = String(doc.Numero_Documento || '').trim();
  if (num && sh.getLastRow() >= 2) {
    const iT = cab.indexOf('Tipo'), iN = cab.indexOf('Numero_Documento');
    const dup = sh.getRange(2, 1, sh.getLastRow() - 1, cab.length).getDisplayValues().some(function (l) { return l[iT] === tipo && String(l[iN]).trim() === num; });
    if (dup) return { ok: true, duplicado: true };
  }
  let link = '';
  if (b64) {
    const it = DriveApp.getFoldersByName(PASTA_CHEP), pasta = it.hasNext() ? it.next() : DriveApp.createFolder(PASTA_CHEP);
    const mime = /^image\/(jpeg|png|webp|heic|heif)$/.test(String(doc.Mime || '')) ? String(doc.Mime) : 'application/pdf';
    const nome = tipo + '_' + (num || 'sem-numero') + '_' + String(doc.Arquivo || (mime === 'application/pdf' ? 'documento.pdf' : 'foto.jpg')).replace(/[^\w.\-]+/g, '_');
    link = pasta.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nome)).getUrl();
  }
  const agora = new Date(), tz = Session.getScriptTimeZone();
  const o = Object.assign({}, doc, { ID: 'CHEP-' + Utilities.formatDate(agora, tz, 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 1000), Data_Importacao: Utilities.formatDate(agora, tz, 'dd/MM/yyyy'), Tipo: tipo, Numero_Documento: num,
    Link_Arquivo: link, Matricula: sessao.matricula, Importado_Por: (sessao.nome || '') + ' (' + sessao.matricula + ')', Importado_Em: Utilities.formatDate(agora, tz, 'dd/MM/yyyy HH:mm:ss') });
  sh.getRange(sh.getLastRow() + 1, 1, 1, cab.length).setNumberFormat('@').setValues([cab.map(function (k) { return o[k] == null ? '' : String(o[k]); })]);
  return { ok: true, duplicado: false, link: link };
}

/* ===================== Auditoria de validade (planilha externa) ===================== */
const VALIDADE_ID = '13E2__GTbIbFcG_p-B6INblDQuILurRPnyFb_S7I7DrI';
const VALIDADE_ABAS = ['AUDITORIA_AE', 'AUDITORIA_AP'];
function valLer() {
  const ss = SpreadsheetApp.openById(VALIDADE_ID), abas = {};
  VALIDADE_ABAS.forEach(function (n) { const sh = ss.getSheetByName(n); abas[n] = sh ? { valores: sh.getDataRange().getDisplayValues() } : { valores: [], erro: 'Aba ' + n + ' não encontrada' }; });
  return { ok: true, abas: abas };
}
/* ---- Convocação ativa: endereços atribuídos ao auditor nas operações abertas (sistema AE/AP) ---- */
function vlcTab(ss, nome) {
  const sh = ss.getSheetByName(nome); if (!sh || sh.getLastRow() < 2) return { sh: sh, cab: sh ? sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getDisplayValues()[0].map(String) : [], linhas: [] };
  const v = sh.getDataRange().getDisplayValues(), cab = v[0].map(String);
  return { sh: sh, cab: cab, linhas: v.slice(1).map(function (l, i) { const o = { _linha: i + 2 }; cab.forEach(function (k, j) { o[k] = l[j]; }); return o; }) };
}
const vlcNorm = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); };
function vlcLogin(ss, sessao) {
  const U = vlcTab(ss, 'USUARIOS').linhas, m = String(sessao.matricula), n = vlcNorm(sessao.nome);
  const u = U.find(function (x) { return String(x.LOGIN).trim() === m; }) || U.find(function (x) { return vlcNorm(x.NOME) === n; }) ||
    U.find(function (x) { const a = vlcNorm(x.NOME).split(' '), b = n.split(' '); return a.length > 1 && a[0] === b[0] && a[a.length - 1] === b[b.length - 1]; });
  return u ? String(u.LOGIN).trim().toLowerCase() : '';
}
function vlcMinhas(sessao, todos) {
  const ss = SpreadsheetApp.openById(VALIDADE_ID), login = vlcLogin(ss, sessao), adm = sessao.permissoes.indexOf('aud_adm') >= 0;
  const ops = vlcTab(ss, 'OPERACOES').linhas.filter(function (o) { return String(o.STATUS).toUpperCase() === 'ABERTA'; }), opN = {};
  ops.forEach(function (o) { opN[o.ID_OPERACAO] = o.NOME; });
  const itens = vlcTab(ss, 'OPERACAO_ITENS').linhas.filter(function (i) {
    if (!opN[i.ID_OPERACAO] || String(i.STATUS_ITEM).toUpperCase() !== 'PENDENTE') return false;
    /* ATRIBUIDO_A pode ter mais de um login (separados por vírgula, ponto e vírgula ou barra) */
    const atr = String(i.ATRIBUIDO_A || '').toLowerCase().split(/[,;\/|]+/).map(function (x) { return x.trim(); });
    return (todos && adm) || (login && atr.indexOf(login) >= 0);
  }).map(function (i) { return { id: i.ID_ITEM, op: i.ID_OPERACAO, opNome: opN[i.ID_OPERACAO], rua: i.RUA, predio: i.PREDIO, nivel: i.NIVEL, apto: i.APTO, cod: i.CODPRODUTO, desc: i.DESCRICAO, tipo: i.TIPO, dtval: i.DTVAL, qtde: i.QTDE, atr: i.ATRIBUIDO_A }; });
  const num = function (x) { return parseInt(String(x).replace(/\D/g, ''), 10) || 0; };
  itens.sort(function (a, b) { return num(a.rua) - num(b.rua) || num(a.predio) - num(b.predio) || num(a.nivel) - num(b.nivel) || num(a.apto) - num(b.apto); });
  const pend = {}; itens.forEach(function (i) { pend[i.id] = 1; });
  return { ok: true, login: login, total: itens.length, itens: itens.slice(0, 5000), pulados: vlcPuladosAbertos(todos && adm ? null : sessao.matricula).filter(function (x) { return pend[x.id]; }) };
}
/* ---- NC dos auditores: abas da planilha ----
   NC_Auditores           → cada não conformidade (automática ou manual), solicitações de advertência, situação e datas
   Resumo_NC_Auditores    → um resumo por colaborador, atualizado sozinho a cada NC gravada ou aplicada
   Rode criarAbasNC uma vez no editor para criar as duas abas agora. */
const ABA_RESUMO_NC = 'Resumo_NC_Auditores';
const CAB_RESUMO_NC = ['Matricula', 'Colaborador', 'Total_NCs', 'NCs_Meta', 'NCs_Outros_Motivos', 'Pendentes_Aplicacao', 'Aplicadas', 'Dispensadas', 'Advertencias_Solicitadas', 'NCs_Meta_Sem_Advertencia', 'Primeira_NC', 'Ultima_NC', 'Atualizado_Em'];
function criarAbasNC() {
  const ss = abrirPlanilha(), sh = abaComCabecalho(ss, ABAS.ncaud.nome, ABAS.ncaud.colunas);
  const cab = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
  ABAS.ncaud.colunas.forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
  sh.getRange(1, 1, 1, cab.length).setFontWeight('bold'); sh.setFrozenRows(1);
  atualizarResumoNC(ss);
  Logger.log('Abas prontas: ' + ABAS.ncaud.nome + ' e ' + ABA_RESUMO_NC);
}
function atualizarResumoNC(ss) {
  const L = lerAba(ss, ABAS.ncaud.nome, ABAS.ncaud.colunas);
  const cols = L.colunas || [], regs = L.registros || [], ix = function (c) { return cols.indexOf(c); };
  const dt = function (s) { const m = String(s || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? m[3] + m[2] + m[1] : ''; };
  const P = {};
  regs.forEach(function (r) {
    const mat = String(r[ix('Matricula_Colaborador')] || '').trim(), nome = String(r[ix('Nome_Colaborador')] || '').trim(), k = mat || nome.toUpperCase();
    if (!k) return;
    const x = P[k] = P[k] || { mat: mat, nome: nome, tot: 0, meta: 0, out: 0, pend: 0, apl: 0, dis: 0, adv: 0, ultAdv: '', datas: [], metaDatas: [] };
    const tipo = String(r[ix('Tipo')] || ''), st = String(r[ix('Status')] || ''), d = dt(r[ix('DataHora')]);
    if (tipo === 'Solicitação de advertência') { x.adv++; if (d > x.ultAdv) x.ultAdv = d; return; }
    x.tot++; if (d) x.datas.push(d);
    if (tipo.indexOf('Meta não atingida') === 0) { x.meta++; if (st !== 'Dispensada' && st !== 'Pendente de aplicação') x.metaDatas.push(d); } else x.out++;
    if (st === 'Pendente de aplicação') x.pend++; else if (st === 'Aplicada') x.apl++; else if (st === 'Dispensada') x.dis++;
  });
  const br = function (s) { return s ? s.slice(6, 8) + '/' + s.slice(4, 6) + '/' + s.slice(0, 4) : ''; }, agora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
  const linhas = Object.keys(P).map(function (k) { const x = P[k]; x.datas.sort();
    return [x.mat, x.nome, x.tot, x.meta, x.out, x.pend, x.apl, x.dis, x.adv, x.metaDatas.filter(function (d) { return d > x.ultAdv; }).length, br(x.datas[0]), br(x.datas[x.datas.length - 1]), agora]; })
    .sort(function (a, b) { return b[2] - a[2]; });
  const sh = abaComCabecalho(ss, ABA_RESUMO_NC, CAB_RESUMO_NC);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), CAB_RESUMO_NC.length)).clearContent();
  sh.getRange(1, 1, 1, CAB_RESUMO_NC.length).setValues([CAB_RESUMO_NC]).setFontWeight('bold');
  if (linhas.length) { sh.getRange(2, 1, linhas.length, 1).setNumberFormat('@'); sh.getRange(2, 1, linhas.length, CAB_RESUMO_NC.length).setValues(linhas); }
}
/* ---- NC dos auditores: apagar (o gestor) — a linha sai de NC_Auditores e fica registrada em NC_Auditores_Excluidas ---- */
const ABA_NC_EXCL = 'NC_Auditores_Excluidas';
const CAB_NC_EXCL = ['ID_Auditoria', 'Matricula_Colaborador', 'Nome_Colaborador', 'Tipo', 'Periodo', 'Status', 'Motivo_Exclusao', 'Excluida_Por', 'Excluida_Em'];
function ncaudExcluir(id, motivo, sessao) {
  id = String(id || '').trim(); if (!id) throw new Error('Informe a NC.');
  const ss = abrirPlanilha(), sh = ss.getSheetByName(ABAS.ncaud.nome);
  let info = {};
  if (sh && sh.getLastRow() > 1) {
    const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), ci = cab.indexOf('ID_Auditoria');
    const dados = sh.getRange(2, 1, sh.getLastRow() - 1, cab.length).getDisplayValues();
    for (let i = dados.length - 1; i >= 0; i--) if (String(dados[i][ci]).trim() === id) {
      cab.forEach(function (c, k) { info[c] = dados[i][k]; }); sh.deleteRow(i + 2);
    }
  }
  const ex = abaComCabecalho(ss, ABA_NC_EXCL, CAB_NC_EXCL);
  const em = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
  const o = { ID_Auditoria: id, Matricula_Colaborador: info.Matricula_Colaborador, Nome_Colaborador: info.Nome_Colaborador, Tipo: info.Tipo, Periodo: info.Periodo, Status: info.Status,
    Motivo_Exclusao: String(motivo || ''), Excluida_Por: (sessao.nome || '') + ' (' + sessao.matricula + ')', Excluida_Em: em };
  ex.getRange(ex.getLastRow() + 1, 1, 1, CAB_NC_EXCL.length).setNumberFormat('@').setValues([CAB_NC_EXCL.map(function (k) { return o[k] == null ? '' : String(o[k]); })]);
  try { atualizarResumoNC(ss); } catch (e) {}
  return { ok: true, excluidos: info.ID_Auditoria ? 1 : 0 };
}
function ncaudExcluidas(ss) {
  const sh = ss.getSheetByName(ABA_NC_EXCL);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().map(function (l) { return String(l[0]).trim(); }).filter(String);
}
/* ---- NC dos auditores: muda a situação (Aplicada / Dispensada) ---- */
function ncaudStatus(d) {
  const sh = abrirPlanilha().getSheetByName(ABAS.ncaud.nome);
  if (!sh || sh.getLastRow() < 2) return { ok: false, erro: 'A NC ainda não chegou na planilha. Tente de novo em instantes.' };
  let cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  ['Status', 'Aplicada_Em', 'Aplicada_Por'].forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
  const ci = cab.indexOf('ID_Auditoria'), ids = sh.getRange(2, ci + 1, sh.getLastRow() - 1, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === String(d.id)) {
    sh.getRange(i + 2, cab.indexOf('Status') + 1).setValue(String(d.status || ''));
    sh.getRange(i + 2, cab.indexOf('Aplicada_Em') + 1).setNumberFormat('@').setValue(String(d.aplicadaEm || ''));
    sh.getRange(i + 2, cab.indexOf('Aplicada_Por') + 1).setValue(String(d.aplicadaPor || ''));
    try { atualizarResumoNC(abrirPlanilha()); } catch (e2) {}
    return { ok: true };
  }
  return { ok: false, erro: 'A NC ainda não chegou na planilha. Tente de novo em instantes.' };
}
/* ---- Metas da validade: itens da convocação por auditor (data da atribuição/operação, data da conclusão, status) ---- */
function vlcData(x) {
  if (x instanceof Date) return x.getTime();
  const t = String(x || ''), m = t.match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime();
  const n = t.match(/(\d{4})-(\d{2})-(\d{2})/);
  return n ? new Date(+n[1], +n[2] - 1, +n[3]).getTime() : 0;
}
function vlcMetas() {
  const ss = SpreadsheetApp.openById(VALIDADE_ID), O = vlcTab(ss, 'OPERACOES'), I = vlcTab(ss, 'OPERACAO_ITENS'), U = vlcTab(ss, 'USUARIOS').linhas;
  const achar = function (cab, re, fora) { for (let i = 0; i < cab.length; i++) if (re.test(cab[i]) && !(fora && fora.test(cab[i]))) return cab[i]; return ''; };
  const cOp = achar(O.cab, /DATA|CRIAD|ABERT|INICIO/i, /STATUS|FIM|FECH|ENCERR/i), cIt = achar(I.cab, /ATRIB.*(DATA|EM|DT)|(DATA|DT).*ATRIB/i);
  const dOp = {}; O.linhas.forEach(function (o) { dOp[o.ID_OPERACAO] = vlcData(o[cOp]); });
  const nomes = {}; U.forEach(function (u) { const l = String(u.LOGIN || '').trim().toLowerCase(); if (l) nomes[l] = String(u.NOME || '').trim(); });
  const corte = Date.now() - 150 * 864e5, itens = [];
  I.linhas.forEach(function (i) {
    const st = String(i.STATUS_ITEM || '').toUpperCase(), t0 = (cIt && vlcData(i[cIt])) || dOp[i.ID_OPERACAO] || 0, tf = st === 'AUDITADO' ? vlcData(i.DATA_STATUS) : 0;
    if (st !== 'PENDENTE' && st !== 'AUDITADO') return;
    if (st === 'AUDITADO' && tf && tf < corte) return;
    const quem = st === 'AUDITADO' && i.AUDITOR ? [String(i.AUDITOR).trim().toLowerCase()] : String(i.ATRIBUIDO_A || '').toLowerCase().split(/[,;\/|]+/).map(function (x) { return x.trim(); }).filter(String);
    quem.forEach(function (l) { itens.push([l, t0, tf, st === 'AUDITADO' ? 'A' : 'P']); });
  });
  return { ok: true, itens: itens, nomes: nomes, colunaOperacao: cOp, colunaItem: cIt };
}
/* ---- Endereços pulados na convocação (aba Validade_Pulados da planilha da auditoria) ---- */
const ABA_VPUL = 'Validade_Pulados';
const COLS_VPUL = ['ID', 'DataHora', 'Matricula', 'Nome', 'Login_Validade', 'ID_Item', 'ID_Operacao', 'Operacao', 'Tipo', 'Endereco', 'Codigo_Produto', 'Descricao', 'Motivo', 'Vezes', 'Status', 'Resolvido_Em', 'Resolvido_Por'];
function vlcPular(sessao, p) {
  const A = abaRot(ABA_VPUL, COLS_VPUL), sh = A.sh, cab = A.cab, n = sh.getLastRow(), ix = function (k) { return cab.indexOf(k); };
  const tz = Session.getScriptTimeZone(), quando = String(p.quando || Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm:ss'));
  if (n >= 2) {
    const v = sh.getRange(2, 1, n - 1, cab.length).getDisplayValues();
    for (let i = 0; i < v.length; i++) {
      if (String(v[i][ix('ID_Item')]) === String(p.idItem) && String(v[i][ix('Matricula')]) === String(sessao.matricula) && v[i][ix('Status')] === 'Pulado') {
        sh.getRange(i + 2, ix('DataHora') + 1).setValue(quando); sh.getRange(i + 2, ix('Vezes') + 1).setValue(String((parseInt(v[i][ix('Vezes')], 10) || 1) + 1));
        if (p.motivo) sh.getRange(i + 2, ix('Motivo') + 1).setValue(String(p.motivo).slice(0, 200));
        vlcMarcarPulo(p.idItem, true, 'Pulado em ' + quando + ' por ' + (sessao.nome || sessao.matricula) + ' – ' + (p.motivo || v[i][ix('Motivo')] || 'sem motivo') + ' (' + ((parseInt(v[i][ix('Vezes')], 10) || 1) + 1) + 'x)');
        return { ok: true, repetido: true };
      }
    }
  }
  const o = { ID: 'PUL-' + Utilities.formatDate(new Date(), tz, 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 1000), DataHora: quando, Matricula: sessao.matricula, Nome: sessao.nome || '', Login_Validade: '',
    ID_Item: p.idItem, ID_Operacao: p.op || '', Operacao: p.opNome || '', Tipo: p.tipo || '', Endereco: p.endereco || '', Codigo_Produto: p.cod || '', Descricao: p.desc || '', Motivo: String(p.motivo || '').slice(0, 200), Vezes: '1', Status: 'Pulado', Resolvido_Em: '', Resolvido_Por: '' };
  sh.getRange(sh.getLastRow() + 1, 1, 1, cab.length).setNumberFormat('@').setValues([cab.map(function (k) { return o[k] == null ? '' : String(o[k]); })]);
  vlcMarcarPulo(p.idItem, true, 'Pulado em ' + quando + ' por ' + (sessao.nome || sessao.matricula) + ' – ' + (o.Motivo || 'sem motivo'));
  return { ok: true };
}
/* Marca o pulo na planilha da validade: OPERACAO_ITENS e abas de PENDÊNCIAS (colunas PULADO e PULADO_INFO, criadas no fim se não existirem).
   Acha a linha pelo ID_ITEM; se a aba não tiver ID_ITEM, pelo endereço (RUA, PREDIO, NIVEL, APTO) + CODPRODUTO.
   Abas montadas por fórmula (QUERY/FILTER) não recebem escrita, porque as linhas mudam de lugar. */
function vlcMarcarPulo(idItem, pulado, info) {
  try {
    const ss = SpreadsheetApp.openById(VALIDADE_ID), N = function (x) { return vlcNorm(x).replace(/[\s.]+/g, '_'); };
    const I = vlcTab(ss, 'OPERACAO_ITENS'), it = I.linhas.find(function (x) { return String(x.ID_ITEM) === String(idItem); }) || {};
    const chave = function (o) { return [o.RUA, o.PREDIO, o.NIVEL, o.APTO].map(function (v) { return parseInt(String(v).replace(/\D/g, ''), 10) || 0; }).join('-') + '|' + String(o.CODPRODUTO || '').replace(/^0+/, ''); };
    const kIt = chave(it);
    ss.getSheets().forEach(function (sh) {
      const nome = N(sh.getName()); if (!(nome === 'OPERACAO_ITENS' || nome.indexOf('PENDENCIA') >= 0) || sh.getLastRow() < 2) return;
      const lc = sh.getLastColumn(), cab = sh.getRange(1, 1, 1, lc).getDisplayValues()[0].map(N);
      if (nome !== 'OPERACAO_ITENS' && (sh.getRange(1, 1, 2, lc).getFormulas().some(function (l) { return l.some(function (f) { return f; }); }))) return;
      let linhas = [];
      const iId = cab.indexOf('ID_ITEM');
      if (iId >= 0) linhas = sh.getRange(2, iId + 1, sh.getLastRow() - 1, 1).createTextFinder(String(idItem)).matchEntireCell(true).findAll().map(function (c) { return c.getRow(); });
      else if (it.ID_ITEM && ['RUA', 'PREDIO', 'NIVEL', 'APTO'].every(function (k) { return cab.indexOf(k) >= 0; })) {
        const v = sh.getRange(2, 1, sh.getLastRow() - 1, lc).getDisplayValues(), ic = cab.indexOf('CODPRODUTO') >= 0 ? cab.indexOf('CODPRODUTO') : cab.indexOf('CODIGO');
        v.forEach(function (l, r) { const o = { RUA: l[cab.indexOf('RUA')], PREDIO: l[cab.indexOf('PREDIO')], NIVEL: l[cab.indexOf('NIVEL')], APTO: l[cab.indexOf('APTO')], CODPRODUTO: ic >= 0 ? l[ic] : it.CODPRODUTO }; if (chave(o) === kIt) linhas.push(r + 2); });
      }
      if (!linhas.length) return;
      let iP = cab.indexOf('PULADO'), iI = cab.indexOf('PULADO_INFO');
      if (iP < 0) { iP = sh.getLastColumn(); sh.getRange(1, iP + 1).setValue('PULADO'); }
      if (iI < 0) { iI = sh.getLastColumn(); sh.getRange(1, iI + 1).setValue('PULADO_INFO'); }
      linhas.forEach(function (r) { sh.getRange(r, iP + 1).setValue(pulado ? 'SIM' : ''); if (info != null) sh.getRange(r, iI + 1).setValue(info); });
    });
  } catch (e) { console.warn('vlcMarcarPulo', e); }
}
/** Rode no editor e me mande o resultado (Registro de execução): abas da planilha da validade, cabeçalhos e se são fórmula. */
function diagnosticoValidade() {
  const ss = SpreadsheetApp.openById(VALIDADE_ID), out = [];
  ss.getSheets().forEach(function (sh) { const lc = Math.max(1, sh.getLastColumn()); const f = sh.getRange(1, 1, Math.min(2, Math.max(1, sh.getLastRow())), lc).getFormulas().some(function (l) { return l.some(function (x) { return x; }); });
    out.push(sh.getName() + ' (gid ' + sh.getSheetId() + ', ' + sh.getLastRow() + ' linhas' + (f ? ', FÓRMULA' : '') + '): ' + sh.getRange(1, 1, 1, lc).getDisplayValues()[0].join(' | ')); });
  console.log(out.join('\n')); return out.join('\n');
}
/** Rode uma vez no editor: marca na planilha da validade todos os pulados já registrados em Validade_Pulados. */
function marcarPuladosNaValidade() {
  const t = lerTab(ABA_VPUL, COLS_VPUL), c = t.colunas, k = function (l, n) { return l[c.indexOf(n)]; }; let n = 0;
  t.registros.forEach(function (l) { const ab = k(l, 'Status') === 'Pulado';
    vlcMarcarPulo(k(l, 'ID_Item'), ab, 'Pulado em ' + k(l, 'DataHora') + ' por ' + k(l, 'Nome') + ' – ' + (k(l, 'Motivo') || 'sem motivo') + ((+k(l, 'Vezes') || 1) > 1 ? ' (' + k(l, 'Vezes') + 'x)' : '') + (ab ? '' : ' · auditado depois em ' + k(l, 'Resolvido_Em') + (k(l, 'Resolvido_Por') ? ' por ' + k(l, 'Resolvido_Por') : ''))); n++; });
  return n + ' registro(s) marcados.';
}
/** Endereço pulado que depois foi auditado: fecha o registro (continua contado como pulado). */
function vlcPuladoResolver(idItem, quem) {
  try {
    const A = abaRot(ABA_VPUL, COLS_VPUL), sh = A.sh, cab = A.cab, n = sh.getLastRow(); if (n < 2) return;
    const v = sh.getRange(2, 1, n - 1, cab.length).getDisplayValues(), iI = cab.indexOf('ID_Item'), iS = cab.indexOf('Status'), agora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
    let teve = false;
    v.forEach(function (l, i) { if (String(l[iI]) === String(idItem) && l[iS] === 'Pulado') { teve = true; sh.getRange(i + 2, iS + 1).setValue('Auditado depois'); sh.getRange(i + 2, cab.indexOf('Resolvido_Em') + 1).setValue(agora); sh.getRange(i + 2, cab.indexOf('Resolvido_Por') + 1).setValue(quem || ''); } });
    if (teve) vlcMarcarPulo(idItem, false, null);
  } catch (e) { }
}
/** matricula = null → pulados de todos os auditores */
function vlcPuladosAbertos(matricula) {
  try { const t = lerTab(ABA_VPUL, COLS_VPUL), c = t.colunas; return t.registros.filter(function (l) { return (matricula == null || String(l[c.indexOf('Matricula')]) === String(matricula)) && l[c.indexOf('Status')] === 'Pulado'; }).map(function (l) { return { id: l[c.indexOf('ID_Item')], motivo: l[c.indexOf('Motivo')], em: l[c.indexOf('DataHora')], vezes: l[c.indexOf('Vezes')], nome: l[c.indexOf('Nome')], mat: l[c.indexOf('Matricula')] }; }); } catch (e) { return []; }
}
/** Histórico completo dos pulados (ADM vê de todos; auditor vê os seus). */
function vlcPuladosHist(sessao) {
  const t = lerTab(ABA_VPUL, COLS_VPUL), c = t.colunas, adm = sessao.permissoes.indexOf('aud_adm') >= 0 || sessao.permissoes.indexOf('aud_fch') >= 0, iM = c.indexOf('Matricula');
  return { ok: true, colunas: c, registros: t.registros.filter(function (l) { return adm || String(l[iM]) === String(sessao.matricula); }) };
}
/** Grava o resultado no sistema AE/AP (AUDITORIA_AE ou AUDITORIA_AP) e dá baixa no endereço convocado. */
function vlcRegistrar(sessao, p) {
  const r = vlcRegistrarLote(sessao, [p])[0];
  if (!r.ok) throw new Error(r.erro);
  return r;
}
/* várias baixas de uma vez (fila do aparelho sem internet): abre a planilha de validade e lê as abas uma única vez */
function vlcRegistrarLote(sessao, lista) {
  const ss = SpreadsheetApp.openById(VALIDADE_ID), tz = Session.getScriptTimeZone(), recebido = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd'T'HH:mm:ss");
  const login = vlcLogin(ss, sessao) || String(sessao.matricula), I = vlcTab(ss, 'OPERACAO_ITENS'), porId = {};
  I.linhas.forEach(function (x) { porId[String(x.ID_ITEM)] = x; });
  const cabA = {}, novas = { AE: [], AP: [] }, mudou = [], resolvidos = [], out = [];
  ['AE', 'AP'].forEach(function (t) { const sh = ss.getSheetByName(t === 'AE' ? 'AUDITORIA_AE' : 'AUDITORIA_AP'); cabA[t] = sh ? { sh: sh, cab: sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getDisplayValues()[0].map(String) } : null; });
  (lista || []).forEach(function (p) {
    try {
      /* auditoria feita sem internet: DATA_HORA = momento da auditoria no aparelho (dd/mm/aaaa hh:mm); DATA_RECEBIDO = chegada na planilha */
      const agora = (function (q) { const m = String(q || '').match(/^(\d{2})\/(\d{2})\/(\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?/); return m ? m[3] + '-' + m[2] + '-' + m[1] + 'T' + m[4] + ':' + m[5] + ':' + (m[6] || '00') : recebido; })(p.quando);
      const it = porId[String(p.idItem)];
      if (!it) throw new Error('Endereço convocado não encontrado (' + p.idItem + ').');
      if (String(it.STATUS_ITEM).toUpperCase() === 'AUDITADO' && String(it.AUDITOR) === String(login)) { out.push({ ok: true, idCliente: p.idCliente, repetido: true, divergencia: it.DIVERGENCIA || '' }); return; }
      if (String(it.STATUS_ITEM).toUpperCase() === 'AUDITADO') throw new Error('Este endereço já foi auditado por ' + it.AUDITOR + '.');
      const tipo = String(it.TIPO).toUpperCase() === 'AP' ? 'AP' : 'AE', val = String(p.validade || ''), qtd = String(p.qtd || '');
      const id = (tipo === 'AE' ? 'AE-' : 'AP-') + Utilities.formatDate(new Date(), tz, 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 1000);
      const dtv = (function (x) { x = String(x || '').trim(); const m = x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : x.slice(0, 10); })(it.DTVAL);
      let div = !it.DTVAL ? 'SEM VALIDADE NO SISTEMA' : (val && val !== dtv ? 'VALIDADE' : '');
      if (tipo === 'AP' && qtd && it.QTDE && Number(qtd) !== Number(it.QTDE)) div = (div ? div + '; ' : '') + 'QTDE (' + qtd + ' x ' + it.QTDE + ')';
      const obs = ('[App STA] ' + (p.resultado || '') + (p.obs ? ' — ' + p.obs : '')).slice(0, 500);
      const base = { ID_REGISTRO: id, ID_OPERACAO: it.ID_OPERACAO, ID_ITEM: it.ID_ITEM, CHAVE_AE: it.CHAVE_AE, CHAVE_SEC: it.CHAVE_SEC, RUA: it.RUA, PREDIO: it.PREDIO, NIVEL: it.NIVEL, APTO: it.APTO,
        CODPRODUTO: it.CODPRODUTO, DESCRICAO: it.DESCRICAO, QTDE_SISTEMA: it.QTDE, VALIDADE_SISTEMA: it.DTVAL, DIVERGENCIA: div, OBS: obs, AUDITOR: login, DATA_HORA: agora, DATA_RECEBIDO: recebido,
        ID_CLIENTE: p.idCliente || id, STATUS: 'CONCLUIDA', ORIGEM: 'APP STA' };
      /* várias validades no mesmo endereço: AP grava uma linha por validade (LOTE_SEQ); AE grava a menor e anota as demais na observação */
      const lotes = (Array.isArray(p.lotes) && p.lotes.length ? p.lotes : [{ validade: val, qtd: qtd }]).filter(function (l) { return l && l.validade; });
      if (tipo === 'AE' && lotes.length > 1) base.OBS = (base.OBS + ' | outras validades: ' + lotes.slice(1).map(function (l) { return l.validade + (l.qtd ? ' x ' + l.qtd : ''); }).join(', ')).slice(0, 500);
      if (lotes.length > 1 && dtv && lotes.some(function (l) { return l.validade !== dtv; }) && div.indexOf('VALIDADE') < 0) div = 'VALIDADE' + (div ? '; ' + div : '');
      base.DIVERGENCIA = div;
      const regs = tipo === 'AE' ? [Object.assign({}, base, { VALIDADE_FISICA: lotes[0] ? lotes[0].validade : val })] :
        lotes.map(function (l, n) { return Object.assign({}, base, { ID_LINHA: id + '-' + (n + 1), LOTE_SEQ: n + 1, VALIDADE_ENCONTRADA: l.validade, QTDE_ENCONTRADA: l.qtd || '' }); });
      if (!cabA[tipo]) throw new Error('Aba ' + (tipo === 'AE' ? 'AUDITORIA_AE' : 'AUDITORIA_AP') + ' não encontrada na planilha de validade.');
      regs.forEach(function (reg) { novas[tipo].push(cabA[tipo].cab.map(function (k) { return reg[k] == null ? '' : reg[k]; })); });
      const upd = { STATUS_ITEM: 'AUDITADO', AUDITOR: login, DATA_STATUS: agora, ID_REGISTRO: id, DIVERGENCIA: div, RESERVADO_POR: '', RESERVADO_ATE: '', VERSAO: Number(it.VERSAO || 1) + 1 };
      Object.assign(it, upd); mudou.push({ linha: it._linha, upd: upd, op: it.ID_OPERACAO }); resolvidos.push(it.ID_ITEM);
      out.push({ ok: true, idCliente: p.idCliente, idRegistro: id, divergencia: div, tipo: tipo });
    } catch (e) { out.push({ ok: false, idCliente: p && p.idCliente, erro: String(e.message || e) }); }
  });
  /* grava: uma escrita por aba de auditoria e uma por linha de item */
  ['AE', 'AP'].forEach(function (t) { const L = novas[t]; if (L.length) cabA[t].sh.getRange(cabA[t].sh.getLastRow() + 1, 1, L.length, cabA[t].cab.length).setValues(L); });
  if (mudou.length) {
    const cols = Object.keys(mudou[0].upd).map(function (k) { return I.cab.indexOf(k); }).filter(function (j) { return j >= 0; });
    if (cols.length) {
      const c0 = Math.min.apply(null, cols), c1 = Math.max.apply(null, cols), larg = c1 - c0 + 1;
      mudou.forEach(function (m) {
        const rg = I.sh.getRange(m.linha, c0 + 1, 1, larg), v = rg.getValues()[0], fo = rg.getFormulas()[0];
        const lin = v.map(function (x, k) { const nome = I.cab[c0 + k]; if (nome in m.upd) return m.upd[nome]; return fo[k] ? fo[k] : x; });
        rg.setValues([lin]);
      });
    }
    const ops = {}; mudou.forEach(function (m) { ops[m.op] = 1; });
    try { const c = CacheService.getScriptCache(); Object.keys(ops).forEach(function (o) { c.remove('painel_' + o); }); } catch (e) { }
  }
  if (resolvidos.length) vlcPuladosResolverLote(resolvidos, sessao.nome || sessao.matricula);
  return out;
}
/* pulados que acabaram de ser auditados: uma leitura da aba de pulados para o lote inteiro */
function vlcPuladosResolverLote(ids, quem) {
  try {
    const A = abaRot(ABA_VPUL, COLS_VPUL), sh = A.sh, cab = A.cab, n = sh.getLastRow(); if (n < 2) return;
    const set = {}; ids.forEach(function (x) { set[String(x)] = 1; });
    const iI = cab.indexOf('ID_Item'), iS = cab.indexOf('Status'), v = sh.getRange(2, 1, n - 1, cab.length).getDisplayValues();
    if (!v.some(function (l) { return set[String(l[iI])] && l[iS] === 'Pulado'; })) return;
    ids.forEach(function (id) { vlcPuladoResolver(id, quem); });
  } catch (e) { }
}
/** Rode uma vez no editor para autorizar o acesso à planilha de validade. */
function testarValidade() { const r = valLer(); return Object.keys(r.abas).map(function (k) { return k + ': ' + r.abas[k].valores.length + ' linhas'; }).join(' | '); }
/* ===================== Auditoria de BOX ===================== */
/** Box auditados (tudo) + ocorrências de conferente das auditorias de cargas dos últimos 62 dias (para o alerta do dia seguinte). */
function boxLer() {
  const ss = abrirPlanilha(), lim = new Date(); lim.setDate(lim.getDate() - 62);
  const car = lerAba(ss, ABAS.cargas.nome, ['ID_Auditoria', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Matricula_Conferente', 'Nome_Conferente', 'Box', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'Motivo', 'Valor_Total', 'Causador', 'Matricula_Causador', 'Nome_Causador']);
  const iD = car.colunas.indexOf('DataHora'), iC = car.colunas.indexOf('Causador');
  car.registros = car.registros.filter(function (l) { const d = dataDeTexto(l[iD]); return String(l[iC]) !== 'Separador' && (!d || d >= lim); });
  return { ok: true, box: lerAba(ss, ABAS.box.nome, CAMPOS_BOX), cargas: car };
}
/** 'dd/MM/yyyy HH:mm(:ss)' → Date (ou null). */
function dataDeTexto(s) {
  if (s instanceof Date) return s;
  const m = String(s || '').match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  return m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) : null;
}
/* ===================== Contagens do SAC (contagem física pelos auditores) ===================== */
function sctPode(sessao) {
  const p = function (x) { return sessao.permissoes.indexOf(x) >= 0; }, mat = String(sessao.matricula);
  const conta = p('aud_adm') || p('aud_sct') || CONTADORES_SAC.indexOf(mat) >= 0;
  return { conta: conta, ver: conta || p('aud_sca') || p('aud_sol') || p('ce_gest') || GESTORES_APP.indexOf(mat) >= 0, adm: p('aud_adm') };
}
function sctAba() {
  const sh = abrirPlanilha().getSheetByName(ABAS.solicit.nome);
  if (!sh || sh.getLastRow() < 1) throw new Error('Aba ' + ABAS.solicit.nome + ' sem solicitações.');
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  SCT_COLS.forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
  return { sh: sh, cab: cab };
}
/** Lista as solicitações com os campos da contagem. pendentes=true: só as que ainda faltam contar (a fila dos auditores). */
function sctLer(dados, sessao) {
  const P = sctPode(sessao);
  if (!P.ver) return { ok: false, erro: 'Sem permissão das contagens do SAC (aud_sct ou aud_sca).' };
  const t = lerAba(abrirPlanilha(), ABAS.solicit.nome, CAMPOS_SOL);
  if (dados.pendentes) {
    const iS = t.colunas.indexOf('Contagem_Status'), iR = t.colunas.indexOf('Resultado');
    t.registros = t.registros.filter(function (l) { return String(l[iS]) !== 'Contada' && !/n[aã]o autorizada/i.test(String(l[iR])); });
  }
  return Object.assign({ ok: true, agora: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'), conta: P.conta }, t);
}
/** Assumir / devolver / responder uma contagem (sempre dentro do lock). */
function sctGravar(dados, sessao) {
  const P = sctPode(sessao), mat = String(sessao.matricula), nome = String(sessao.nome || nomeDaMatricula(mat) || mat);
  if (!P.conta) return { ok: false, erro: 'Só os auditores de contagem (aud_sct) podem fazer a contagem.' };
  const A = sctAba(), sh = A.sh, cab = A.cab, n = sh.getLastRow();
  if (n < 2) return { ok: false, erro: 'Solicitação não encontrada.' };
  const ids = sh.getRange(2, cab.indexOf('ID_Auditoria') + 1, n - 1, 1).getDisplayValues().map(function (l) { return String(l[0]); }), k = ids.indexOf(String(dados.id || ''));
  if (k < 0) return { ok: false, erro: 'Solicitação não encontrada (se acabou de ser criada, tente em instantes).' };
  const lin = k + 2, linha = sh.getRange(lin, 1, 1, cab.length).getDisplayValues()[0], o = {};
  cab.forEach(function (c, i) { o[c] = linha[i]; });
  const agora = new Date(), tz = Session.getScriptTimeZone(), em = Utilities.formatDate(agora, tz, 'dd/MM/yyyy HH:mm:ss');
  const min = function (s) { const d = dataDeTexto(s); return d ? Math.max(0, Math.round((agora - d) / 60000)) : ''; };
  const set = function (c, v) { const i = cab.indexOf(c); if (i >= 0) sh.getRange(lin, i + 1).setNumberFormat('@').setValue(v == null ? '' : String(v)); };
  const dono = String(o.Contagem_Assumida_Mat || ''), venceu = dono && min(o.Contagem_Assumida_Em) !== '' && min(o.Contagem_Assumida_Em) > SCT_EXPIRA_MIN;
  const assumido = dono ? { mat: dono, por: o.Contagem_Assumida_Por, em: o.Contagem_Assumida_Em } : null;
  if (o.Contagem_Status === 'Contada') return { ok: false, erro: 'Esta contagem já foi feita por ' + (o.Contado_Por || '—') + ' em ' + o.Contado_Em + '.', contada: true };
  if (/n[aã]o autorizada/i.test(o.Resultado || '')) return { ok: false, erro: 'Esta solicitação foi marcada como contagem não autorizada.' };
  const deOutro = dono && dono !== mat && !venceu && !P.adm;
  if (dados.acao === 'sct_assumir') {
    if (dono === mat) return { ok: true, em: o.Contagem_Assumida_Em, assumido: assumido };
    if (deOutro) return { ok: false, erro: 'Esta contagem já foi assumida por ' + (o.Contagem_Assumida_Por || dono) + ' às ' + String(o.Contagem_Assumida_Em).slice(11, 16) + '.', assumido: assumido };
    set('Contagem_Status', 'Em contagem'); set('Contagem_Assumida_Mat', mat); set('Contagem_Assumida_Por', nome); set('Contagem_Assumida_Em', em); set('Tempo_Assumir_Min', min(o.DataHora));
    return { ok: true, em: em, assumido: { mat: mat, por: nome, em: em } };
  }
  if (dados.acao === 'sct_liberar') {
    if (!dono) return { ok: true };
    if (dono !== mat && !P.adm) return { ok: false, erro: 'Só ' + (o.Contagem_Assumida_Por || dono) + ' (quem assumiu) pode devolver esta contagem.' };
    ['Contagem_Assumida_Mat', 'Contagem_Assumida_Por', 'Contagem_Assumida_Em', 'Tempo_Assumir_Min'].forEach(function (c) { set(c, ''); }); set('Contagem_Status', 'Aguardando');
    return { ok: true };
  }
  /* sct_responder */
  if (deOutro) return { ok: false, erro: 'Esta contagem está com ' + (o.Contagem_Assumida_Por || dono) + '. Só quem assumiu pode responder.', assumido: assumido };
  const int = function (v) { const x = String(v == null ? '' : v).trim(); if (x === '') return 0; const n2 = Number(x.replace(',', '.')); if (!isFinite(n2) || n2 < 0 || n2 > 1e7) throw new Error('Quantidade inválida.'); return Math.round(n2); };
  const cx = int(dados.caixas), un = int(dados.unidades), upc = int(dados.upc), tot = cx * (upc || 0) + un;
  if (String(dados.caixas == null ? '' : dados.caixas).trim() === '' && String(dados.unidades == null ? '' : dados.unidades).trim() === '') throw new Error('Informe a quantidade de caixas e/ou de unidades.');
  if (cx > 0 && !upc) throw new Error('Informe quantas unidades tem cada caixa.');
  if (!dono || venceu || (dono !== mat && P.adm)) { set('Contagem_Assumida_Mat', mat); set('Contagem_Assumida_Por', nome); set('Contagem_Assumida_Em', dono && !venceu ? o.Contagem_Assumida_Em : em); if (!dono || venceu) set('Tempo_Assumir_Min', min(o.DataHora)); }
  const ini = dono && !venceu ? o.Contagem_Assumida_Em : em;
  set('Endereco_Contagem', String(dados.endereco || '').slice(0, 300)); set('Qtd_Caixas', cx); set('Qtd_Unidades', un); set('Un_Por_Caixa', upc || '');
  set('Qtd_Contada_Total', tot); set('Diferenca_Contagem', o.Quantidade !== '' && isFinite(Number(o.Quantidade)) ? tot - Number(o.Quantidade) : '');
  set('Contado_Por_Mat', mat); set('Contado_Por', nome); set('Contado_Em', em); set('Tempo_Contagem_Min', min(ini)); set('Obs_Contagem', String(dados.obs || '').slice(0, 300)); set('Contagem_Status', 'Contada');
  return { ok: true, em: em, total: tot, min: min(ini) };
}
/** Responde uma solicitação de contagem: grava a resposta e o tempo (minutos) desde a solicitação. */
function solResponder(id, qtd, resultado, sessao) {
  const ss = abrirPlanilha(), sh = ss.getSheetByName(ABAS.solicit.nome);
  if (!sh || sh.getLastRow() < 2) throw new Error('Solicitação não encontrada.');
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), ids = sh.getRange(2, cab.indexOf('ID_Auditoria') + 1, sh.getLastRow() - 1, 1).getDisplayValues();
  let lin = -1; ids.forEach(function (l, i) { if (String(l[0]) === String(id)) lin = i + 2; });
  if (lin < 0) throw new Error('Solicitação não encontrada.');
  const dh = String(sh.getRange(lin, cab.indexOf('DataHora') + 1).getDisplayValue()), m = dh.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?/);
  const agora = new Date(), ini = m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0)) : agora, min = Math.max(0, Math.round((agora - ini) / 60000));
  const em = Utilities.formatDate(agora, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
  const set = function (c, v) { const i = cab.indexOf(c); if (i >= 0) sh.getRange(lin, i + 1).setNumberFormat('@').setValue(String(v)); };
  set('Status', 'Respondida'); set('DataHora_Resposta', em); set('Qtd_Contada', qtd); set('Resultado', resultado || 'Respondida');
  set('Respondido_Por', (sessao.nome || '') + ' (' + sessao.matricula + ')'); set('Tempo_Resposta_Min', min);
  return { ok: true, em: em, min: min };
}
ABAS.ncaud = {
  nome: 'NC_Auditores', perm: ['ce_gest', 'aud_adm'],
  colunas: ['ID_Auditoria', 'Data', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Matricula_Colaborador', 'Nome_Colaborador', 'Tipo', 'Meta', 'Periodo', 'Meta_Valor', 'Realizado', 'Percentual', 'Descricao', 'Medida', 'Prazo', 'Status', 'Recebido_Em', 'Origem', 'Chave', 'Aplicada_Em', 'Aplicada_Por'],
  texto: ['ID_Auditoria', 'Data', 'DataHora', 'Matricula_Auditor', 'Matricula_Colaborador', 'Prazo']
};
ABAS.spkh = {
  nome: 'Saldo_Picking_Historico', perm: ['ce_gest', 'aud_adm'],
  colunas: ['ID_Auditoria', 'Data', 'DataHora', 'Data_Referencia', 'Quantidade_Itens', 'Matricula_Colaborador', 'Nome_Colaborador', 'Observacao', 'Lancado_Em', 'Matricula_Auditor', 'Nome_Auditor', 'Recebido_Em'],
  texto: ['ID_Auditoria', 'Data', 'DataHora', 'Data_Referencia', 'Lancado_Em', 'Matricula_Auditor', 'Matricula_Colaborador']
};
ABAS.feedback = {
  nome: 'Feedback_Auditores', perm: ['ce_gest', 'aud_adm'],
  colunas: ['ID_Auditoria', 'Data', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Matricula_Colaborador', 'Nome_Colaborador', 'Periodo', 'Resumo', 'Status', 'Recebido_Em'],
  texto: ['ID_Auditoria', 'Data', 'DataHora', 'Matricula_Auditor', 'Matricula_Colaborador']
};
ABAS.validade = {
  nome: 'Auditoria_Validade_App', perm: 'aud_vld',
  colunas: ['ID_Auditoria', 'Data', 'DataHora', 'Tipo', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Endereco', 'Rua', 'Validade', 'Validades', 'Dias_Para_Vencer', 'Quantidade', 'Resultado', 'Peso_Validade',
    'Possui_NC', 'Matricula_Colaborador_NC', 'Nome_Colaborador_NC', 'Funcao_Colaborador_NC', 'Observacao', 'Matricula_Auditor', 'Nome_Auditor', 'Links_Fotos', 'Recebido_Em', 'Vl_Unitario', 'Valor_Divergencia', 'Matricula_Encarregado', 'Nome_Encarregado'],
  texto: ['ID_Auditoria', 'Data', 'DataHora', 'Numero_OS', 'Codigo_Produto', 'Endereco', 'Rua', 'Validade', 'Matricula_Colaborador_NC', 'Matricula_Auditor']
};
const CAMPOS_VLA = ['ID_Auditoria', 'Data', 'DataHora', 'Tipo', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Endereco', 'Rua', 'Validade', 'Validades', 'Dias_Para_Vencer', 'Quantidade', 'Resultado', 'Peso_Validade',
  'Possui_NC', 'Matricula_Colaborador_NC', 'Nome_Colaborador_NC', 'Funcao_Colaborador_NC', 'Observacao', 'Matricula_Auditor', 'Nome_Auditor', 'Links_Fotos', 'Vl_Unitario', 'Valor_Divergencia', 'Matricula_Encarregado', 'Nome_Encarregado'];
const CAMPOS_CNT = ['ID_Auditoria', 'Data', 'DataHora', 'Rua_Inicial', 'Rua_Final', 'Ruas', 'Qtd_Ruas', 'Qtd_Enderecos', 'Observacao', 'Matricula_Auditor', 'Nome_Auditor', 'Metodo', 'Enderecos', 'Data_Relatorio', 'Links_Fotos', 'Sem_Foto', 'Qtd_Fotos', 'Recebido_Em'];
const CAMPOS_ADG = ['ID_Auditoria', 'Data', 'DataHora', 'Cod_Cliente', 'Nome_Cliente', 'Municipio_CNPJ', 'Tipo', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'Vl_Unitario', 'Valor',
  'Numero_Carga', 'Numero_Nota', 'Matricula_Conferente', 'Conferente', 'Funcao_Conferente', 'Observacao', 'Matricula_Registrou', 'Nome_Registrou', 'Links_Fotos'];
const MOTIVOS_PROCURA = ['Produto encontrado', 'Encontrado parcialmente', 'Produto não encontrado', 'Produto cortado'];
const CAMPOS_PRO = ['ID_Auditoria', 'Data', 'DataHora', 'Carregamento', 'Box', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'Vl_Unitario', 'Valor_Total', 'Motivo', 'Motivo_Procura', 'Qtd_Pedida', 'Qtd_Encontrada', 'Qtd_Falta', 'Valor_Encontrado', 'Valor_Falta', 'Observacao', 'Matricula_Auditor', 'Nome_Auditor'];
const STATUS_SAC = ['Aberta', 'Em tratativa', 'Encerrada'];
const CAMPOS_SAC = ['ID_Auditoria', 'Data', 'DataHora', 'Carregamento', 'NF', 'Codigo_Produto', 'Descricao', 'Quantidade', 'Vl_Unitario', 'Valor', 'Motivo',
  'Matricula_Conferente', 'Conferente', 'Funcao_Conferente', 'Observacao', 'Status_NC', 'Historico', 'Matricula_Registrou', 'Nome_Registrou', 'Origem', 'Links_Fotos', 'Recebido_Em'];
const MOTIVOS_PP = ['Mercadoria avariada', 'Consumo indevido por colaborador'];
const STATUS_VALE = ['Pendente', 'Emitido', 'Não emitido'];
const CAMPOS_PP = ['ID_Auditoria', 'Data', 'DataHora', 'Matricula_Seguranca', 'Nome_Seguranca', 'Codigo_Produto', 'Descricao', 'Quantidade', 'Valor',
  'Rua', 'Predio', 'Nivel', 'Apartamento', 'Motivo', 'Matricula_Colaborador', 'Colaborador_Responsavel', 'Funcao_Colaborador',
  'Matricula_Encarregado', 'Encarregado_Setor', 'Assinatura_Encarregado', 'Status_Vale', 'Vale_Confirmado_Por', 'Vale_Confirmado_Em',
  'Observacao', 'Vl_Unitario', 'Links_Fotos', 'Recebido_Em', 'Vale_Assumido_Mat', 'Vale_Assumido_Por', 'Vale_Assumido_Em'];
const MOTIVOS_CARGA = ['Falta', 'Avaria', 'Abastecimento', 'Sobras', 'Produto trocado', 'Produto próximo ao vencimento'];

/* ===================== Entradas ===================== */

function doPost(e) {
  if (!e || !e.postData) return resposta({ ok: false, erro: 'Chame pelo aplicativo. Para testar no editor, execute testeGravacao.' });
  let dados;
  try { dados = JSON.parse(e.postData.contents); } catch (err) { return resposta({ ok: false, erro: 'Dados inválidos.' }); }

  if (dados.acao === 'login') return resposta(login(dados.matricula, dados.senha));
  if (dados.acao === 'mis_link_ver' || dados.acao === 'mis_link_enviar') {
    try {
      if (!misLinkOk(dados.k)) return resposta({ ok: false, erro: 'Link inválido ou desativado. Peça o link atualizado ao gestor.', link: false });
      if (dados.acao === 'mis_link_ver') {
        let colab = [];
        try { colab = lerTabelaSimples(abrirPlanilha(), ABA_COLAB, 3); } catch (e) {}
        return resposta({ ok: true, setores: SETORES_MIS, colaboradores: colab });
      }
      const mat = String(dados.resp_mat || '').replace(/\D/g, '').slice(0, 12), nome = String(nomeDaMatricula(mat) || dados.resp_nome || '').trim().toUpperCase().slice(0, 80);
      if (!mat || !nome) return resposta({ ok: false, erro: 'Informe sua matrícula e seu nome.' });
      const m = dados.missao || {}; m.Status = 'Aguardando aprovação';
      const lk = LockService.getScriptLock(); lk.waitLock(30000);
      try { return resposta(misSalvar(m, { matricula: mat, nome: nome + ' · link' }, 'Link')); } finally { lk.releaseLock(); }
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }

  const sessao = validarToken(dados.token);
  if (!sessao.ok) return resposta({ ok: false, erro: sessao.erro, login: true });

  if (dados.acao === 'fotos') return resposta(lerFotos(dados.ids));
  if (['mot_ler', 'mot_salvar'].indexOf(dados.acao) >= 0) {
    if (dados.acao === 'mot_salvar' && ['aud_adm', 'aud_sol', 'aud_lib', 'ce_est', 'ce_pcg', 'ce_rtz', 'ce_gest'].every(function (x) { return sessao.permissoes.indexOf(x) < 0; })) return resposta({ ok: false, erro: 'Sem permissão para motoristas.' });
    try {
      const M = abaRot('Motoristas_Cadastro', ['Matricula', 'Nome', 'Tipo', 'Cadastrado_Por', 'Cadastrado_Em']);
      if (dados.acao === 'mot_ler') return resposta(Object.assign({ ok: true }, lerTab('Motoristas_Cadastro', ['Matricula', 'Nome', 'Tipo', 'Cadastrado_Por', 'Cadastrado_Em'])));
      const m = String(dados.matricula || '').replace(/\D/g, ''), n = String(dados.nome || '').trim().toUpperCase();
      if (!m || !n) return resposta({ ok: false, erro: 'Informe código e nome.' });
      const o = { Matricula: m, Nome: n, Tipo: String(dados.tipo || ''), Cadastrado_Por: (sessao.nome || '') + ' (' + sessao.matricula + ')', Cadastrado_Em: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss') };
      M.sh.getRange(M.sh.getLastRow() + 1, 1, 1, M.cab.length).setNumberFormat('@').setValues([M.cab.map(function (k) { return o[k] == null ? '' : String(o[k]); })]);
      return resposta({ ok: true });
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (dados.acao === 'noticias') { try { return resposta(noticias(String(dados.cat || ''), !!dados.forca)); } catch (err) { return resposta({ ok: false, erro: 'Não consegui ler as notícias: ' + (err.message || err) }); } }
  if (['chep_salvar', 'chep_ler', 'chep_loja'].indexOf(dados.acao) >= 0) {
    if (['aud_adm', 'aud_chp', 'aud_com'].every(function (x) { return sessao.permissoes.indexOf(x) < 0; })) return resposta({ ok: false, erro: 'Sem permissão do setor Chep (aud_chp).' });
    try {
      if (dados.acao === 'chep_ler') return resposta(Object.assign({ ok: true }, lerTab(ABA_CHEP, COLS_CHEP)));
      if (dados.acao === 'chep_loja') return resposta(chepLoja(dados.id, dados.destino));
      const lkc = LockService.getScriptLock(); lkc.waitLock(30000);
      try { return resposta(chepSalvar(dados.doc || {}, dados.b64 || '', sessao)); } finally { lkc.releaseLock(); }
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (dados.acao === 'vlc_minhas' || dados.acao === 'vlc_registrar' || dados.acao === 'vlc_lote' || dados.acao === 'vlc_pular' || dados.acao === 'vlc_pul_hist') {
    if (['aud_adm', 'aud_vld'].every(function (x) { return sessao.permissoes.indexOf(x) < 0; })) return resposta({ ok: false, erro: 'Sem permissão de auditoria de validade (aud_vld).' });
    try {
      if (dados.acao === 'vlc_minhas') return resposta(vlcMinhas(sessao, !!dados.todos));
      if (dados.acao === 'vlc_pul_hist') return resposta(vlcPuladosHist(sessao));
      if (dados.acao === 'vlc_pular') { const lkp = LockService.getScriptLock(); lkp.waitLock(30000); try { return resposta(vlcPular(sessao, dados)); } finally { lkp.releaseLock(); } }
      const lkv = LockService.getScriptLock(); lkv.waitLock(30000);
      try { return resposta(dados.acao === 'vlc_lote' ? { ok: true, resultados: vlcRegistrarLote(sessao, (dados.itens || []).slice(0, 60)) } : vlcRegistrar(sessao, dados)); } finally { lkv.releaseLock(); }
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (dados.acao === 'ncaud_status') {
    if (['aud_adm', 'ce_gest'].every(function (x) { return sessao.permissoes.indexOf(x) < 0; })) return resposta({ ok: false, erro: 'Sem permissão de gestão (ce_gest).' });
    try { return resposta(ncaudStatus(dados)); } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (dados.acao === 'ncaud_excluir') {
    if (['aud_adm', 'ce_gest'].every(function (x) { return sessao.permissoes.indexOf(x) < 0; })) return resposta({ ok: false, erro: 'Sem permissão de gestão (ce_gest).' });
    const lkn = LockService.getScriptLock(); lkn.waitLock(30000);
    try { return resposta(ncaudExcluir(dados.id, dados.motivo, sessao)); } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
    finally { lkn.releaseLock(); }
  }
  if (dados.acao === 'vlc_metas') {
    if (['aud_adm', 'ce_gest'].every(function (x) { return sessao.permissoes.indexOf(x) < 0; })) return resposta({ ok: false, erro: 'Sem permissão de gestão (ce_gest).' });
    try { return resposta(vlcMetas()); } catch (err) { return resposta({ ok: false, erro: 'Planilha de validade: ' + String(err.message || err) }); }
  }
  if (dados.acao === 'val_ler') {
    if (['aud_adm', 'aud_com', 'aud_fch', 'aud_vld'].every(function (x) { return sessao.permissoes.indexOf(x) < 0; })) return resposta({ ok: false, erro: 'Sem permissão para o fechamento de validade (aud_vld ou aud_fch).' });
    try { const r = valLer(); try { r.pulados = lerTab(ABA_VPUL, COLS_VPUL); } catch (e) { } return resposta(r); } catch (err) { return resposta({ ok: false, erro: 'Não consegui abrir a planilha de validade: ' + String(err.message || err) + ' (a conta dona do Apps Script precisa ter acesso a ela).' }); }
  }
  if (dados.acao === 'box_ler') {
    const pb = function (x) { return sessao.permissoes.indexOf(x) >= 0; };
    if (!['aud_adm', 'aud_box', 'aud_car', 'aud_com', 'ce_gest', 'aud_fch'].some(pb)) return resposta({ ok: false, erro: 'Sem permissão da auditoria de BOX (aud_box).' });
    try { return resposta(boxLer()); } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (['sct_ler', 'sct_assumir', 'sct_liberar', 'sct_responder'].indexOf(dados.acao) >= 0) {
    try {
      if (dados.acao === 'sct_ler') return resposta(sctLer(dados, sessao));
      const lkt = LockService.getScriptLock(); lkt.waitLock(30000);
      try { return resposta(sctGravar(dados, sessao)); } finally { lkt.releaseLock(); }
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (dados.acao === 'sol_ler' || dados.acao === 'sol_responder') {
    if (sessao.permissoes.indexOf('aud_adm') < 0 && sessao.permissoes.indexOf('aud_sol') < 0) return resposta({ ok: false, erro: 'Sem permissão de solicitação de contagens (aud_sol).' });
    try {
      if (dados.acao === 'sol_ler') { const t = lerAba(abrirPlanilha(), ABAS.solicit.nome, CAMPOS_SOL); return resposta(Object.assign({ ok: true }, t)); }
      const lks = LockService.getScriptLock(); lks.waitLock(30000);
      try { return resposta(solResponder(dados.id, dados.qtd, dados.resultado, sessao)); } finally { lks.releaseLock(); }
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  /* Quadro_Repositores para todos os usuários logados: o app associa rua → repositor sempre pela planilha */
  if (dados.acao === 'quadro_ler') {
    try { return resposta({ ok: true, quadro: lerQuadro(abrirPlanilha()) }); } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (['rot_salvar', 'rot_ler', 'rot_status'].indexOf(dados.acao) >= 0) {
    const podeR = function (x) { return sessao.permissoes.indexOf('aud_adm') >= 0 || sessao.permissoes.indexOf(x) >= 0; };
    if (dados.acao === 'rot_ler' && !podeR('aud_com')) return resposta({ ok: false, erro: 'Sem permissão de comissão (aud_com).' });
    if (dados.acao !== 'rot_ler' && !podeR('aud_rot') && !podeR('aud_com') && !podeR('ce_est')) return resposta({ ok: false, erro: 'Sem permissão de rotinas (aud_rot).' });
    try {
      if (dados.acao === 'rot_status') return resposta(rotStatus());
      if (dados.acao === 'rot_ler') return resposta(rotLer());
      const lkr = LockService.getScriptLock(); lkr.waitLock(30000);
      try { return resposta(rotSalvar(dados.rotina, dados.data, dados.linhas || [], dados.arquivo || '', sessao)); } finally { lkr.releaseLock(); }
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (['mis_ler', 'mis_salvar', 'mis_excluir', 'mis_link', 'mis_status'].indexOf(dados.acao) >= 0) {
    const pm = function (x) { return sessao.permissoes.indexOf(x) >= 0; };
    if (!(pm('aud_adm') || pm('aud_mis') || pm('ce_gest') || GESTORES_APP.indexOf(String(sessao.matricula)) >= 0 || APROVADORES_MIS.indexOf(String(sessao.matricula)) >= 0)) return resposta({ ok: false, erro: 'Sem permissão de Missões Logísticas (aud_mis).' });
    try {
      if (dados.acao === 'mis_ler') return resposta(Object.assign({ ok: true }, lerAba(abrirPlanilha(), ABA_MIS, COLS_MIS)));
      if (dados.acao === 'mis_link') return resposta({ ok: true, k: misLinkChave() });
      const lkm = LockService.getScriptLock(); lkm.waitLock(30000);
      try { return resposta(dados.acao === 'mis_salvar' ? misSalvar(dados.missao || {}, sessao) : dados.acao === 'mis_status' ? misStatus(String(dados.id || ''), String(dados.status || ''), String(dados.obs || ''), sessao) : misExcluir(String(dados.id || ''), sessao)); } finally { lkm.releaseLock(); }
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (dados.acao === 'alerta_gestao' || dados.acao === 'alerta_gestao_listar') {
    try { return resposta(agAcao(dados, sessao)); } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (dados.acao === 'vale_assumir') {
    const lka = LockService.getScriptLock(); lka.waitLock(30000);
    try { return resposta(valeAssumir(dados, sessao)); } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); } finally { lka.releaseLock(); }
  }
  if (['vc_listar', 'vc_solicitar', 'vc_decidir', 'vc_cancelar', 'vc_assinatura_salvar', 'vc_emissao'].indexOf(dados.acao) >= 0) {
    try { return resposta(cvlAcao(dados, sessao)); } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
  }
  if (dados.acao === 'pcg_reg_salvar') {
    if (['aud_adm', 'aud_com', 'ce_pcg', 'ce_gest', 'ce_rtz'].every(function (x) { return sessao.permissoes.indexOf(x) < 0; })) return resposta({ ok: false, erro: 'Sem permissão para a Prévia de Cargas (ce_pcg).' });
    const lkr = LockService.getScriptLock(); lkr.waitLock(30000);
    try { const rr = pcgRegSalvar(dados.itens, sessao); if (Array.isArray(dados.mot)) rr.motoristas = pcgMotSalvar(dados.mot); return resposta(rr); } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); } finally { lkr.releaseLock(); }
  }
  if (dados.acao === 'painel_ler' || dados.acao === 'painel_salvar' || dados.acao === 'painel_ver') {
    const permP = { cesta: 'aud_ces', cesta2: 'aud_ces', fat: 'aud_fat', lib: 'aud_lib', dev: 'aud_dev', rtz72: 'ce_rtz', rtz68: 'ce_rtz', shl8361: 'ce_shl', shlval: 'ce_shl', inv: 'ce_inv', pcg: 'ce_pcg', cv: 'ce_bas', b8022: 'ce_bas', b286: 'ce_bas' }[dados.painel] || 'aud_com';
    const okP = ['aud_adm', 'aud_com', permP].concat(dados.painel === 'lib' ? ['ce_est'] : []).concat(/^rtz/.test(String(dados.painel)) ? ['ce_bas', 'ce_gest'] : []).concat(/^shl/.test(String(dados.painel)) ? ['ce_bas', 'ce_gest', 'ce_est'] : []).concat(dados.painel === 'pcg' ? ['ce_gest', 'ce_rtz'] : []).concat(dados.painel === 'cv' ? ['ce_gest', 'ce_est'] : []).concat(dados.painel === 'cesta2' ? ['ce_bas', 'ce_gest'] : []).concat(dados.painel === 'inv' ? ['ce_bas', 'ce_gest', 'ce_est'] : []).concat(/^b(8022|286)$/.test(String(dados.painel)) ? ['ce_gest', 'ce_est'] : []).some(function (x) { return sessao.permissoes.indexOf(x) >= 0; });
    const pubP = dados.acao !== 'painel_salvar' && ['cv', 'rtz72', 'rtz68', 'pcg', 'shl8361', 'shlval', 'b8022', 'b286'].indexOf(String(dados.painel)) >= 0; // acompanhamento aberto a todos os logados
    if (!okP && !pubP) return resposta({ ok: false, erro: 'Sem permissão para este painel (' + permP + ').' });
    if (dados.acao === 'painel_ler') return resposta(painelLer(dados.painel));
    if (dados.acao === 'painel_ver') return resposta(painelVer(dados.painel));
    const lkp = LockService.getScriptLock(); lkp.waitLock(30000);
    try { return resposta(painelSalvar(dados.painel, dados.dados, sessao)); }
    catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
    finally { lkp.releaseLock(); }
  }
  if (['chr_ler', 'chr_salvar', 'chr_cfg'].indexOf(dados.acao) >= 0) {
    const pr = function (x) { return sessao.permissoes.indexOf(x) >= 0; };
    const gest = pr('aud_adm') || pr('ce_gest') || pr('rec_gest');
    if (!(gest || pr('rec_cha'))) return resposta({ ok: false, erro: 'Sem permissão da chamada do Recebimento (rec_cha).' });
    if (dados.acao === 'chr_cfg' && !gest) return resposta({ ok: false, erro: 'Só a gestão do Recebimento (rec_gest) monta a equipe.' });
    const lkr = LockService.getScriptLock(); lkr.waitLock(30000);
    try {
      if (dados.acao === 'chr_ler') return resposta(Object.assign({ ok: true, config: comLer(['rec_config']).valores.rec_config || null, gestao: gest }, lerAba(abrirPlanilha(), ABA_CHAMADA_REC, CAMPOS_CHAMADA)));
      if (dados.acao === 'chr_cfg') return resposta(comSalvar('rec_config', dados.valor, sessao));
      return resposta(chaSalvar(dados.data, dados.registros || [], sessao, ABA_CHAMADA_REC));
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
    finally { lkr.releaseLock(); }
  }
  if (['com_ler', 'com_salvar', 'com_aj', 'cha_ler', 'cha_salvar', 'cl_ler', 'cl_salvar', 'cl_excluir'].indexOf(dados.acao) >= 0) {
    const pode = function (x) { return sessao.permissoes.indexOf('aud_adm') >= 0 || sessao.permissoes.indexOf(x) >= 0; };
    const ehCom = dados.acao.indexOf('com_') === 0 || dados.acao.indexOf('cl_') === 0;
    if (ehCom ? !(pode('aud_com') || pode('ce_gest')) : !(pode('aud_cha') || pode('aud_com') || pode('ce_gest'))) return resposta({ ok: false, erro: ehCom ? 'Sem permissão de comissão (aud_com).' : 'Sem permissão de chamada (aud_cha).' });
    const lkc = LockService.getScriptLock(); lkc.waitLock(30000);
    try {
      if (dados.acao === 'com_ler') return resposta(comLer(dados.chaves || []));
      if (dados.acao === 'com_salvar') return resposta(comSalvar(dados.chave, dados.valor, sessao));
      if (dados.acao === 'com_aj') return resposta(comAjSalvar(dados.mes, dados.mat, dados.item, sessao));
      if (dados.acao === 'cl_ler') return resposta(Object.assign({ ok: true }, lerAba(abrirPlanilha(), ABA_LANC, CAMPOS_LANC)));
      if (dados.acao === 'cl_salvar') return resposta(lancSalvar(dados.registros || [], sessao));
      if (dados.acao === 'cl_excluir') return resposta(lancExcluir(dados.ids || []));
      if (dados.acao === 'cha_ler') return resposta(Object.assign({ ok: true, config: comLer(['config']).valores.config || null }, lerAba(abrirPlanilha(), ABA_CHAMADA, CAMPOS_CHAMADA)));
      return resposta(chaSalvar(dados.data, dados.registros || [], sessao));
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
    finally { lkc.releaseLock(); }
  }
  if (dados.acao === 'sac_listar' || dados.acao === 'sac_status') {
    if (sessao.permissoes.indexOf('aud_adm') < 0 && sessao.permissoes.indexOf('aud_sac') < 0) return resposta({ ok: false, erro: 'Sem permissão do SAC (aud_sac).' });
    if (dados.acao === 'sac_listar') return resposta(Object.assign({ ok: true }, lerAba(abrirPlanilha(), ABAS.sac.nome, CAMPOS_SAC)));
    const lks = LockService.getScriptLock(); lks.waitLock(30000);
    try { return resposta(statusSac(dados.id, dados.status, dados.nota, sessao)); }
    catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
    finally { lks.releaseLock(); }
  }
  if (dados.acao === 'pp_listar' || dados.acao === 'pp_vale') {
    const pode = function (x) { return sessao.permissoes.indexOf('aud_adm') >= 0 || sessao.permissoes.indexOf(x) >= 0; };
    if (dados.acao === 'pp_listar') {
      if (!pode('aud_pp') && !pode('aud_vale')) return resposta({ ok: false, erro: 'Sem permissão de Prevenção de Perdas.' });
      return resposta(Object.assign({ ok: true }, lerAba(abrirPlanilha(), ABAS.pp.nome, CAMPOS_PP)));
    }
    if (!pode('aud_vale')) return resposta({ ok: false, erro: 'Confirmar vale exige a permissão aud_vale.' });
    const lkv = LockService.getScriptLock(); lkv.waitLock(30000);
    try { return resposta(confirmarVale(dados.id, dados.status, sessao)); }
    catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
    finally { lkv.releaseLock(); }
  }
  if (dados.acao === 'colab_salvar') return resposta(salvarColaboradores(dados.lista, sessao));
  if (dados.acao === 'sobras_salvar') {
    if (sessao.permissoes.indexOf('aud_adm') < 0) return resposta({ ok: false, erro: 'Importar a rotina 8074 é só para ADM.' });
    return resposta(salvarSobras(dados.linhas, sessao));
  }
  if (dados.acao === 'rotina_salvar') {
    if (sessao.permissoes.indexOf('aud_ret') < 0 && sessao.permissoes.indexOf('aud_adm') < 0) return resposta({ ok: false, erro: 'Importar a rotina exige aud_ret ou aud_adm.' });
    return resposta(salvarRotina(dados.linhas, sessao));
  }

  if (String(dados.acao || '').indexOf('admin_') === 0) {
    if (sessao.permissoes.indexOf('aud_adm') < 0) return resposta({ ok: false, erro: 'Sem permissão de administração (aud_adm).' });
    const lk = LockService.getScriptLock(); lk.waitLock(30000);
    try {
      if (dados.acao === 'admin_listar') return resposta(adminListar());
      if (dados.acao === 'admin_salvar') { const ra = adminSalvar(dados, sessao); permInvalidar(); return resposta(ra); }
      if (dados.acao === 'admin_excluir') { const rx = adminExcluir(dados.aba, dados.id); permInvalidar(); return resposta(rx); }
      return resposta({ ok: false, erro: 'Ação desconhecida.' });
    } catch (err) { return resposta({ ok: false, erro: String(err.message || err) }); }
    finally { lk.releaseLock(); }
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = abrirPlanilha();
    const grupos = {};
    (Array.isArray(dados.records) ? dados.records : []).forEach(function (r) {
      const aba = (r && r._aba) || 'ruas';
      (grupos[aba] = grupos[aba] || []).push(r);
    });
    let adicionados = 0;
    const rejeitados = [];
    const ehAdm = sessao.permissoes.indexOf('aud_adm') >= 0;
    for (const aba in grupos) {
      const cfg = ABAS[aba];
      let erro = '';
      if (!cfg) erro = 'Tipo de auditoria desconhecido: ' + aba + '. Atualize o Apps Script.';
      else if (!ehAdm && ![].concat(cfg.perm).some(function (pp) { return sessao.permissoes.indexOf(pp) >= 0; })) erro = 'A matrícula ' + sessao.matricula + ' não tem a permissão ' + [].concat(cfg.perm).join(' ou ') + ' na aba Permissionamento.';
      if (!erro) { try { adicionados += gravar(ss, cfg, grupos[aba]); if (aba === 'ncaud') { try { ncaudGestorPlanilha(ss); atualizarResumoNC(ss); } catch (e2) {} } } catch (e) { erro = String(e && e.message || e); } }
      if (erro) grupos[aba].forEach(function (r) { rejeitados.push({ id: r && r.ID_Auditoria, aba: aba, erro: erro }); });
    }
    return resposta({ ok: true, adicionados: adicionados, rejeitados: rejeitados });
  } catch (err) {
    return resposta({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const ss = abrirPlanilha();
    if (p.acao === 'sessao') return resposta(validarToken(p.token));
    if (p.acao === 'apoio') {
      const s = validarToken(p.token);
      if (!s.ok) return resposta({ ok: false, erro: s.erro, login: true });
      return resposta({ ok: true, colaboradores: lerTabelaSimples(ss, ABA_COLAB, 3), rotina: lerRotina(ss, 60) });
    }
    if (p.acao === 'fechamento') {
      const s = validarToken(p.token);
      if (!s.ok) return resposta({ ok: false, erro: s.erro, login: true });
      const tem = function (x) { return s.permissoes.indexOf('aud_adm') >= 0 || s.permissoes.indexOf('aud_com') >= 0 || s.permissoes.indexOf('aud_fch') >= 0 || s.permissoes.indexOf('aud_reg') >= 0 || s.permissoes.indexOf('ce_gest') >= 0 || s.permissoes.indexOf(x) >= 0; };
      if (!tem('aud_rua') && !tem('aud_ret') && !tem('aud_car') && !tem('aud_aer') && !tem('aud_pp') && !tem('aud_vale') && !tem('aud_sac') && !tem('aud_pro') && !tem('aud_adg') && !tem('aud_spk') && !tem('aud_sol') && !tem('aud_chp') && !tem('aud_vld') && !tem('aud_box')) return resposta({ ok: false, erro: 'Sem permissão para o fechamento.' });
      const vazio = { colunas: ['ID_Auditoria'], registros: [] };
      const out = {
        ok: true,
        ruas: !tem('aud_rua') ? vazio : lerAba(ss, ABAS.ruas.nome, ['ID_Auditoria', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Endereco', 'Rua', 'Erro_Produto', 'Prox_Vencimento',
          'Sem_Saldo', 'Avaria', 'Possui_NC', 'Qtd_Divergencia_Un', 'Valor_Divergencia', 'Matricula_Colaborador_NC', 'Nome_Colaborador_NC', 'Status_NC', 'ID_Sessao', 'Recebido_Em',
          'Produto', 'Descricao_Produto', 'Endereco_Correto', 'Data_Vencimento', 'Tipo_Avaria', 'Vl_Ult_Entrada', 'Observacao', 'Predio', 'Nivel', 'Apto', 'Funcao_Colaborador_NC', 'Links_Fotos']),
        retorno: !tem('aud_ret') ? vazio : lerAba(ss, ABAS.retorno.nome, ['ID_Auditoria', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Produto', 'Descricao_Produto', 'Rua', 'Prox_Vencimento',
          'Possui_NC', 'Qtd_Etiqueta', 'Qtd_Fisico', 'Valor_Total', 'Divergencia_Un', 'Valor_Divergencia', 'Matricula_Colaborador_NC', 'Nome_Colaborador_NC', 'Status_NC', 'ID_Sessao', 'Recebido_Em', 'Numero_OS', 'Data_Vencimento', 'Observacao', 'Vl_Ult_Entrada', 'Funcao_Colaborador_NC', 'Foto_Retorno', 'Foto_Etiqueta', 'Links_Fotos']),
        rotina: !tem('aud_ret') ? [] : lerRotina(ss, 400),
        cargas: !tem('aud_car') ? vazio : lerAba(ss, ABAS.cargas.nome, ['ID_Auditoria', 'DataHora', 'Matricula_Auditor', 'Nome_Auditor', 'Matricula_Conferente', 'Nome_Conferente', 'Box', 'Numero_OS',
          'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'Motivo', 'Valor_Total', 'Causador', 'Matricula_Causador', 'Nome_Causador', 'ID_Sessao', 'Recebido_Em', 'Links_Fotos']),
        aero: !tem('aud_aer') ? vazio : lerAba(ss, ABAS.aero.nome, ['ID_Auditoria', 'Data', 'DataHora', 'Matricula_Operador', 'Operador', 'Código', 'Descrição', 'Rua', 'O.S',
          'Tipo de O.S', 'Quantidade', 'Vl_Ult_Entrada', 'Vlr. Total', 'Observacao', 'Matricula_Auditor', 'Nome_Auditor', 'Status_NC', 'Recebido_Em', 'Links_Fotos']),
        pp: !(tem('aud_pp') || tem('aud_vale')) ? vazio : lerAba(ss, ABAS.pp.nome, CAMPOS_PP),
        sac: !tem('aud_sac') ? vazio : lerAba(ss, ABAS.sac.nome, CAMPOS_SAC),
        procura: !tem('aud_pro') ? vazio : lerAba(ss, ABAS.procura.nome, CAMPOS_PRO),
        adega: !tem('aud_adg') ? vazio : lerAba(ss, ABAS.adega.nome, CAMPOS_ADG),
        contagem: !(tem('aud_ret') || tem('aud_aer') || tem('aud_rua')) ? vazio : lerAba(ss, ABAS.contagem.nome, CAMPOS_CNT),
        saldo: !tem('aud_spk') ? vazio : lerAba(ss, ABAS.saldo.nome, CAMPOS_SPK),
        solicit: !tem('aud_sol') ? vazio : lerAba(ss, ABAS.solicit.nome, CAMPOS_SOL),
        box: !(tem('aud_box') || tem('aud_car')) ? vazio : lerAba(ss, ABAS.box.nome, CAMPOS_BOX),
        validade: !(tem('aud_vld') || tem('aud_rua')) ? vazio : lerAba(ss, ABAS.validade.nome, CAMPOS_VLA),
        chep: !(tem('aud_chp') || tem('aud_com')) ? vazio : lerTab(ABA_CHEP, COLS_CHEP),
        sobras: s.permissoes.indexOf('aud_adm') < 0 ? [] : lerSobras(ss),
        spkh: (s.permissoes.indexOf('aud_adm') >= 0 || s.permissoes.indexOf('ce_gest') >= 0 || s.permissoes.indexOf('aud_spk') >= 0) ? lerAba(ss, ABAS.spkh.nome, ABAS.spkh.colunas) : vazio,
        ncaud: (s.permissoes.indexOf('aud_adm') >= 0 || s.permissoes.indexOf('ce_gest') >= 0) ? ncaudGestorLeitura(lerAba(ss, ABAS.ncaud.nome, ABAS.ncaud.colunas)) : vazio,
        feedback: (s.permissoes.indexOf('aud_adm') >= 0 || s.permissoes.indexOf('ce_gest') >= 0) ? lerAba(ss, ABAS.feedback.nome, ABAS.feedback.colunas) : vazio,
        ncaudExcl: (s.permissoes.indexOf('aud_adm') >= 0 || s.permissoes.indexOf('ce_gest') >= 0) ? ncaudExcluidas(ss) : [],
        quadro: lerQuadro(ss)
      };
      return resposta(out);
    }
    if (p.acao === 'registros') {
      const s = validarToken(p.token);
      if (!s.ok) return resposta({ ok: false, erro: s.erro, login: true });
      return listarRegistros(ss);
    }
    return resposta({ ok: true, servico: 'Auditoria STA', versao: 104, planilha: ss.getName() });
  } catch (err) {
    return resposta({ ok: false, erro: 'Sem acesso à planilha: ' + err });
  }
}

/* ===================== Login e permissões ===================== */

function normalizar(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

const PERMISSOES_CONHECIDAS = {
  aud_rua: 'Acesso a aba de auditoria_ruas',
  aud_ret: 'Acesso a aba de auditoria_retorno',
  aud_car: 'Acesso a aba de auditoria_cargas',
  aud_aer: 'Acesso a aba de auditoria_aero',
  aud_pp: 'Acesso a aba de prevencao de perdas (segurancas)',
  aud_vale: 'Acesso a aba de emissao de vales (prevencao de perdas)',
  aud_sac: 'Acesso a aba do SAC (ocorrencias de falta e sobra)',
  aud_pro: 'Acesso a aba de auditoria de procura',
  aud_spk: 'Acesso a auditoria de saldo de picking',
  aud_rot: 'Acesso a importacao das rotinas (1707, 8597, 1350, cadastro, O.S. 51)',
  aud_sol: 'Acesso a solicitacao de contagens',
  aud_sct: 'Contagens do SAC: recebe o alerta com som e faz a contagem fisica (quem pegar primeiro fica com a contagem)',
  aud_sca: 'Contagens do SAC: acompanhamento (quantidade contada por auditor, historico e comparativos)',
  rec_cha: 'Recebimento: chamada (presenca) do setor',
  rec_gest: 'Recebimento: gestao da equipe e relatorios da chamada',
  aud_mis: 'Missoes Logisticas: montar equipes, valores, historico, PDF e Excel',
  aud_box: 'Auditoria de BOX: auditoria dirigida dos conferentes com ocorrencia (Kombi, 3/4 e Truck)',
  aud_chp: 'Acesso ao setor Chep (notas e ajustes de inventario de paletes)',
  aud_vld: 'Acesso a auditoria de validade (AE/AP) no app e ao fechamento de validade',
  aud_fch: 'Acesso ao fechamento completo (todas as auditorias, somente leitura)',
  aud_reg: 'Acesso aos Registros (todos os lançamentos e NCs, com impressão)',
  aud_ces: 'Acesso ao painel da cesta basica',
  aud_fat: 'Acesso ao painel de faturamento',
  aud_lib: 'Acesso a liberacao de mercadorias',
  aud_dev: 'Acesso ao painel de devolucoes',
  aud_adg: 'Acesso a aba de ocorrencias ADEGA',
  aud_com: 'Acesso a comissao do controle de estoque (equipes, metas, valores)',
  aud_cha: 'Acesso a chamada (presenca) do controle de estoque',
  ce_est: 'Acesso ao Controle de Estoque (rotinas e liberacao de mercadorias)',
  ce_tra: 'Acesso ao setor de transferencias (curva de apanha, mapas de calor e listas de transferencia)',
  ce_rtz: 'Acesso a Roteirizacao (pedidos, notas, picos de horario e tempo de geracao do WMS)',
  ce_shl: 'Acesso a Entrada Shelf Life (rotina 8361: validade dos produtos recebidos)',
  vc_sol: 'Central de Vales: solicitar vales para os colaboradores (encarregados e lideres)',
  vc_apr: 'Central de Vales: aprovar ou recusar vales com assinatura digital (Amauri, Matheus Cardoso, Alexandre Alencar, Wagner Fernandes e Diego Alves Costa)',
  ce_pcg: 'Acesso a Previa de Cargas (cargas do dia, metas por rota e faturamento)',
  ce_gest: 'Acesso a Gestao Controle de Estoque (chamada, comissao, fechamento, registros, metas, feedback e NC dos auditores)',
  ce_bas: 'Acesso a Bases e planilha',
  aud_adm: 'Acesso a tela de administracao'
};
/* gestores do Controle de Estoque: acesso completo automático (precisam ter uma linha com senha no Permissionamento) */
const GESTORES_CE = ['10002001', '10002939'];
const PERMS_GESTOR = ['rec_cha', 'rec_gest', 'aud_mis', 'aud_sca', 'aud_box', 'aud_adm', 'ce_est', 'ce_tra', 'ce_rtz', 'ce_pcg', 'ce_shl', 'ce_gest', 'ce_bas', 'aud_fch', 'aud_reg', 'aud_com', 'aud_cha', 'vc_sol'];

/** Lê a aba Permissionamento (cria a coluna Status se não existir). */
function tabelaPermissoes() {
  const sh = abrirPlanilha().getSheetByName(ABA_PERMISSOES);
  if (!sh) throw new Error('Aba Permissionamento não encontrada.');
  let ultCol = Math.max(sh.getLastColumn(), 1);
  const cab = sh.getRange(1, 1, 1, ultCol).getDisplayValues()[0].map(normalizar);
  const achar = function (p) { return cab.findIndex(function (h) { return h.indexOf(p) === 0; }); };
  const T = { sh: sh, iMat: achar('MATRIC'), iPer: achar('PERMISS'), iObs: achar('OBSERV'), iSen: achar('SENHA'), iSta: achar('STATUS') };
  if (T.iMat < 0 || T.iPer < 0 || T.iSen < 0) throw new Error('A aba Permissionamento precisa das colunas Matrícula, Permissão e Senha.');
  if (T.iSta < 0) {
    T.iSta = ultCol; sh.getRange(1, ultCol + 1).setValue('Status').setFontWeight('bold'); ultCol++;
    if (sh.getLastRow() > 1) sh.getRange(2, ultCol, sh.getLastRow() - 1, 1).setValue('Ativo');
  }
  T.ultCol = ultCol;
  T.linhas = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ultCol).getDisplayValues() : [];
  return T;
}

const bloqueado = function (s) { return normalizar(s) === 'BLOQUEADO'; };

/** { matricula: { senhas[], permissoes[] } } só com linhas ativas. */
function lerPermissoes() {
  const T = tabelaPermissoes(), mapa = {};
  T.linhas.forEach(function (l) {
    const mat = String(l[T.iMat]).trim(), per = String(l[T.iPer]).trim().toLowerCase(), sen = String(l[T.iSen]).trim();
    if (!mat || !per || bloqueado(l[T.iSta])) return;
    const m = mapa[mat] = mapa[mat] || { senhas: [], permissoes: [] };
    if (sen && m.senhas.indexOf(sen) < 0) m.senhas.push(sen);
    if (m.permissoes.indexOf(per) < 0) m.permissoes.push(per);
  });
  GESTORES_CE.forEach(function (g) { if (mapa[g]) PERMS_GESTOR.forEach(function (x) { if (mapa[g].permissoes.indexOf(x) < 0) mapa[g].permissoes.push(x); }); });
  /* Joel Marques (supervisor de roteirização): acesso à Roteirização */
  if (mapa['10000514'] && mapa['10000514'].permissoes.indexOf('ce_rtz') < 0) mapa['10000514'].permissoes.push('ce_rtz');
  ['10000514', '10002959'].forEach(function (m) { if (mapa[m] && mapa[m].permissoes.indexOf('ce_bas') < 0) mapa[m].permissoes.push('ce_bas'); }); // Joel e Diego importam as bases
  /* Central de Vales: aprovadores recebem a aprovação (e a solicitação) automaticamente */
  EMISSORES_VALE.forEach(function (m) { if (mapa[m] && mapa[m].permissoes.indexOf('aud_vale') < 0) mapa[m].permissoes.push('aud_vale'); });
  APROVADORES_VALE.forEach(function (m) { if (mapa[m]) ['vc_apr', 'vc_sol'].forEach(function (x) { if (mapa[m].permissoes.indexOf(x) < 0) mapa[m].permissoes.push(x); }); });
  APROVADORES_MIS.forEach(function (m) { if (mapa[m] && mapa[m].permissoes.indexOf('aud_mis') < 0) mapa[m].permissoes.push('aud_mis'); });
  CONTADORES_SAC.forEach(function (m) { if (mapa[m] && mapa[m].permissoes.indexOf('aud_sct') < 0) mapa[m].permissoes.push('aud_sct'); });
  /* Leonardo Domiense Cabral (faturamento): lança as notas emitidas em Rotinas diárias */
  if (mapa['10000985'] && mapa['10000985'].permissoes.indexOf('aud_rot') < 0) mapa['10000985'].permissoes.push('aud_rot');
  return mapa;
}

function login(matricula, senha) {
  const mat = String(matricula || '').trim(), sen = String(senha || '').trim();
  if (!mat || !sen) return { ok: false, erro: 'Informe matrícula e senha.' };
  const u = lerPermissoes()[mat];
  if (!u) {
    const T = tabelaPermissoes();
    const existe = T.linhas.some(function (l) { return String(l[T.iMat]).trim() === mat; });
    return { ok: false, erro: existe ? 'Acesso bloqueado. Fale com o administrador.' : 'Matrícula ou senha inválidas.' };
  }
  if (u.senhas.indexOf(sen) < 0) return { ok: false, erro: 'Matrícula ou senha inválidas.' };
  return { ok: true, matricula: mat, nome: nomeDaMatricula(mat), permissoes: u.permissoes, token: gerarToken(mat) };
}

function segredo() {
  const pr = PropertiesService.getScriptProperties();
  let s = pr.getProperty('SEGREDO');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); pr.setProperty('SEGREDO', s); }
  return s;
}

function assinar(texto) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(texto, segredo())).replace(/=+$/, '');
}

function gerarToken(mat) {
  const base = mat + '.' + Date.now();
  return base + '.' + assinar(base);
}

/** Confere o token e devolve as permissões ATUAIS (tirar a matrícula da aba = perde o acesso). */
function validarToken(token) {
  const t = String(token || '').split('.');
  if (t.length !== 3) return { ok: false, erro: 'Faça login no aplicativo.' };
  const base = t[0] + '.' + t[1];
  if (assinar(base) !== t[2]) return { ok: false, erro: 'Login inválido. Entre novamente.' };
  if (Date.now() - Number(t[1]) > VALIDADE_LOGIN_DIAS * 864e5) return { ok: false, erro: 'Login expirado. Entre novamente.' };
  /* sessão em cache por 10 min: evita ler as abas de permissão e do quadro a cada chamada (troca no Admin invalida na hora) */
  const cache = CacheService.getScriptCache(), pv = cache.get('perm_ver') || '0', ck = 'ses_' + t[2].slice(0, 60) + '_' + pv;
  try { const c = cache.get(ck); if (c) { const o = JSON.parse(c); if (o && o.matricula === t[0]) return o; } } catch (e) { }
  const u = lerPermissoes()[t[0]];
  if (!u || !u.permissoes.length) return { ok: false, erro: 'Matrícula sem permissão na aba Permissionamento.' };
  const s = { ok: true, matricula: t[0], nome: nomeDaMatricula(t[0]), permissoes: u.permissoes };
  try { cache.put(ck, JSON.stringify(s), 600); } catch (e) { }
  return s;
}
function permInvalidar() { try { CacheService.getScriptCache().put('perm_ver', String(Date.now()), 21600); } catch (e) { } }

/* matrículas fora do quadro (fixas) */
const QUADRO_FIXO = { '10002001': 'MATEUS CARDOSO PEREIRA' };
function nomeDaMatricula(mat) {
  if (QUADRO_FIXO[String(mat)]) return QUADRO_FIXO[String(mat)];
  try {
    const sh = abrirPlanilha().getSheetByName(ABA_QUADRO);
    if (!sh || sh.getLastRow() < 2) return '';
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues();
    for (let i = 0; i < v.length; i++) if (String(v[i][0]).trim() === mat) return String(v[i][1]).trim();
  } catch (e) {}
  try {
    const c = lerTabelaSimples(abrirPlanilha(), ABA_COLAB, 3);
    for (let i = 0; i < c.length; i++) if (String(c[i][0]).trim() === String(mat)) return String(c[i][1]).trim();
  } catch (e) {}
  return '';
}

/* ===================== Administração (aud_adm) ===================== */

function adminListar() {
  const T = tabelaPermissoes(), us = {};
  T.linhas.forEach(function (l) {
    const mat = String(l[T.iMat]).trim(), per = String(l[T.iPer]).trim().toLowerCase();
    if (!mat || !per) return;
    const u = us[mat] = us[mat] || { matricula: mat, senha: '', nome: '', perms: {} };
    if (!u.senha) u.senha = String(l[T.iSen]).trim();
    u.perms[per] = bloqueado(l[T.iSta]) ? 'Bloqueado' : 'Ativo';
  });
  const lista = Object.keys(us).map(function (m) { us[m].nome = nomeDaMatricula(m); return us[m]; })
    .sort(function (a, b) { return (a.nome || a.matricula).localeCompare(b.nome || b.matricula); });
  return { ok: true, usuarios: lista, permissoes: Object.keys(PERMISSOES_CONHECIDAS) };
}

/** Exclui um lançamento (linha) pelo ID_Auditoria. */
function adminExcluir(aba, id) {
  const cfg = ABAS[aba || 'ruas'];
  if (!cfg) throw new Error('Tipo de auditoria desconhecido.');
  const sh = abrirPlanilha().getSheetByName(cfg.nome);
  if (!sh || sh.getLastRow() < 2) return { ok: true, excluidos: 0 };
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), col = cab.indexOf('ID_Auditoria') + 1;
  const ids = sh.getRange(2, col, sh.getLastRow() - 1, 1).getDisplayValues();
  let n = 0;
  for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]).trim() === String(id)) { sh.deleteRow(i + 2); n++; }
  return { ok: true, excluidos: n };
}

function adminSalvar(d, sessao) {
  const orig = String(d.original || '').trim(), mat = String(d.matricula || '').replace(/\D/g, ''), sen = String(d.senha || '').trim();
  const perms = d.perms || {};
  if (!mat) throw new Error('Informe a matrícula.');
  if (sen.length < 4) throw new Error('A senha precisa ter ao menos 4 caracteres.');
  if (orig === sessao.matricula && perms.aud_adm !== true) throw new Error('Você não pode tirar o seu próprio acesso de administração.');
  const T = tabelaPermissoes(), sh = T.sh;
  if (mat !== orig && T.linhas.some(function (l) { return String(l[T.iMat]).trim() === mat; })) throw new Error('Já existe um acesso com a matrícula ' + mat + '.');
  const existentes = {};
  if (orig) T.linhas.forEach(function (l, i) { if (String(l[T.iMat]).trim() === orig) existentes[String(l[T.iPer]).trim().toLowerCase()] = i + 2; });
  if (orig && !Object.keys(existentes).length) throw new Error('Matrícula ' + orig + ' não encontrada na planilha.');
  if (!orig && !Object.keys(perms).some(function (p) { return perms[p] === true; })) throw new Error('Libere ao menos um acesso.');

  Object.keys(existentes).forEach(function (per) {
    const lin = existentes[per];
    sh.getRange(lin, T.iMat + 1).setNumberFormat('@').setValue(mat);
    sh.getRange(lin, T.iSen + 1).setNumberFormat('@').setValue(sen);
    if (per in perms) sh.getRange(lin, T.iSta + 1).setValue(perms[per] === true ? 'Ativo' : 'Bloqueado');
  });
  Object.keys(perms).forEach(function (per) {
    if (perms[per] !== true || existentes[per]) return;
    const linha = new Array(T.ultCol).fill('');
    linha[T.iMat] = mat; linha[T.iPer] = per; linha[T.iSen] = sen; linha[T.iSta] = 'Ativo';
    if (T.iObs >= 0) linha[T.iObs] = PERMISSOES_CONHECIDAS[per] || '';
    const n = sh.getLastRow() + 1;
    sh.getRange(n, 1, 1, T.ultCol).setNumberFormat('@').setValues([linha]);
  });
  return { ok: true };
}

/** Rode se precisar derrubar todos os logins (todos terão de entrar de novo). */
function revogarTodosOsLogins() {
  PropertiesService.getScriptProperties().deleteProperty('SEGREDO');
}

/* ===================== Gravação ===================== */

function abrirPlanilha() {
  try { const a = SpreadsheetApp.getActiveSpreadsheet(); if (a) return a; } catch (err) {}
  return SpreadsheetApp.openById(SHEET_ID);
}

/* Toda NC dos auditores sai no nome do gestor MATEUS CARDOSO PEREIRA (10002001) */
const NC_GESTOR = { mat: '10002001', nome: 'MATEUS CARDOSO PEREIRA' };
function ncaudGestorPlanilha(ss) {
  const sh = ss.getSheetByName(ABAS.ncaud.nome); if (!sh || sh.getLastRow() < 2) return;
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), n = sh.getLastRow() - 1;
  const im = cab.indexOf('Matricula_Auditor'), inn = cab.indexOf('Nome_Auditor');
  if (im >= 0) { const r = sh.getRange(2, im + 1, n, 1); r.setNumberFormat('@'); r.setValues(Array.from({ length: n }, function () { return [NC_GESTOR.mat]; })); }
  if (inn >= 0) sh.getRange(2, inn + 1, n, 1).setValues(Array.from({ length: n }, function () { return [NC_GESTOR.nome]; }));
}
function ncaudGestorLeitura(b) {
  if (!b || !b.colunas) return b; const im = b.colunas.indexOf('Matricula_Auditor'), inn = b.colunas.indexOf('Nome_Auditor');
  (b.registros || []).forEach(function (r) { if (im >= 0) r[im] = NC_GESTOR.mat; if (inn >= 0) r[inn] = NC_GESTOR.nome; }); return b;
}
function gravar(ss, cfg, registros) {
  if (cfg === ABAS.ncaud) (registros || []).forEach(function (r) { if (r && typeof r === 'object' && !Array.isArray(r)) { r.Matricula_Auditor = NC_GESTOR.mat; r.Nome_Auditor = NC_GESTOR.nome; } });
  const sh = ss.getSheetByName(cfg.nome) || ss.insertSheet(cfg.nome);
  if (sh.getLastRow() === 0) sh.appendRow(cfg.colunas);
  const cab = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
  cfg.colunas.forEach(function (c) {
    if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); }
  });
  /* listas suspensas e correções da aba inteira: no máximo 1x a cada 6 h por aba (deixa o envio rápido) */
  let fazer = true;
  try { const ch = CacheService.getScriptCache(), kk = 'valid_' + cfg.nome; if (ch.get(kk)) fazer = false; else ch.put(kk, '1', 21600); } catch (e) { }
  if (fazer) {
    if (cfg === ABAS.cargas) validarMotivosCarga(sh);
    if (cfg === ABAS.pp) validarListasPP(sh, cab);
    if (cfg === ABAS.sac) validarListas(sh, cab, [['Motivo', MOTIVOS_SAC], ['Status_NC', STATUS_SAC]]);
    if (cfg === ABAS.procura) { validarListas(sh, cab, [['Motivo', MOTIVOS_PROCURA], ['Motivo_Procura', ['Avaria', 'Qt inferior', 'Validade', 'E-commerce', 'Encontrado', 'Não encontrado']]]); preencherMotivoProcura(sh, cab); }
    if (cfg === ABAS.adega) validarListas(sh, cab, [['Tipo', TIPOS_ADEGA]]);
  }
  const colId = cab.indexOf('ID_Auditoria');
  const idsArr = sh.getLastRow() > 1 ? sh.getRange(2, colId + 1, sh.getLastRow() - 1, 1).getValues().map(function (l) { return String(l[0]); }) : [];
  const existentes = new Set(idsArr);

  const linhas = [];
  registros.forEach(function (r) {
    if (!r || !r.ID_Auditoria) return;
    if (existentes.has(String(r.ID_Auditoria))) {
      /* saldo de picking: a conferência (sistema × auditado) completa a MESMA linha do código já lançado */
      if (cfg === ABAS.saldo && r._upd) {
        const row = idsArr.lastIndexOf(String(r.ID_Auditoria)) + 2, c0 = cab.indexOf('Modo'), c1 = cab.indexOf('Valor_Diferenca');
        if (row > 1 && c0 >= 0 && c1 >= c0) sh.getRange(row, c0 + 1, 1, c1 - c0 + 1).setValues([cab.slice(c0, c1 + 1).map(function (h) { const v = r[h]; return v === undefined || v === null ? '' : v; })]);
      }
      return;
    }
    try {
      if (cfg === ABAS.retorno) {
        const fr = salvarFoto(r.foto_retorno, r.ID_Auditoria + '_retorno');
        const fe = salvarFoto(r.foto_etiqueta, r.ID_Auditoria + '_etiqueta');
        r.Foto_Retorno = fr; r.Foto_Etiqueta = fe;
        r.Links_Fotos = [fr, fe].filter(String).join(' ');
      } else if (cfg === ABAS.cargas) {
        r.Links_Fotos = true
          ? (r.fotos || []).map(function (d, i) { return salvarFoto(d, r.ID_Auditoria + '_' + (i + 1)); }).filter(String).join(' ')
          : '';
      } else {
        r.Links_Fotos = (r.fotos || []).map(function (d, i) { return salvarFoto(d, r.ID_Auditoria + '_' + (i + 1)); }).filter(String).join(' ');
      }
    } catch (err) { r.Links_Fotos = 'Fotos não salvas: ' + err; }
    if (cfg === ABAS.procura && !String(r.Motivo_Procura || '').trim()) { const mo = String(r.Motivo || '').trim(); if (mo === 'Produto não encontrado') r.Motivo_Procura = 'Não encontrado'; else if (mo === 'Produto encontrado') r.Motivo_Procura = 'Encontrado'; }
    r.Recebido_Em = new Date();
    linhas.push(cab.map(function (h) { const v = r[h]; return v === undefined || v === null ? '' : v; }));
    existentes.add(String(r.ID_Auditoria));
  });

  if (linhas.length) {
    const ini = sh.getLastRow() + 1;
    cfg.texto.forEach(function (c) {
      const i = cab.indexOf(c);
      if (i >= 0) sh.getRange(ini, i + 1, linhas.length, 1).setNumberFormat('@');
    });
    sh.getRange(ini, 1, linhas.length, cab.length).setValues(linhas);
  }
  return linhas.length;
}

function salvarFoto(dataUrl, nome) {
  const m = String(dataUrl || '').match(/^data:(image\/[\w+.-]+);base64,(.+)$/);
  if (!m) return '';
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], nome + '.jpg');
  return obterPasta().createFile(blob).getUrl();
}

/** Devolve as fotos do Drive como data URL (para imprimir as NCs com foto). */
function lerFotos(ids) {
  const out = {};
  (ids || []).slice(0, 20).forEach(function (id) {
    try {
      const b = DriveApp.getFileById(String(id)).getBlob();
      out[id] = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes());
    } catch (e) { }
  });
  return { ok: true, fotos: out };
}

/** Mantém a lista de motivos da aba de cargas atualizada. */
function validarMotivosCarga(sh) {
  try {
    const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), iMot = cab.indexOf('Motivo');
    if (iMot < 0) return;
    const r = sh.getRange(2, iMot + 1, sh.getMaxRows() - 1, 1), atual = r.getDataValidation();
    const lista = atual && atual.getCriteriaValues && atual.getCriteriaValues()[0];
    if (lista && Array.isArray(lista) && lista.indexOf('Produto próximo ao vencimento') >= 0) return;
    r.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(MOTIVOS_CARGA, true).setAllowInvalid(false)
      .setHelpText('Escolha: Falta, Avaria, Abastecimento, Sobras, Produto trocado ou Produto próximo ao vencimento').build());
  } catch (e) { }
}

/** Prevenção de perdas: listas suspensas de Motivo e Status_Vale. */
function validarListasPP(sh, cab) {
  try {
    [['Motivo', MOTIVOS_PP], ['Status_Vale', STATUS_VALE]].forEach(function (x) {
      const i = cab.indexOf(x[0]); if (i < 0) return;
      const r = sh.getRange(2, i + 1, Math.max(sh.getMaxRows() - 1, 1), 1);
      if (r.getDataValidation()) return;
      r.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(x[1], true).setAllowInvalid(false).build());
    });
  } catch (e) { }
}

/* ===================== Comissão e chamada ===================== */
const ABA_COMISSAO = 'Comissao_Config';
const ABA_CHAMADA = 'Chamada';
const ABA_CHAMADA_REC = 'Chamada_Recebimento';
const CAMPOS_CHAMADA = ['Chave', 'Data', 'Matricula', 'Nome', 'Equipe', 'Turno', 'Status', 'Observacao', 'Registrado_Por', 'Registrado_Em'];
const ABA_LANC = 'Comissao_Lancamentos';
const CAMPOS_LANC = ['ID', 'Data', 'Matricula', 'Nome', 'Subsetor', 'Atividade_Id', 'Atividade', 'Quantidade', 'Valor_Unitario', 'Total', 'Observacao', 'Registrado_Por', 'Registrado_Em'];
const STATUS_CHAMADA = ['Presente', 'Falta', 'Falta justificada', 'Atestado', 'Folga', 'Férias', 'Atraso'];

function abaComissao() {
  const ss = abrirPlanilha();
  let sh = ss.getSheetByName(ABA_COMISSAO);
  if (!sh) { sh = ss.insertSheet(ABA_COMISSAO); sh.appendRow(['Chave', 'Valor', 'Atualizado_Em', 'Atualizado_Por']); sh.setFrozenRows(1); }
  return sh;
}
/** Lê chaves da configuração (JSON). Sem chaves: devolve todas. */
function comLer(chaves) {
  const sh = abaComissao(), out = {};
  if (sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (l) {
    const k = String(l[0]); if (!k || (chaves.length && chaves.indexOf(k) < 0)) return;
    try { out[k] = JSON.parse(String(l[1] || 'null')); } catch (e) { out[k] = null; }
  });
  return { ok: true, valores: out };
}
function comSalvar(chave, valor, sessao) {
  if (!chave || !/^[\w\-]{1,60}$/.test(String(chave))) throw new Error('Chave inválida.');
  const sh = abaComissao(), json = JSON.stringify(valor == null ? null : valor);
  if (json.length > 45000) throw new Error('Configuração grande demais para uma célula.');
  const quando = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'), por = (sessao.nome || '') + ' (' + sessao.matricula + ')';
  const n = sh.getLastRow(), ks = n >= 2 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (l) { return String(l[0]); }) : [];
  const i = ks.indexOf(String(chave));
  const linha = [[String(chave), json, quando, por]];
  if (i >= 0) sh.getRange(i + 2, 1, 1, 4).setValues(linha); else sh.getRange(n + 1, 1, 1, 4).setValues(linha);
  return { ok: true, chave: chave, em: quando };
}
/** Ajuste de comissão (desconto / valor final manual) de UM colaborador num mês: mescla na chave 'ajustes'
 *  sem sobrescrever o que outro gestor salvou ao mesmo tempo. Devolve todos os ajustes atualizados. */
function comAjSalvar(mes, mat, item, sessao) {
  if (GESTORES_APP.indexOf(String(sessao.matricula)) < 0 && sessao.permissoes.indexOf('aud_adm') < 0) throw new Error('Somente os gestores podem ajustar a comissão.');
  mes = String(mes || ''); mat = String(mat || '').trim();
  if (!/^\d{4}-\d{2}$/.test(mes) || !mat || mat.length > 20) throw new Error('Ajuste inválido.');
  const aj = comLer(['ajustes']).valores.ajustes || {}, M = aj[mes] = aj[mes] || {};
  const quando = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'), por = (sessao.nome || nomeDaMatricula(sessao.matricula) || '') + ' (' + sessao.matricula + ')';
  const num = function (v) { if (v == null || v === '') return null; const n = Number(v); return isFinite(n) ? Math.round(n * 100) / 100 : null; };
  const x = item ? { desconto: num(item.desconto) || 0, final: num(item.final), obs: String(item.obs || '').slice(0, 300), por: por, em: quando } : null;
  if (!x || (!x.desconto && x.final == null && !x.obs)) delete M[mat]; else M[mat] = x;
  if (!Object.keys(M).length) delete aj[mes];
  comSalvar('ajustes', aj, sessao);
  return { ok: true, ajustes: aj, em: quando };
}
function abaLanc() {
  const ss = abrirPlanilha();
  let sh = ss.getSheetByName(ABA_LANC);
  if (!sh) { sh = ss.insertSheet(ABA_LANC); sh.appendRow(CAMPOS_LANC); sh.setFrozenRows(1); sh.getRange('A:C').setNumberFormat('@'); }
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  CAMPOS_LANC.forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
  return { sh: sh, cab: cab };
}
/** Lançamentos de comissão: grava (ou regrava pelo ID). */
function lancSalvar(registros, sessao) {
  const A = abaLanc(), sh = A.sh, cab = A.cab, iId = cab.indexOf('ID'), n = sh.getLastRow();
  const ids = n >= 2 ? sh.getRange(2, iId + 1, n - 1, 1).getValues().map(function (l) { return String(l[0]); }) : [];
  const quando = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'), por = (sessao.nome || '') + ' (' + sessao.matricula + ')';
  let novos = 0, atual = 0, prox = n + 1;
  registros.forEach(function (r) {
    if (!r.ID || !r.Matricula) return;
    const obj = Object.assign({}, r, { Registrado_Por: por, Registrado_Em: quando });
    const linha = [cab.map(function (c) { return obj[c] == null ? '' : obj[c]; })];
    const i = ids.indexOf(String(r.ID));
    if (i >= 0) { sh.getRange(i + 2, 1, 1, cab.length).setValues(linha); atual++; }
    else { sh.getRange(prox, 1, 1, cab.length).setValues(linha); ids.push(String(r.ID)); prox++; novos++; }
  });
  return { ok: true, novos: novos, atualizados: atual, por: por, em: quando };
}
function lancExcluir(lista) {
  const A = abaLanc(), sh = A.sh, iId = A.cab.indexOf('ID'), n = sh.getLastRow();
  if (n < 2) return { ok: true, excluidos: 0 };
  const alvo = lista.map(String), ids = sh.getRange(2, iId + 1, n - 1, 1).getValues().map(function (l) { return String(l[0]); });
  let k = 0;
  for (let i = ids.length - 1; i >= 0; i--) if (alvo.indexOf(ids[i]) >= 0) { sh.deleteRow(i + 2); k++; }
  return { ok: true, excluidos: k };
}

/** Grava a chamada de um dia (uma linha por colaborador; regrava se já existir). */
function chaSalvar(data, registros, sessao, aba) {
  aba = aba || ABA_CHAMADA;
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(String(data))) throw new Error('Data inválida.');
  const ss = abrirPlanilha();
  let sh = ss.getSheetByName(aba);
  if (!sh) { sh = ss.insertSheet(aba); sh.appendRow(CAMPOS_CHAMADA); sh.setFrozenRows(1); sh.getRange('A:C').setNumberFormat('@');
    try { sh.getRange(2, CAMPOS_CHAMADA.indexOf('Status') + 1, sh.getMaxRows() - 1, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS_CHAMADA, true).setAllowInvalid(false).build()); } catch (e) { } }
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  CAMPOS_CHAMADA.forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
  try { sh.getRange(1, cab.indexOf('Data') + 1, sh.getMaxRows(), 1).setNumberFormat('@'); } catch (e) { }
  const n = sh.getLastRow(), iK = cab.indexOf('Chave');
  const ks = n >= 2 ? sh.getRange(2, iK + 1, n - 1, 1).getValues().map(function (l) { return String(l[0]); }) : [];
  const quando = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'), por = (sessao.nome || '') + ' (' + sessao.matricula + ')';
  let novos = 0, atual = 0, prox = n + 1;
  registros.forEach(function (r) {
    if (STATUS_CHAMADA.indexOf(r.Status) < 0 || !r.Matricula) return;
    const k = data + '|' + r.Matricula;
    const obj = { Chave: k, Data: data, Matricula: String(r.Matricula), Nome: r.Nome || '', Equipe: r.Equipe || '', Turno: r.Turno || '', Status: r.Status, Observacao: r.Observacao || '', Registrado_Por: por, Registrado_Em: quando };
    const linha = [cab.map(function (c) { return obj[c] == null ? '' : obj[c]; })];
    const i = ks.indexOf(k);
    if (i >= 0) { sh.getRange(i + 2, 1, 1, cab.length).setValues(linha); atual++; }
    else { sh.getRange(prox, 1, 1, cab.length).setValues(linha); ks.push(k); prox++; novos++; }
  });
  return { ok: true, novos: novos, atualizados: atual };
}

/** Procura: linhas sem Motivo_Procura recebem "Encontrado" ou "Não encontrado" conforme a coluna Motivo. */
function preencherMotivoProcura(sh, cab) {
  try {
    const iM = cab.indexOf('Motivo'), iP = cab.indexOf('Motivo_Procura'), n = sh.getLastRow();
    if (iM < 0 || iP < 0 || n < 2) return 0;
    const m = sh.getRange(2, iM + 1, n - 1, 1).getValues(), pr = sh.getRange(2, iP + 1, n - 1, 1).getValues();
    let k = 0;
    const out = pr.map(function (l, i) {
      if (String(l[0] || '').trim()) return [l[0]];
      const mo = String(m[i][0] || '').trim();
      if (mo === 'Produto não encontrado') { k++; return ['Não encontrado']; }
      if (mo === 'Produto encontrado') { k++; return ['Encontrado']; }
      return [l[0]];
    });
    if (k) sh.getRange(2, iP + 1, n - 1, 1).setValues(out);
    return k;
  } catch (e) { return 0; }
}
/** Rode uma vez no editor (menu Executar) para preencher as linhas antigas da aba de procura. */
function corrigirMotivoProcura() {
  const sh = abrirPlanilha().getSheetByName(ABAS.procura.nome);
  if (!sh) return 'Aba ' + ABAS.procura.nome + ' não encontrada.';
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  if (cab.indexOf('Motivo_Procura') < 0) { sh.getRange(1, cab.length + 1).setValue('Motivo_Procura'); cab.push('Motivo_Procura'); }
  return preencherMotivoProcura(sh, cab) + ' linha(s) preenchida(s).';
}

/** Listas suspensas genéricas (coluna, opções). */
function validarListas(sh, cab, listas) {
  try {
    listas.forEach(function (x) {
      const i = cab.indexOf(x[0]); if (i < 0) return;
      const r = sh.getRange(2, i + 1, Math.max(sh.getMaxRows() - 1, 1), 1);
      const v = r.getDataValidation(), cv = v && v.getCriteriaValues && v.getCriteriaValues()[0];
      if (v && Array.isArray(cv) && x[1].every(function (o) { return cv.indexOf(o) >= 0; })) return;
      r.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(x[1], true).setAllowInvalid(false).build());
    });
  } catch (e) { }
}

/** SAC: muda a situação da ocorrência e acrescenta uma linha no Histórico. */
function statusSac(id, status, nota, sessao) {
  if (STATUS_SAC.indexOf(status) < 0) throw new Error('Situação inválida.');
  const sh = abrirPlanilha().getSheetByName(ABAS.sac.nome);
  if (!sh || sh.getLastRow() < 2) throw new Error('Aba ' + ABAS.sac.nome + ' sem registros.');
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  ['Status_NC', 'Historico'].forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
  const iId = cab.indexOf('ID_Auditoria');
  const ids = sh.getRange(2, iId + 1, sh.getLastRow() - 1, 1).getValues().map(function (l) { return String(l[0]); });
  const k = ids.indexOf(String(id));
  if (k < 0) throw new Error('Ocorrência não encontrada: ' + id);
  const lin = k + 2, quando = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
  const cH = sh.getRange(lin, cab.indexOf('Historico') + 1), ant = String(cH.getValue() || '');
  const linha = quando + ' – ' + status + ' por ' + (sessao.nome || '') + ' (' + sessao.matricula + ')' + (nota ? ': ' + String(nota).slice(0, 300) : '');
  const hist = ant ? ant + '\n' + linha : linha;
  sh.getRange(lin, cab.indexOf('Status_NC') + 1).setValue(status);
  cH.setValue(hist);
  return { ok: true, id: String(id), status: status, historico: hist };
}

/** Confirma (ou não) a emissão do vale de uma ocorrência de Prevenção de Perdas. */
/** Assumir (ou liberar) um vale para emissão: trava para que só uma pessoa trate o mesmo vale. origem 'pp' (Prevenção) ou 'cvl' (Central). */
function valeAssumir(dados, sessao) {
  const mat = String(sessao.matricula), nome = String(sessao.nome || mat), adm = sessao.permissoes.indexOf('aud_adm') >= 0, lib = !!dados.liberar;
  const pode = adm || sessao.permissoes.indexOf('aud_vale') >= 0 || EMISSORES_VALE.indexOf(mat) >= 0;
  if (!pode) return { ok: false, erro: 'Só quem emite vales (aud_vale) pode assumir um vale.' };
  const quando = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'), id = String(dados.id || '');
  let atual, grava;
  if (dados.origem === 'cvl') {
    const T = cvlLer(), i = T.linhas.findIndex(function (l) { return String(l[0]) === id; });
    if (i < 0) return { ok: false, erro: 'Vale não encontrado.' };
    const o = T.obj(T.linhas[i]); if (o.Status !== 'Aprovado') return { ok: false, erro: 'Só vales aprovados podem ser assumidos.' };
    atual = { m: String(o.Vale_Assumido_Mat || ''), n: String(o.Vale_Assumido_Por || ''), e: String(o.Vale_Assumido_Em || '') };
    grava = function (m, n, e) { o.Vale_Assumido_Mat = m; o.Vale_Assumido_Por = n; o.Vale_Assumido_Em = e; o.Atualizado_Em = quando; T.sh.getRange(i + 2, 1, 1, T.cab.length).setNumberFormat('@').setValues([T.cab.map(function (c) { return o[c] != null ? o[c] : ''; })]); cvlHist(m ? 'Vale assumido para emissão' : 'Vale liberado', sessao, o, ''); };
  } else {
    const sh = abrirPlanilha().getSheetByName(ABAS.pp.nome);
    if (!sh || sh.getLastRow() < 2) return { ok: false, erro: 'Aba ' + ABAS.pp.nome + ' sem registros.' };
    const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    ['Vale_Assumido_Mat', 'Vale_Assumido_Por', 'Vale_Assumido_Em'].forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
    const ids = sh.getRange(2, cab.indexOf('ID_Auditoria') + 1, sh.getLastRow() - 1, 1).getValues().map(function (l) { return String(l[0]); }), k = ids.indexOf(id);
    if (k < 0) return { ok: false, erro: 'Ocorrência não encontrada na planilha.' };
    const lin = k + 2, c = function (n) { return sh.getRange(lin, cab.indexOf(n) + 1); };
    atual = { m: String(c('Vale_Assumido_Mat').getValue() || ''), n: String(c('Vale_Assumido_Por').getValue() || ''), e: String(c('Vale_Assumido_Em').getDisplayValue() || '') };
    grava = function (m, n, e) { c('Vale_Assumido_Mat').setNumberFormat('@').setValue(m); c('Vale_Assumido_Por').setValue(n); c('Vale_Assumido_Em').setNumberFormat('@').setValue(e); };
  }
  if (lib) {
    if (!atual.m) return { ok: true, assumido: null };
    if (atual.m !== mat && !adm) return { ok: false, erro: 'Só ' + (atual.n || atual.m) + ' (quem assumiu) pode liberar este vale.', assumido: { mat: atual.m, por: atual.n, em: atual.e } };
    grava('', '', ''); return { ok: true, assumido: null };
  }
  if (atual.m && atual.m !== mat) return { ok: false, erro: 'Este vale já foi assumido por ' + (atual.n || atual.m) + ' em ' + atual.e + '.', assumido: { mat: atual.m, por: atual.n, em: atual.e } };
  if (atual.m === mat) return { ok: true, assumido: { mat: atual.m, por: atual.n, em: atual.e } };
  grava(mat, nome, quando); return { ok: true, assumido: { mat: mat, por: nome, em: quando } };
}
function confirmarVale(id, status, sessao) {
  if (STATUS_VALE.indexOf(status) < 0) throw new Error('Situação do vale inválida.');
  const sh = abrirPlanilha().getSheetByName(ABAS.pp.nome);
  if (!sh || sh.getLastRow() < 2) throw new Error('Aba ' + ABAS.pp.nome + ' sem registros.');
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  ['Status_Vale', 'Vale_Confirmado_Por', 'Vale_Confirmado_Em', 'Vale_Assumido_Mat', 'Vale_Assumido_Por', 'Vale_Assumido_Em'].forEach(function (c) {
    if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); }
  });
  const iId = cab.indexOf('ID_Auditoria');
  const ids = sh.getRange(2, iId + 1, sh.getLastRow() - 1, 1).getValues().map(function (l) { return String(l[0]); });
  const k = ids.indexOf(String(id));
  if (k < 0) throw new Error('Ocorrência não encontrada na planilha: ' + id);
  const lin = k + 2, quando = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
  const am = String(sh.getRange(lin, cab.indexOf('Vale_Assumido_Mat') + 1).getValue() || ''), an = String(sh.getRange(lin, cab.indexOf('Vale_Assumido_Por') + 1).getValue() || '');
  if (am && am !== String(sessao.matricula) && sessao.permissoes.indexOf('aud_adm') < 0) throw new Error('Este vale já foi assumido por ' + (an || am) + '. Só quem assumiu pode alterar.');
  let ass = null;
  if (!am) { ass = { mat: String(sessao.matricula), por: String(sessao.nome || sessao.matricula), em: quando }; sh.getRange(lin, cab.indexOf('Vale_Assumido_Mat') + 1, 1, 1).setNumberFormat('@').setValue(ass.mat); sh.getRange(lin, cab.indexOf('Vale_Assumido_Por') + 1).setValue(ass.por); sh.getRange(lin, cab.indexOf('Vale_Assumido_Em') + 1).setNumberFormat('@').setValue(quando); }
  const por = status === 'Pendente' ? '' : (sessao.nome || '') + ' (' + sessao.matricula + ')';
  sh.getRange(lin, cab.indexOf('Status_Vale') + 1).setValue(status);
  sh.getRange(lin, cab.indexOf('Vale_Confirmado_Por') + 1).setValue(por);
  sh.getRange(lin, cab.indexOf('Vale_Confirmado_Em') + 1).setNumberFormat('@').setValue(status === 'Pendente' ? '' : quando);
  return { ok: true, id: String(id), status: status, por: por, em: status === 'Pendente' ? '' : quando, assumido: ass };
}

/* ===================== Rotinas diárias (1707, 8597, 1350, cadastro preventivo, O.S. 51) ===================== */
const ROTINAS = {
  r1707: { aba: 'Rotina_1707_Historico', cols: ['Data_Importacao', 'Chave', 'Endereco', 'Rua', 'Tipo', 'Codigo', 'Descricao', 'Quantidade', 'Importado_Por', 'ID_Import'] },
  r8597: { aba: 'Rotina_8597_Historico', cols: ['Data_Importacao', 'Num_Bonus', 'Data_Bonus', 'Data_Montagem', 'Data_Fechamento', 'Fornecedor', 'Notas', 'Valor', 'Conferente', 'Finalizado', 'Importado_Em', 'Importado_Por', 'ID_Import'] },
  r1350: { aba: 'Rotina_1350_Historico', cols: ['Data_Importacao', 'Nota', 'Data_Emissao', 'Fornecedor', 'Valor', 'Motivo', 'Importado_Por', 'ID_Import'] },
  cad: { aba: 'Cadastro_Validacao', cols: ['Data_Importacao', 'Codigo', 'Descricao', 'Na_8022', 'Endereco', 'Importado_Por', 'ID_Import'] },
  os51: { aba: 'OS51_Pendentes', cols: ['Data_Importacao', 'Quantidade', 'Observacao', 'Importado_Por', 'ID_Import'] },
  r8066: { aba: 'Rotina_8066_Historico', cols: ['Data_Importacao', 'Codigo', 'Descricao', 'Ultimo_Inventario', 'Dt_Ultima_Atualizacao', 'Importado_Por', 'ID_Import'] },
  r8173: { aba: 'Rotina_8173_Historico', cols: ['Data_Importacao', 'Matricula', 'Nome', 'Pontos', 'Valor', 'Funcao', 'Periodo', 'Importado_Por', 'ID_Import'] },
  cped: { aba: 'Central_Pedidos_Historico', cols: ['Data_Importacao', 'Pedido', 'Qtd_Itens', 'Data_Pedido', 'Observacao', 'Importado_Por', 'ID_Import'] },
  /* Faturamento: notas emitidas no dia (lançadas pelo Leonardo) e a quantidade de cada colaborador (Leonardo 35%, demais 33%) */
  fat: { aba: 'Faturamento_Notas_Historico', cols: ['Data_Importacao', 'Quantidade_Notas', 'Qtd_10000985', 'Qtd_10002802', 'Qtd_10003396', 'Qtd_10003341', 'Distribuicao', 'Observacao', 'Importado_Por', 'ID_Import'] }
};
const ABA_ROT_LOG = 'Rotinas_Importacoes';
const COLS_ROT_LOG = ['Data_Importacao', 'Rotina', 'Arquivo', 'Linhas', 'Matricula', 'Importado_Por', 'Importado_Em', 'ID_Import'];
function abaRot(nome, cols) {
  const ss = abrirPlanilha(); let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); sh.appendRow(cols); sh.setFrozenRows(1); sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@'); }
  const cab = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
  cols.forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c); cab.push(c); } });
  return { sh: sh, cab: cab };
}
/* ===================== Missões Logísticas ===================== */
const ABA_MIS = 'Missoes_Logisticas', COLS_MIS = ['ID_Missao', 'Data', 'Missao', 'Setor', 'Descricao', 'Valor_Padrao', 'Status', 'Qtd_Participantes', 'Valor_Total', 'Participantes_JSON', 'Criado_Por', 'Criado_Em', 'Atualizado_Por', 'Atualizado_Em', 'Origem', 'Aprovado_Por', 'Aprovado_Em', 'Obs_Aprovacao'];
const ABA_MISP = 'Missoes_Participantes', COLS_MISP = ['ID_Missao', 'Data', 'Missao', 'Setor', 'Status', 'Matricula', 'Nome', 'Funcao', 'Valor', 'Atualizado_Em'];
/* aprovadores das missões: Amaury Kairo (sub gerente), Alexandre Gomes de Alencar (gerente), Mateus Cardoso Pereira e Wagner Fernandes da Silva Almeida */
const APROVADORES_MIS = ['10002467', '10002081', '10002001', '10002848', '10002939'];
const STATUS_MIS = ['Aguardando aprovação', 'Aprovada', 'Reprovada', 'Realizada', 'Paga', 'Cancelada'];
function misAprovador(sessao) { return APROVADORES_MIS.indexOf(String(sessao.matricula)) >= 0 || (sessao.permissoes || []).indexOf('aud_adm') >= 0; }
const SETORES_MIS = ['Controle de Estoque', 'Adega', 'Recebimento', 'Separação', 'Reposição', 'Armazenagem'];
/** Grava (ou regrava pelo ID) uma missão e reescreve as linhas dos participantes dela. */
function misSalvar(m, sessao, origem) {
  const id = String(m.ID_Missao || '').trim(), nome = String(m.Missao || '').trim().slice(0, 120);
  if (!/^MIS-[\w-]{4,40}$/.test(id)) throw new Error('Missão sem identificação.');
  if (!nome) throw new Error('Informe o nome da missão.');
  if (SETORES_MIS.indexOf(m.Setor) < 0) throw new Error('Escolha o setor responsável.');
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(String(m.Data || ''))) throw new Error('Data inválida.');
  const num = function (v) { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) / 100 : 0; };
  const P = (Array.isArray(m.participantes) ? m.participantes : []).slice(0, 300).map(function (p) { return { mat: String(p.mat || '').slice(0, 20), nome: String(p.nome || '').slice(0, 120), fun: String(p.fun || '').slice(0, 80), v: num(p.v) }; }).filter(function (p) { return p.mat || p.nome; });
  const quando = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'), por = (sessao.nome || nomeDaMatricula(sessao.matricula) || '') + ' (' + sessao.matricula + ')';
  const A = abaRot(ABA_MIS, COLS_MIS), sh = A.sh, cab = A.cab, n = sh.getLastRow(), iI = cab.indexOf('ID_Missao');
  const ids = n >= 2 ? sh.getRange(2, iI + 1, n - 1, 1).getDisplayValues().map(function (l) { return l[0]; }) : [], k = ids.indexOf(id);
  const ant = k >= 0 ? sh.getRange(k + 2, 1, 1, cab.length).getDisplayValues()[0] : null, A0 = function (c) { return ant ? String(ant[cab.indexOf(c)] || '') : ''; };
  /* status: missão nova (portal ou link) entra aguardando aprovação; aprovar, reprovar e pagar só os aprovadores */
  const apr = origem !== 'Link' && misAprovador(sessao), stAnt = A0('Status') === 'Planejada' ? 'Aguardando aprovação' : A0('Status');
  let st = STATUS_MIS.indexOf(m.Status) >= 0 ? m.Status : (m.Status === 'Planejada' ? 'Aguardando aprovação' : (stAnt || 'Aguardando aprovação'));
  if (!ant && !apr) st = 'Aguardando aprovação';
  if (!apr && st !== stAnt && ['Aprovada', 'Reprovada', 'Paga'].indexOf(st) >= 0) throw new Error('Só os aprovadores (sub gerente, gerente, Mateus e Wagner) podem marcar a missão como ' + st + '.');
  if (!apr && st === 'Realizada' && st !== stAnt && stAnt !== 'Aprovada') throw new Error('A missão precisa ser aprovada antes de ser marcada como realizada.');
  if (!apr && ant && st === stAnt && ['Aprovada', 'Reprovada'].indexOf(st) >= 0 && (A0('Participantes_JSON') !== JSON.stringify(P) || A0('Data') !== String(m.Data))) st = 'Aguardando aprovação';
  const decidiu = apr && st !== stAnt && ['Aprovada', 'Reprovada'].indexOf(st) >= 0;
  if (decidiu && st === 'Reprovada' && !String(m.Obs_Aprovacao || '').trim()) throw new Error('Informe o motivo da reprovação.');
  const o = { ID_Missao: id, Data: m.Data, Missao: nome, Setor: m.Setor, Descricao: String(m.Descricao || '').slice(0, 500), Valor_Padrao: num(m.Valor_Padrao), Status: st, Qtd_Participantes: P.length,
    Valor_Total: Math.round(P.reduce(function (s, p) { return s + p.v; }, 0) * 100) / 100, Participantes_JSON: JSON.stringify(P),
    Criado_Por: ant ? ant[cab.indexOf('Criado_Por')] : por, Criado_Em: ant ? ant[cab.indexOf('Criado_Em')] : quando, Atualizado_Por: por, Atualizado_Em: quando,
    Origem: ant ? (ant[cab.indexOf('Origem')] || 'Portal') : (origem || 'Portal'),
    Aprovado_Por: decidiu ? por : (st === 'Aguardando aprovação' ? '' : A0('Aprovado_Por')), Aprovado_Em: decidiu ? quando : (st === 'Aguardando aprovação' ? '' : A0('Aprovado_Em')),
    Obs_Aprovacao: decidiu ? String(m.Obs_Aprovacao || '').slice(0, 300) : (st === 'Aguardando aprovação' ? '' : A0('Obs_Aprovacao')) };
  if (origem === 'Link' && ant) throw new Error('Esta missão já foi enviada.');
  const linha = [cab.map(function (c) { return o[c] == null ? '' : String(o[c]); })];
  if (k >= 0) sh.getRange(k + 2, 1, 1, cab.length).setNumberFormat('@').setValues(linha); else sh.getRange(n + 1, 1, 1, cab.length).setNumberFormat('@').setValues(linha);
  misParticipantes(id, P.map(function (p) { return { ID_Missao: id, Data: o.Data, Missao: nome, Setor: o.Setor, Status: st, Matricula: p.mat, Nome: p.nome, Funcao: p.fun, Valor: p.v, Atualizado_Em: quando }; }));
  return { ok: true, missao: o };
}
/* link público de missões: chave ÚNICA e FIXA, criada uma única vez e guardada nas propriedades do script (não muda ao reimplantar, não expira, sem limite de envios) */
function misLinkChave() {
  const P = PropertiesService.getScriptProperties();
  let k = P.getProperty('MIS_LINK_K');
  if (!k) { const lk = LockService.getScriptLock(); lk.waitLock(20000); try { k = P.getProperty('MIS_LINK_K'); if (!k) { k = Utilities.getUuid().replace(/-/g, '').slice(0, 20); P.setProperty('MIS_LINK_K', k); } } finally { lk.releaseLock(); } }
  return k;
}
function misLinkOk(k) { const a = PropertiesService.getScriptProperties().getProperty('MIS_LINK_K'); return !!a && String(k || '') === a; }
function misParticipantes(id, novas) {
  const A = abaRot(ABA_MISP, COLS_MISP), sh = A.sh, cab = A.cab, n = sh.getLastRow(), iI = cab.indexOf('ID_Missao');
  if (n >= 2) { const v = sh.getRange(2, iI + 1, n - 1, 1).getDisplayValues(); for (let i = v.length - 1; i >= 0; i--) if (v[i][0] === id) sh.deleteRow(i + 2); }
  if (novas.length) sh.getRange(sh.getLastRow() + 1, 1, novas.length, cab.length).setNumberFormat('@').setValues(novas.map(function (o) { return cab.map(function (c) { return o[c] == null ? '' : String(o[c]); }); }));
}
/** Muda só o status (aprovar, reprovar, realizada, paga, cancelada…) mantendo a equipe e os valores. */
function misStatus(id, status, obs, sessao) {
  const t = lerAba(abrirPlanilha(), ABA_MIS, COLS_MIS), iI = t.colunas.indexOf('ID_Missao'), l = t.registros.filter(function (r) { return String(r[iI]) === id; })[0];
  if (!l) throw new Error('Missão não encontrada.');
  const r = {}; t.colunas.forEach(function (c, i) { r[c] = l[i]; });
  let P = []; try { P = JSON.parse(r.Participantes_JSON || '[]'); } catch (e) { }
  return misSalvar({ ID_Missao: id, Data: r.Data, Missao: r.Missao, Setor: r.Setor, Descricao: r.Descricao, Valor_Padrao: r.Valor_Padrao, Status: status, Obs_Aprovacao: obs, participantes: P }, sessao);
}
function misExcluir(id, sessao) {
  const A = abaRot(ABA_MIS, COLS_MIS), sh = A.sh, cab = A.cab, n = sh.getLastRow(); if (n < 2) return { ok: true };
  const v = sh.getRange(2, cab.indexOf('ID_Missao') + 1, n - 1, 1).getDisplayValues(); for (let i = v.length - 1; i >= 0; i--) if (v[i][0] === id) sh.deleteRow(i + 2);
  misParticipantes(id, []); return { ok: true };
}
/** Prévia de Cargas: cadastro de motoristas na aba Previa_Cargas_Motoristas (reescrita a cada gravação, só os ativos). */
const ABA_PCG_MOT = 'Previa_Cargas_Motoristas', COLS_PCG_MOT = ['Codigo', 'Nome', 'Atualizado_Em', 'Atualizado_Por'];
function pcgMotSalvar(lista) {
  const A = abaRot(ABA_PCG_MOT, COLS_PCG_MOT), sh = A.sh, cab = A.cab, W = cab.length, tz = Session.getScriptTimeZone();
  const L = lista.filter(function (m) { return m && m.cod && !m.del; }).sort(function (a, b) { return String(a.cod).localeCompare(String(b.cod), 'pt-BR', { numeric: true }); }).slice(0, 5000);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, W).clearContent();
  if (L.length) {
    const rows = L.map(function (m) { const o = { Codigo: String(m.cod), Nome: String(m.nome || ''), Atualizado_Em: Utilities.formatDate(new Date(Number(m.t) || Date.now()), tz, 'dd/MM/yyyy HH:mm:ss'), Atualizado_Por: String(m.por || '') }; return cab.map(function (c) { return o[c] != null ? o[c] : ''; }); });
    sh.getRange(2, 1, rows.length, W).setNumberFormat('@').setValues(rows);
  }
  return { total: L.length, aba: ABA_PCG_MOT };
}
/** Prévia de Cargas: grava o registro de cargas faturadas na aba Previa_Cargas_Registro (uma linha por lançamento; atualiza pelo ID e remove os excluídos). */
const ABA_PCG_REG = 'Previa_Cargas_Registro', COLS_PCG_REG = ['ID', 'Data', 'Rota', 'Veiculo', 'Cod_Motorista', 'Motorista', 'Valor_Faturado', 'Lancado_Por', 'Carga_ID', 'Atualizado_Em', 'Gravado_Por'];
function pcgRegSalvar(itens, sessao) {
  if (!Array.isArray(itens)) throw new Error('Lista de lançamentos inválida.');
  const A = abaRot(ABA_PCG_REG, COLS_PCG_REG), sh = A.sh, cab = A.cab, W = cab.length, tz = Session.getScriptTimeZone();
  const n = sh.getLastRow(), vals = n > 1 ? sh.getRange(2, 1, n - 1, W).getValues() : [], iId = cab.indexOf('ID'), pos = {};
  vals.forEach(function (r, i) { pos[String(r[iId])] = i; });
  const br = function (s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : s; };
  const quem = (sessao.nome || '') + ' (' + sessao.matricula + ')', novos = [], apagar = [];
  let alt = 0;
  itens.slice(0, 20000).forEach(function (x) {
    const id = String((x && x.id) || ''); if (!id) return;
    if (x.del) { if (pos[id] >= 0) apagar.push(pos[id] + 2); return; }
    const o = { ID: id, Data: br(x.d), Rota: String(x.rota || ''), Veiculo: String(x.veic || ''), Cod_Motorista: String(x.mcod || ''), Motorista: String(x.mot || ''), Valor_Faturado: Number(x.val) || 0, Lancado_Por: String(x.por || ''), Carga_ID: String(x.carga || ''), Atualizado_Em: Utilities.formatDate(new Date(Number(x.t) || Date.now()), tz, 'dd/MM/yyyy HH:mm:ss'), Gravado_Por: quem };
    const row = cab.map(function (c) { return o[c] != null ? o[c] : ''; });
    if (pos[id] === -1) return;
    if (pos[id] >= 0) { const old = vals[pos[id]]; if (String(old[cab.indexOf('Atualizado_Em')]) !== o.Atualizado_Em || Number(old[cab.indexOf('Valor_Faturado')]) !== o.Valor_Faturado) { vals[pos[id]] = row; alt++; } }
    else { novos.push(row); pos[id] = -1; }
  });
  if (alt) sh.getRange(2, 1, vals.length, W).setValues(vals);
  if (novos.length) sh.getRange(sh.getLastRow() + 1, 1, novos.length, W).setValues(novos);
  apagar.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
  const iv = cab.indexOf('Valor_Faturado') + 1;
  if (sh.getLastRow() > 1) sh.getRange(2, iv, sh.getLastRow() - 1, 1).setNumberFormat('"R$" #,##0.00');
  return { ok: true, novos: novos.length, alterados: alt, excluidos: apagar.length, total: Math.max(0, sh.getLastRow() - 1), aba: ABA_PCG_REG };
}
/** Grava a importação do dia (substitui a importação anterior do mesmo dia) e registra no log. */
function rotSalvar(rotina, data, linhas, arquivo, sessao) {
  const cfg = ROTINAS[rotina]; if (!cfg) throw new Error('Rotina desconhecida: ' + rotina);
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(String(data))) throw new Error('Data inválida.');
  const A = abaRot(cfg.aba, cfg.cols), sh = A.sh, cab = A.cab;
  const por = (sessao.nome || '') + ' (' + sessao.matricula + ')', em = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
  const id = rotina + '-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMddHHmmss');
  const n = sh.getLastRow(), iD = cab.indexOf('Data_Importacao');
  if (n >= 2) {
    const todas = sh.getRange(2, 1, n - 1, cab.length).getValues(), fica = todas.filter(function (l) { return String(l[iD]) !== String(data); });
    if (fica.length !== todas.length) { sh.getRange(2, 1, n - 1, cab.length).clearContent(); if (fica.length) sh.getRange(2, 1, fica.length, cab.length).setValues(fica); }
  }
  let repetidas = 0;
  if (rotina === 'cped') {
    /* Central de Pedidos: grava só os pedidos que ainda não estavam em importações anteriores */
    const n3 = sh.getLastRow(), iP = cab.indexOf('Pedido'), jaP = {};
    if (n3 >= 2) sh.getRange(2, 1, n3 - 1, cab.length).getDisplayValues().forEach(function (l) { jaP[String(l[iP]).trim()] = 1; });
    const antes2 = linhas.length; linhas = linhas.filter(function (o) { const k = String(o.Pedido || '').trim(); if (!k || jaP[k]) return false; jaP[k] = 1; return true; }); repetidas = antes2 - linhas.length;
  }
  if (rotina === 'r1350') {
    /* 1350: grava só as notas que ainda não estavam em importações anteriores */
    const n2 = sh.getLastRow(), iN = cab.indexOf('Nota'), iF = cab.indexOf('Fornecedor'), ja = {};
    if (n2 >= 2) sh.getRange(2, 1, n2 - 1, cab.length).getDisplayValues().forEach(function (l) { ja[String(l[iN]).trim() + '|' + String(l[iF]).trim()] = 1; });
    const antes = linhas.length;
    linhas = linhas.filter(function (o) { const k = String(o.Nota || '').trim() + '|' + String(o.Fornecedor || '').trim(); if (ja[k]) return false; ja[k] = 1; return true; });
    repetidas = antes - linhas.length;
  }
  const out = linhas.map(function (o) { o = Object.assign({}, o, { Data_Importacao: data, Importado_Por: por, ID_Import: id }); if (rotina === 'r8597') o.Importado_Em = em; return cab.map(function (c) { return o[c] == null ? '' : String(o[c]); }); });
  if (out.length) sh.getRange(sh.getLastRow() + 1, 1, out.length, cab.length).setNumberFormat('@').setValues(out);
  const L = abaRot(ABA_ROT_LOG, COLS_ROT_LOG);
  const log = { Data_Importacao: data, Rotina: rotina, Arquivo: arquivo + ((rotina === 'r1350' || rotina === 'cped') ? ' (' + linhas.length + ' novos, ' + repetidas + ' já importados)' : ''), Linhas: linhas.length, Matricula: sessao.matricula, Importado_Por: por, Importado_Em: em, ID_Import: id };
  L.sh.getRange(L.sh.getLastRow() + 1, 1, 1, L.cab.length).setNumberFormat('@').setValues([L.cab.map(function (c) { return log[c] == null ? '' : String(log[c]); })]);
  return { ok: true, rotina: rotina, linhas: linhas.length, repetidas: repetidas, em: em, id: id };
}
function lerTab(nome, cols) { const A = abaRot(nome, cols), n = A.sh.getLastRow(); return { colunas: A.cab, registros: n >= 2 ? A.sh.getRange(2, 1, n - 1, A.cab.length).getDisplayValues() : [] }; }
/** Para quem importa: só a última importação de cada rotina (sem descontos). */
function rotStatus() {
  const L = lerTab(ABA_ROT_LOG, COLS_ROT_LOG), iR = L.colunas.indexOf('Rotina'), ult = {};
  L.registros.forEach(function (l) { ult[l[iR]] = L.colunas.reduce(function (o, c, i) { o[c] = l[i]; return o; }, {}); });
  return { ok: true, ultimas: ult };
}
/** Para o gestor (comissão): históricos completos. */
function rotLer() {
  const o = { ok: true, log: lerTab(ABA_ROT_LOG, COLS_ROT_LOG) };
  Object.keys(ROTINAS).forEach(function (k) { o[k] = lerTab(ROTINAS[k].aba, ROTINAS[k].cols); });
  /* 8066: só a última importação de cada mês (o arquivo é grande) */
  const t = o.r8066, iD = t.colunas.indexOf('Data_Importacao'), ult = {};
  t.registros.forEach(function (l) { const d = String(l[iD]), m = d.slice(3); const k = d.slice(6) + d.slice(3, 5) + d.slice(0, 2); if (!ult[m] || k > ult[m].k) ult[m] = { k: k, d: d }; });
  t.registros = t.registros.filter(function (l) { const d = String(l[iD]); return ult[d.slice(3)] && ult[d.slice(3)].d === d; });
  return o;
}
/** Rode uma vez no editor para criar todas as abas de histórico das rotinas. */
function criarAbasRotinas() { Object.keys(ROTINAS).forEach(function (k) { abaRot(ROTINAS[k].aba, ROTINAS[k].cols); }); abaRot(ABA_ROT_LOG, COLS_ROT_LOG); abaRot(ABAS.solicit.nome, ABAS.solicit.colunas); abaRot(ABAS.box.nome, ABAS.box.colunas); abaRot(ABA_CHEP, COLS_CHEP); abaRot(ABAS.validade.nome, ABAS.validade.colunas); abaRot('Motoristas_Cadastro', ['Matricula', 'Nome', 'Tipo', 'Cadastrado_Por', 'Cadastrado_Em']); return 'Abas criadas.'; }

/* ===================== Painéis compartilhados (cesta, faturamento, liberação, devoluções) ===================== */
const PASTA_PAINEIS = 'Auditoria_Paineis';
function pastaPaineis() {
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('PASTA_PAINEIS_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  const it = DriveApp.getFoldersByName(PASTA_PAINEIS), f = it.hasNext() ? it.next() : DriveApp.createFolder(PASTA_PAINEIS);
  try { pr.setProperty('PASTA_PAINEIS_ID', f.getId()); } catch (e) { }
  return f;
}
function arqPainel(nome, criar) {
  if (!/^[a-z0-9_-]{2,30}$/.test(String(nome))) throw new Error('Painel inválido.');
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('PF_' + nome);
  if (id) { try { const ff = DriveApp.getFileById(id); if (!ff.isTrashed()) return ff; } catch (e) { } }
  const pasta = pastaPaineis(), it = pasta.getFilesByName('painel_' + nome + '.json');
  const f = it.hasNext() ? it.next() : (criar ? pasta.createFile('painel_' + nome + '.json', '{}', MimeType.PLAIN_TEXT) : null);
  if (f) { try { pr.setProperty('PF_' + nome, f.getId()); } catch (e) { } }
  return f;
}
/* conteúdo do painel no cache (partes de 90 mil caracteres, 6 h): quem abre depois não espera o Drive */
function painelCachePor(nome, versao, txt) {
  try { const c = CacheService.getScriptCache(), n = Math.ceil(txt.length / 90000), o = {}; if (n > 60) return;
    for (let i = 0; i < n; i++) o['pd_' + nome + '_' + versao + '_' + i] = txt.slice(i * 90000, (i + 1) * 90000);
    o['pd_' + nome + '_' + versao + '_n'] = String(n); c.putAll(o, 21600); } catch (e) { }
}
function painelCacheLer(nome, versao) {
  try { const c = CacheService.getScriptCache(), n = +c.get('pd_' + nome + '_' + versao + '_n'); if (!n) return null;
    const ks = []; for (let i = 0; i < n; i++) ks.push('pd_' + nome + '_' + versao + '_' + i);
    const v = c.getAll(ks); let t = ''; for (let i = 0; i < n; i++) { if (v[ks[i]] == null) return null; t += v[ks[i]]; } return t; } catch (e) { return null; }
}
function painelVer(nome) {
  const p = PropertiesService.getScriptProperties().getProperty('PV_' + nome);
  if (p) { try { const o = JSON.parse(p); return { ok: true, versao: o.versao || 0, em: o.em || '', por: o.por || '' }; } catch (e) { } }
  const pv = painelLer(nome); return { ok: true, versao: pv.versao, em: pv.em, por: pv.por };
}
function painelLer(nome) {
  const p = PropertiesService.getScriptProperties().getProperty('PV_' + nome);
  if (p) { try { const m = JSON.parse(p), t = painelCacheLer(nome, m.versao); if (t) { const o = JSON.parse(t); return { ok: true, versao: o.versao || 0, por: o.por || '', em: o.em || '', dados: o.dados || null }; } } catch (e) { } }
  const f = arqPainel(nome, false);
  if (!f) return { ok: true, versao: 0, dados: null };
  const txt = f.getBlob().getDataAsString('UTF-8') || '{}';
  let o = {}; try { o = JSON.parse(txt); } catch (e) { o = {}; }
  if (o.versao) { try { PropertiesService.getScriptProperties().setProperty('PV_' + nome, JSON.stringify({ versao: o.versao, em: o.em || '', por: o.por || '' })); } catch (e) { } painelCachePor(nome, o.versao, txt); }
  return { ok: true, versao: o.versao || 0, por: o.por || '', em: o.em || '', dados: o.dados || null };
}
function painelSalvar(nome, dados, sessao) {
  if (!dados || typeof dados !== 'object') throw new Error('Sem dados para salvar.');
  const f = arqPainel(nome, true), versao = Date.now();
  const em = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss'), por = (sessao.nome || '') + ' (' + sessao.matricula + ')';
  const txt = JSON.stringify({ versao: versao, em: em, por: por, dados: dados });
  f.setContent(txt);
  try { PropertiesService.getScriptProperties().setProperty('PV_' + nome, JSON.stringify({ versao: versao, em: em, por: por })); } catch (e) { }
  painelCachePor(nome, versao, txt);
  return { ok: true, versao: versao, em: em, por: por };
}

let PASTA_CACHE = null;
function obterPasta() {
  if (PASTA_CACHE) return PASTA_CACHE;
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('PASTA_FOTOS_ID');
  if (id) { try { PASTA_CACHE = DriveApp.getFolderById(id); return PASTA_CACHE; } catch (e) { } }
  const it = DriveApp.getFoldersByName(PASTA_FOTOS);
  PASTA_CACHE = it.hasNext() ? it.next() : DriveApp.createFolder(PASTA_FOTOS);
  try { pr.setProperty('PASTA_FOTOS_ID', PASTA_CACHE.getId()); } catch (e) { }
  return PASTA_CACHE;
}

/* ===================== Central de Vales =====================
   Encarregados e líderes (vc_sol) solicitam; Amauri, Matheus Cardoso ou Alexandre Alencar (vc_apr) aprovam.
   Uma aprovação basta. Aba Central_Vales (um vale por linha) e Central_Vales_Historico (cada ação). */
const APROVADORES_VALE = ['10002378', '10002001', '10002081', '10002939', '10002959']; // + Diego Alves Costa
const EMISSORES_VALE = ['10002874', '10003923']; // Cainã e Jessica (financeiro): confirmam a emissão dos vales // Amauri Felix de Sousa, Matheus Cardoso, Alexandre Gomes de Alencar, Wagner Fernandes
const ABA_CVL = 'Central_Vales', COLS_CVL = ['ID', 'Data_Solicitacao', 'Solicitante_Mat', 'Solicitante_Nome', 'Colaborador_Mat', 'Colaborador_Nome', 'Funcao', 'Tipo', 'Valor', 'Parcelas', 'Motivo', 'Status', 'Decidido_Por_Mat', 'Decidido_Por', 'Decidido_Em', 'Obs_Decisao', 'Atualizado_Em', 'Itens', 'Assinatura_ID', 'Codigo_Validacao', 'Emissao_Status', 'Emissao_Por', 'Emissao_Em', 'Vale_Assumido_Mat', 'Vale_Assumido_Por', 'Vale_Assumido_Em'];
const ABA_CVL_SIG = 'Central_Vales_Assinaturas', COLS_CVL_SIG = ['ID', 'Matricula', 'Nome', 'Assinatura', 'Criada_Em'];
function cvlSigs() {
  const A = abaRot(ABA_CVL_SIG, COLS_CVL_SIG), n = A.sh.getLastRow() - 1, ix = function (c) { return A.cab.indexOf(c); };
  const v = n > 0 ? A.sh.getRange(2, 1, n, A.cab.length).getValues() : [];
  return { A: A, L: v.map(function (l) { return { id: String(l[ix('ID')]), mat: String(l[ix('Matricula')]), img: String(l[ix('Assinatura')]) }; }).filter(function (s) { return s.id; }) };
}
function cvlSigAtual(S, mat) { let u = null; S.L.forEach(function (s) { if (s.mat === String(mat)) u = s; }); return u; }
const ABA_CVL_H = 'Central_Vales_Historico', COLS_CVL_H = ['Data_Hora', 'ID_Vale', 'Acao', 'Por_Mat', 'Por_Nome', 'Colaborador_Mat', 'Colaborador_Nome', 'Valor', 'Status_Apos', 'Detalhe'];
/* ===== Alertas para os gestores do app (tentativa de liberação ou vale para si mesmo) ===== */
const ABA_AG = 'Alertas_Gestao', COLS_AG = ['ID', 'Data_Hora', 'Tipo', 'Matricula', 'Nome', 'Detalhe', 'Origem'];
const GESTORES_APP = ['10002939', '10002001'];
/* trava de dezembro/2026 na Central de Vales: até R$ 200,00 e até 2 itens por vale (desfeita automaticamente em janeiro) */
const VALE_TRAVA = { de: '2026-12-01', ate: '2026-12-31', max: 200, itens: 2 };
function valeTravaAtiva() { const d = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); return d >= VALE_TRAVA.de && d <= VALE_TRAVA.ate; }
function agRegistrar(tipo, sessao, detalhe, origem) {
  const A = abaRot(ABA_AG, COLS_AG), tz = Session.getScriptTimeZone();
  const r = { ID: 'AG-' + Utilities.formatDate(new Date(), tz, 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100), Data_Hora: Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm:ss'), Tipo: String(tipo || '').slice(0, 80), Matricula: String(sessao.matricula), Nome: String(sessao.nome || ''), Detalhe: String(detalhe || '').slice(0, 600), Origem: String(origem || '').slice(0, 40) };
  A.sh.appendRow(A.cab.map(function (c) { return r[c] != null ? r[c] : ''; }));
  return r;
}
function agAcao(dados, sessao) {
  if (dados.acao === 'alerta_gestao') {
    const tipos = ['Liberação para si mesmo', 'Vale para si mesmo'];
    if (tipos.indexOf(String(dados.tipo)) < 0) return { ok: false, erro: 'Tipo de alerta inválido.' };
    return { ok: true, alerta: agRegistrar(dados.tipo, sessao, dados.detalhe, dados.origem) };
  }
  const gestor = sessao.permissoes.indexOf('aud_adm') >= 0 || GESTORES_APP.indexOf(String(sessao.matricula)) >= 0;
  if (!gestor) return { ok: false, erro: 'Só os gestores do app veem os alertas de gestão.' };
  const A = abaRot(ABA_AG, COLS_AG), n = A.sh.getLastRow() - 1;
  const v = n > 0 ? A.sh.getRange(Math.max(2, A.sh.getLastRow() - 299), 1, Math.min(n, 300), A.cab.length).getDisplayValues() : [];
  return { ok: true, alertas: v.map(function (l) { const o = {}; A.cab.forEach(function (c, i) { o[c] = l[i]; }); return o; }).filter(function (o) { return o.ID; }) };
}
function cvlLer() {
  const A = abaRot(ABA_CVL, COLS_CVL), sh = A.sh, cab = A.cab, n = sh.getLastRow() - 1;
  const v = n > 0 ? sh.getRange(2, 1, n, cab.length).getDisplayValues() : [];
  return { sh: sh, cab: cab, linhas: v, obj: function (l) { const o = {}; cab.forEach(function (c, i) { o[c] = l[i]; }); return o; } };
}
function cvlHist(acao, sessao, o, detalhe) {
  const A = abaRot(ABA_CVL_H, COLS_CVL_H), tz = Session.getScriptTimeZone();
  const r = { Data_Hora: Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm:ss'), ID_Vale: o.ID, Acao: acao, Por_Mat: String(sessao.matricula), Por_Nome: String(sessao.nome || ''), Colaborador_Mat: o.Colaborador_Mat, Colaborador_Nome: o.Colaborador_Nome, Valor: o.Valor, Status_Apos: o.Status, Detalhe: String(detalhe || '') };
  A.sh.appendRow(A.cab.map(function (c) { return r[c] != null ? r[c] : ''; }));
}
function cvlAcao(dados, sessao) {
  const P = sessao.permissoes, tem = function (x) { return P.indexOf(x) >= 0; }, apr = tem('vc_apr'), sol = apr || tem('vc_sol') || tem('aud_adm'), emi = tem('aud_vale') || EMISSORES_VALE.indexOf(String(sessao.matricula)) >= 0, mat = String(sessao.matricula);
  const tz = Session.getScriptTimeZone(), agora = function () { return Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm:ss'); };
  if (dados.acao === 'vc_listar') {
    if (!sol && !emi) return { ok: false, erro: 'Sem permissão para a Central de Vales (vc_sol).' };
    const T = cvlLer(), todos = apr || emi || tem('aud_adm');
    const L = T.linhas.map(T.obj).filter(function (o) { return o.ID && (todos || String(o.Solicitante_Mat) === mat); }).slice(-3000);
    const S = cvlSigs(), quero = {}, mapa = {};
    L.forEach(function (o) { if (o.Assinatura_ID) quero[o.Assinatura_ID] = 1; });
    const minha = apr ? cvlSigAtual(S, mat) : null; if (minha) quero[minha.id] = 1;
    S.L.forEach(function (s) { if (quero[s.id]) mapa[s.id] = s.img; });
    return { ok: true, aprovador: apr, emissor: emi, todos: todos, vales: L, assinaturas: mapa, minhaAssinatura: minha ? minha.id : '' };
  }
  const lk = LockService.getScriptLock(); lk.waitLock(30000);
  try {
    if (dados.acao === 'vc_assinatura_salvar') {
      if (!apr) return { ok: false, erro: 'Só os aprovadores de vale registram assinatura.' };
      const img = String(dados.img || '');
      if (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 49000) return { ok: false, erro: 'Assinatura inválida ou grande demais: refaça com traço mais simples.' };
      const S = cvlSigs(), id = 'SIG-' + mat + '-' + Utilities.formatDate(new Date(), tz, 'yyMMddHHmmss');
      const r = { ID: id, Matricula: mat, Nome: String(sessao.nome || ''), Assinatura: img, Criada_Em: agora() };
      S.A.sh.appendRow(S.A.cab.map(function (c) { return r[c] != null ? r[c] : ''; }));
      return { ok: true, id: id };
    }
    const T = cvlLer();
    if (dados.acao === 'vc_solicitar') {
      if (!sol) return { ok: false, erro: 'Sem permissão para solicitar vales (vc_sol).' };
      const v = dados.vale || {}, cm = String(v.colMat || '').replace(/\D/g, ''), cn = String(v.colNome || '').trim();
      const itens = (Array.isArray(v.itens) ? v.itens : []).slice(0, 80).map(function (i) { return { cod: String(i.cod || '').slice(0, 20), desc: String(i.desc || '').slice(0, 120), qtd: Math.round(Number(i.qtd) * 1000) / 1000, custo: Math.round(Number(i.custo) * 10000) / 10000, un: String(i.un || '').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() }; }).filter(function (i) { return i.cod && i.qtd > 0 && i.custo >= 0; });
      if (!itens.length) return { ok: false, erro: 'Adicione ao menos um produto ao vale.' };
      const valor = Math.round(itens.reduce(function (s, i) { return s + i.qtd * i.custo; }, 0) * 100) / 100;
      if (!cm || !cn) return { ok: false, erro: 'Informe o colaborador.' };
      if (cm === mat) { agRegistrar('Vale para si mesmo', sessao, 'Tentou solicitar vale de ' + valor.toFixed(2).replace('.', ',') + ' (' + itens.length + ' item(ns)) para a própria matrícula.', 'Central de Vales'); return { ok: false, erro: 'Você não pode solicitar vale para você mesmo. Os gestores foram avisados.', proprio: true }; }
      if (valeTravaAtiva() && (itens.length > VALE_TRAVA.itens || valor > VALE_TRAVA.max)) return { ok: false, erro: 'Em dezembro o vale pode ter no máximo ' + VALE_TRAVA.itens + ' itens e R$ ' + VALE_TRAVA.max.toFixed(2).replace('.', ',') + '. Este tem ' + itens.length + ' item(ns) e R$ ' + valor.toFixed(2).replace('.', ',') + '.', trava: true };
      if (!(valor > 0) || valor > 100000) return { ok: false, erro: 'Valor do vale inválido.' };
      const o = { ID: 'VL-' + Utilities.formatDate(new Date(), tz, 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100), Data_Solicitacao: agora(), Solicitante_Mat: mat, Solicitante_Nome: String(sessao.nome || ''), Colaborador_Mat: cm, Colaborador_Nome: cn.toUpperCase(), Funcao: String(v.funcao || ''), Tipo: 'Vale mercadoria', Valor: valor.toFixed(2), Itens: JSON.stringify(itens), Parcelas: String(Math.max(1, Math.min(12, parseInt(v.parcelas, 10) || 1))), Motivo: String(v.motivo || '').trim().slice(0, 500), Status: 'Pendente', Decidido_Por_Mat: '', Decidido_Por: '', Decidido_Em: '', Obs_Decisao: '', Atualizado_Em: agora() };
      T.sh.getRange(T.linhas.length + 2, 1, 1, T.cab.length).setNumberFormat('@').setValues([T.cab.map(function (c) { return o[c] != null ? o[c] : ''; })]);
      cvlHist('Solicitado', sessao, o, itens.length + ' produto(s) · ' + o.Parcelas + 'x');
      return { ok: true, vale: o };
    }
    const i = T.linhas.findIndex(function (l) { return String(l[0]) === String(dados.id || ''); });
    if (i < 0) return { ok: false, erro: 'Vale não encontrado.' };
    const o = T.obj(T.linhas[i]), grava = function () { o.Atualizado_Em = agora(); T.sh.getRange(i + 2, 1, 1, T.cab.length).setNumberFormat('@').setValues([T.cab.map(function (c) { return o[c] != null ? o[c] : ''; })]); };
    if (dados.acao === 'vc_emissao') {
      if (!emi) return { ok: false, erro: 'Só o financeiro (Cainã e Jessica) confirma a emissão do vale.' };
      if (o.Status !== 'Aprovado') return { ok: false, erro: 'Só vales aprovados podem ser emitidos.' };
      const s = String(dados.status || ''); if (['Emitido', 'Não emitido', 'Pendente'].indexOf(s) < 0) return { ok: false, erro: 'Situação de emissão inválida.' };
      if (o.Vale_Assumido_Mat && String(o.Vale_Assumido_Mat) !== mat && !tem('aud_adm')) return { ok: false, erro: 'Este vale já foi assumido por ' + (o.Vale_Assumido_Por || o.Vale_Assumido_Mat) + '. Só quem assumiu pode alterar.', vale: o };
      if (!o.Vale_Assumido_Mat) { o.Vale_Assumido_Mat = mat; o.Vale_Assumido_Por = String(sessao.nome || mat); o.Vale_Assumido_Em = agora(); }
      o.Emissao_Status = s === 'Pendente' ? '' : s; o.Emissao_Por = s === 'Pendente' ? '' : String(sessao.nome || mat); o.Emissao_Em = s === 'Pendente' ? '' : agora(); grava();
      cvlHist(s === 'Pendente' ? 'Emissão reaberta' : 'Vale ' + s.toLowerCase(), sessao, o, '');
      return { ok: true, vale: o, status: s, por: o.Emissao_Por, em: o.Emissao_Em };
    }
    if (o.Status !== 'Pendente') return { ok: false, erro: 'Este vale já foi ' + String(o.Status).toLowerCase() + (o.Decidido_Por ? ' por ' + o.Decidido_Por : '') + '.', vale: o };
    if (dados.acao === 'vc_decidir') {
      if (!apr) return { ok: false, erro: 'Só Amauri, Matheus Cardoso, Alexandre Alencar, Wagner Fernandes ou Diego Alves Costa aprovam vales.' };
      const sg = cvlSigAtual(cvlSigs(), mat);
      if (!sg) return { ok: false, semAssinatura: true, erro: 'Crie sua assinatura digital antes de decidir.' };
      if (String(o.Colaborador_Mat) === mat) return { ok: false, erro: 'Você não pode decidir um vale para você mesmo.' };
      const aprova = dados.decisao === 'aprovar', obs = String(dados.obs || '').trim().slice(0, 500);
      if (!aprova && !obs) return { ok: false, erro: 'Informe o motivo da recusa.' };
      o.Status = aprova ? 'Aprovado' : 'Recusado'; o.Decidido_Por_Mat = mat; o.Decidido_Por = String(sessao.nome || mat); o.Decidido_Em = agora(); o.Obs_Decisao = obs; o.Assinatura_ID = sg.id;
      o.Codigo_Validacao = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, [o.ID, mat, o.Status, o.Decidido_Em, sg.id, o.Valor].join('|')).slice(0, 6).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').toUpperCase();
      grava();
      cvlHist(o.Status, sessao, o, (obs ? obs + ' · ' : '') + 'assinatura ' + sg.id + ' · validação ' + o.Codigo_Validacao);
      return { ok: true, vale: o };
    }
    if (dados.acao === 'vc_cancelar') {
      if (String(o.Solicitante_Mat) !== mat && !tem('aud_adm')) return { ok: false, erro: 'Só quem pediu pode cancelar o vale.' };
      o.Status = 'Cancelado'; o.Obs_Decisao = String(dados.obs || '').trim().slice(0, 500); o.Decidido_Por_Mat = mat; o.Decidido_Por = String(sessao.nome || mat); o.Decidido_Em = agora(); grava();
      cvlHist('Cancelado', sessao, o, o.Obs_Decisao);
      return { ok: true, vale: o };
    }
    return { ok: false, erro: 'Ação desconhecida.' };
  } finally { lk.releaseLock(); }
}
function resposta(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ===================== Colaboradores cadastrados pelo app ===================== */
const ABA_COLAB = 'Colaboradores_Cadastro';
const ABA_ROTINA = 'Rotina_Retorno';

function abaComCabecalho(ss, nome, cab) {
  let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}

function salvarColaboradores(lista, sessao) {
  const ss = abrirPlanilha(), sh = abaComCabecalho(ss, ABA_COLAB, ['Matricula', 'Nome', 'Funcao', 'Cadastrado_Por', 'Cadastrado_Em']);
  const ex = {};
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().forEach(function (l, i) { ex[String(l[0]).trim()] = i + 2; });
  let n = 0;
  (lista || []).forEach(function (a) {
    const m = String(a[0] || '').replace(/\D/g, ''), nome = String(a[1] || '').trim().toUpperCase(), f = String(a[2] || '').trim().toUpperCase();
    if (!m || !nome) return;
    if (ex[m]) { sh.getRange(ex[m], 2, 1, 2).setValues([[nome, f]]); return; }
    const lin = sh.getLastRow() + 1;
    sh.getRange(lin, 1, 1, 5).setNumberFormat('@').setValues([[m, nome, f, sessao.matricula, Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm')]]);
    ex[m] = lin; n++;
  });
  return { ok: true, adicionados: n };
}

function lerTabelaSimples(ss, nome, ncol) {
  const sh = ss.getSheetByName(nome);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, ncol).getDisplayValues().filter(function (l) { return String(l[0]).trim(); });
}

/* ===================== Rotina de retorno (relatório 8457) ===================== */
function salvarRotina(linhas, sessao) {
  const ss = abrirPlanilha(), cab = ['Data', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'Rua_Origem', 'Matricula_Funcionario', 'Nome_Funcionario', 'Importado_Em', 'Importado_Por'];
  const sh = abaComCabecalho(ss, ABA_ROTINA, cab);
  const ex = new Set(sh.getLastRow() > 1 ? sh.getRange(2, 2, sh.getLastRow() - 1, 2).getDisplayValues().map(function (l) { return l[0] + '|' + l[1]; }) : []);
  const agora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'), novas = [];
  (linhas || []).forEach(function (a) {
    const k = String(a[1]) + '|' + String(a[2]);
    if (!a[1] || ex.has(k)) return;
    ex.add(k);
    novas.push([String(a[0] || ''), String(a[1]), String(a[2]), String(a[3] || ''), Number(a[4]) || 0, String(a[5] || ''), String(a[6] || ''), String(a[7] || ''), agora, sessao.matricula]);
  });
  if (novas.length) {
    const ini = sh.getLastRow() + 1;
    sh.getRange(ini, 1, novas.length, 3).setNumberFormat('@');
    sh.getRange(ini, 6, novas.length, 2).setNumberFormat('@');
    sh.getRange(ini, 1, novas.length, cab.length).setValues(novas);
  }
  return { ok: true, adicionados: novas.length, total: (linhas || []).length };
}

/** Linhas da rotina dos últimos N dias: [data, os, cod, desc, qtd, rua, matricula, nome]. */
function lerRotina(ss, dias) {
  const sh = ss.getSheetByName(ABA_ROTINA);
  if (!sh || sh.getLastRow() < 2) return [];
  const lim = new Date(); lim.setDate(lim.getDate() - dias);
  const limIso = Utilities.formatDate(lim, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues().filter(function (l) { return l[1] && (!l[0] || l[0] >= limIso); });
}

/* ===================== Sobras de separação (rotina 8074) ===================== */
const CAB_SOBRAS = ['Data', 'Tipo', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Embalagem', 'Quantidade', 'Matricula_Conferente', 'Conferente',
  'Matricula_Separador', 'Separador', 'Operacao', 'Valor_Total', 'Chave', 'Importado_Em'];
/** Chave da regra da Expedição: O.S. + item + tipo + separador (linhas antigas sem tipo são sobras). */
function chaveSobra(l, cab) {
  const g = function (n) { const i = cab.indexOf(n); return i < 0 ? '' : String(l[i]).trim(); };
  return g('Numero_OS') + '|' + g('Codigo_Produto') + '|' + (g('Tipo') || 'Sobra') + '|' + (g('Matricula_Separador') || g('Separador'));
}
function abaSobras(ss) {
  const sh = ss.getSheets().filter(function (x) { return normalizar(x.getName()).indexOf('SOBRA') >= 0; })[0] || ss.insertSheet('Sobras_Separacao');
  if (sh.getLastRow() === 0) sh.getRange(1, 1, 1, CAB_SOBRAS.length).setValues([CAB_SOBRAS]).setFontWeight('bold');
  const cab = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
  CAB_SOBRAS.forEach(function (c) { if (cab.indexOf(c) < 0) { sh.getRange(1, cab.length + 1).setValue(c).setFontWeight('bold'); cab.push(c); } });
  return { sh: sh, cab: cab };
}
/** Remove linhas repetidas (mesma O.S. + mesmo item), mantendo a primeira. */
function removerDuplicatasSobras(sh, cab) {
  if (sh.getLastRow() < 3) return 0;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, cab.length).getDisplayValues(), vistos = new Set(), apagar = [];
  const iT = cab.indexOf('Tipo');
  v.forEach(function (l, i) {
    if (iT >= 0 && String(l[iT]).trim() === 'Falta') { apagar.push(i + 2); return; } // só quantidade superior
    const k = chaveSobra(l, cab); if (vistos.has(k)) apagar.push(i + 2); else vistos.add(k);
  });
  for (let i = apagar.length - 1; i >= 0; i--) sh.deleteRow(apagar[i]);
  return apagar.length;
}
function salvarSobras(linhas, sessao) {
  const ss = abrirPlanilha(), A = abaSobras(ss), sh = A.sh, cab = A.cab;
  const removidas = removerDuplicatasSobras(sh, cab);
  const ex = new Set(sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, cab.length).getDisplayValues().map(function (l) { return chaveSobra(l, cab); }) : []);
  const agora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'), novas = [];
  (linhas || []).forEach(function (a) {
    if (!a || !a[1] || (a[12] && a[12] !== 'Sobra')) return;
    const tipo = 'Sobra', k = String(a[1]).trim() + '|' + String(a[2]).trim() + '|' + tipo + '|' + (String(a[7] || '').trim() || String(a[8] || '').trim());
    if (ex.has(k)) return; ex.add(k);
    const o = { Data: a[0], Tipo: tipo, Numero_OS: a[1], Codigo_Produto: a[2], Descricao_Produto: a[3], Embalagem: a[13] || '', Quantidade: Number(a[4]) || 0,
      Matricula_Conferente: a[5], Conferente: a[6], Matricula_Separador: a[7], Separador: a[8], Operacao: a[9], Valor_Total: Number(a[10]) || 0, Chave: k, Importado_Em: agora };
    novas.push(cab.map(function (h) { return o[h] === undefined ? '' : o[h]; }));
  });
  if (novas.length) {
    const ini = sh.getLastRow() + 1;
    ['Data', 'Numero_OS', 'Codigo_Produto', 'Matricula_Conferente', 'Matricula_Separador', 'Chave'].forEach(function (c) { const i = cab.indexOf(c); if (i >= 0) sh.getRange(ini, i + 1, novas.length, 1).setNumberFormat('@'); });
    sh.getRange(ini, 1, novas.length, cab.length).setValues(novas);
  }
  return { ok: true, adicionados: novas.length, duplicatasRemovidas: removidas, aba: sh.getName() };
}
/** [data, os, cod, desc, qtd, matConf, conf, matSep, sep, operacao, valor, chave, tipo, embalagem] */
function lerSobras(ss) {
  const sh = ss.getSheets().filter(function (x) { return normalizar(x.getName()).indexOf('SOBRA') >= 0; })[0];
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getDisplayValues(), cab = v[0];
  const ix = ['Data', 'Numero_OS', 'Codigo_Produto', 'Descricao_Produto', 'Quantidade', 'Matricula_Conferente', 'Conferente', 'Matricula_Separador', 'Separador', 'Operacao', 'Valor_Total', 'Chave', 'Tipo', 'Embalagem'].map(function (c) { return cab.indexOf(c); });
  return v.slice(1).filter(function (l) { return ix[1] >= 0 && l[ix[1]]; }).map(function (l) { return ix.map(function (k) { return k < 0 ? '' : l[k]; }); });
}

/* ===================== Painel e fechamento ===================== */

/** Lê colunas escolhidas de uma aba (sem fotos). */
function lerAba(ss, nome, campos) {
  const sh = ss.getSheetByName(nome);
  if (!sh || sh.getLastRow() < 2) return { colunas: campos, registros: [] };
  const dados = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  const cab = dados[0].map(String);
  const idx = campos.map(function (c) { return cab.indexOf(c); });
  const regs = [];
  for (let i = 1; i < dados.length; i++) {
    const l = dados[i];
    if (idx[0] < 0 || !l[idx[0]]) continue;
    regs.push(idx.map(function (k) {
      if (k < 0) return '';
      const v = l[k];
      return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss') : v;
    }));
  }
  return { colunas: campos, registros: regs };
}

function listarRegistros(ss) {
  const campos = ['ID_Auditoria', 'DataHora', 'Nome_Auditor', 'Endereco', 'Rua', 'Possui_NC', 'Erro_Produto',
    'Prox_Vencimento', 'Sem_Saldo', 'Avaria', 'Qtd_Divergencia_Un', 'Valor_Divergencia',
    'Matricula_Colaborador_NC', 'Nome_Colaborador_NC', 'Status_NC', 'ID_Sessao', 'Recebido_Em'];
  const quadro = lerQuadro(ss);
  const sh = ss.getSheetByName(ABAS.ruas.nome);
  if (!sh || sh.getLastRow() < 2) return resposta({ ok: true, colunas: campos, registros: [], quadro: quadro });
  const dados = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  const cab = dados[0].map(String);
  const idx = campos.map(function (c) { return cab.indexOf(c); });
  const regs = [];
  for (let i = 1; i < dados.length; i++) {
    const l = dados[i];
    if (idx[0] < 0 || !l[idx[0]]) continue;
    regs.push(idx.map(function (k) {
      if (k < 0) return '';
      const v = l[k];
      return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss') : v;
    }));
  }
  return resposta({ ok: true, colunas: campos, registros: regs, quadro: quadro });
}

const QUADRO_PADRAO = [
  ['10003926', 'FABIANNE MATURANO DE LUCENA ALVES', 'SUPORTE', ''],
  ['10003936', 'GRAZIELA PEREIRA DA SILVA', 'REPOSITOR', '29, 30'],
  ['10003932', 'ALICE KAUANE PEREIRA SILVA', 'REPOSITOR', '24'],
  ['10003925', 'ANA CAROLINA DE ALCANTARA FERREIRA', 'REPOSITOR', '43, 44'],
  ['10003615', 'CARLOS ANTONIO DOS SANTOS', 'REPOSITOR', '4'],
  ['10003639', 'CLEITON CARDOSO DA SILVA', 'REPOSITOR', '38, 39, 40'],
  ['10002347', 'EDIO JOSE DE SOUZA', 'REPOSITOR', '20, 22'],
  ['10003850', 'ESDRAS SOUZA ARAUJO', 'REPOSITOR', '16, 17'],
  ['10003902', 'FRANCIMAR ABADE DA SILVA', 'REPOSITOR', '27, 28'],
  ['10003413', 'GABRIEL FILLIPE DOS SANTOS FERREIRA', 'REPOSITOR', '41, 42'],
  ['10003748', 'HALLYSON DE SOUSA DELMONDES', 'REPOSITOR', '8, 9'],
  ['10003193', 'JOSE RODRIGUES DA SILVA FILHO', 'REPOSITOR', '2, 3'],
  ['10003928', 'KETNEY CRISTINE ALVES DOS SANTOS', 'REPOSITOR', '25, 26'],
  ['10001781', 'LEANDRO SOARES LOPES', 'REPOSITOR', '5, 6, 7'],
  ['10003942', 'NAIARA GONCALVES DOS SANTOS', 'REPOSITOR', '10, 11'],
  ['10003930', 'NATHAN ALVES DE OLIVEIRA', 'REPOSITOR', '34, 35'],
  ['10003961', 'NICACIO GUILHERME DOS SANTOS', 'REPOSITOR', '36, 37'],
  ['10003316', 'PAULO CESAR ALVES VIANA', 'REPOSITOR', '45, 46'],
  ['10003643', 'TIAGO VITO PEREIRA MELO', 'REPOSITOR', '23'],
  ['10003787', 'WAGNER HENRIQUE ALVES', 'REPOSITOR', '11, 12'],
  ['10003993', 'FABIO NYCKOLAS FIGUEIREDO BOTERO', 'LIDER', ''],
  ['10004015', 'CAIO GABRIEL ANDRADE DE HOLANDA', 'REPOSITOR', '31, 32'],
  ['10003995', 'HELIANO HOLANDA E SILVA CASTRO', 'REPOSITOR', '18, 19'],
  ['10002871', 'RONNY KENDSON RAMALHO SILVA', 'AUXILIAR', '']
];

function lerQuadro(ss) {
  let sh = ss.getSheetByName(ABA_QUADRO);
  if (!sh) {
    sh = ss.insertSheet(ABA_QUADRO);
    sh.getRange(1, 1, 1, 4).setValues([['Matricula', 'Nome', 'Funcao', 'Ruas']]).setFontWeight('bold');
    sh.getRange(2, 1, QUADRO_PADRAO.length, 4).setNumberFormat('@').setValues(QUADRO_PADRAO);
    sh.setFrozenRows(1);
  }
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getDisplayValues()
    .filter(function (l) { return String(l[0]).trim(); });
}

/* ===================== Auditoria de cargas ===================== */

/** Rode UMA vez pelo editor: cria/ajusta os títulos da aba Auditoria_Cargas e a lista de motivos. */
function prepararAbaCargas() {
  const ss = abrirPlanilha(), cfg = ABAS.cargas;
  const sh = ss.getSheetByName(cfg.nome) || ss.insertSheet(cfg.nome);
  const ultCol = Math.max(sh.getLastColumn(), 1);
  const atuais = sh.getLastRow() ? sh.getRange(1, 1, 1, ultCol).getDisplayValues()[0].map(String) : [];
  const temDados = sh.getLastRow() > 1;
  if (!temDados) {
    sh.getRange(1, 1, 1, cfg.colunas.length).setValues([cfg.colunas]);
    if (ultCol > cfg.colunas.length) sh.getRange(1, cfg.colunas.length + 1, 1, ultCol - cfg.colunas.length).clearContent();
  } else {
    cfg.colunas.forEach(function (c) { if (atuais.indexOf(c) < 0) { atuais.push(c); sh.getRange(1, atuais.length).setValue(c); } });
  }
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0];
  sh.getRange(1, 1, 1, cab.length).setFontWeight('bold').setBackground('#0A4DA2').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  cfg.texto.forEach(function (c) { const i = cab.indexOf(c); if (i >= 0) sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@'); });
  const iMot = cab.indexOf('Motivo');
  if (iMot >= 0) {
    const regra = SpreadsheetApp.newDataValidation().requireValueInList(MOTIVOS_CARGA, true).setAllowInvalid(false)
      .setHelpText('Escolha: Falta, Avaria, Abastecimento, Sobras, Produto trocado ou Produto próximo ao vencimento').build();
    sh.getRange(2, iMot + 1, sh.getMaxRows() - 1, 1).setDataValidation(regra);
  }
  sh.autoResizeColumns(1, cab.length);
  Logger.log('Aba Auditoria_Cargas pronta: ' + cab.join(' | '));
}

/* ===================== Testes pelo editor ===================== */

function autorizar() {
  Logger.log('Planilha: ' + abrirPlanilha().getName());
  Logger.log('Pasta de fotos: ' + obterPasta().getName());
  Logger.log('Matrículas com permissão: ' + Object.keys(lerPermissoes()).join(', '));
  segredo();
}

function testeLogin() {
  const mapa = lerPermissoes(), mat = Object.keys(mapa)[0];
  Logger.log(JSON.stringify(login(mat, mapa[mat].senhas[0])));
}

function testeGravacao() {
  const ss = abrirPlanilha(), agora = new Date().getTime();
  gravar(ss, ABAS.ruas, [{ ID_Auditoria: 'TESTE-RUA-' + agora, DataHora: new Date().toLocaleString('pt-BR'), Nome_Auditor: 'TESTE', Endereco: '1-1-1-1', Observacao: 'Teste – pode apagar', Status_NC: 'Conforme' }]);
  gravar(ss, ABAS.cargas, [{ ID_Auditoria: 'TESTE-CAR-' + agora, DataHora: new Date().toLocaleString('pt-BR'), Nome_Auditor: 'TESTE', Box: '1', Numero_OS: '0', Codigo_Produto: '338', Quantidade: 1, Motivo: 'Falta', Valor_Total: 3.02 }]);
  gravar(ss, ABAS.retorno, [{ ID_Auditoria: 'TESTE-RET-' + agora, DataHora: new Date().toLocaleString('pt-BR'), Nome_Auditor: 'TESTE', Produto: '338', Rua: '44', Observacao: 'Teste – pode apagar', Status_NC: 'Conforme' }]);
  Logger.log('Linhas de teste gravadas em Auditoria_Ruas e Auditoria_Retorno.');
}

/* ===================== Diagnóstico: exportar o código de validade do mesmo projeto ===================== */
/**
 * Rode no editor (menu Executar) para gerar um arquivo no seu Drive com todo o código
 * de OUTROS arquivos deste projeto (ex.: o aplicativo de validade / convocação ativa),
 * incluindo as telas HTML que ele usa. Depois baixe o arquivo e envie no chat.
 */
function exportarCodigoValidade() {
  const nossas = ["abaComCabecalho", "abaComissao", "abaLanc", "abaRot", "abaSobras", "abrirPlanilha", "adminExcluir", "adminListar", "adminSalvar", "arqPainel", "assinar", "autorizar", "chaSalvar", "chaveSobra", "chepSalvar", "comLer", "comSalvar", "confirmarVale", "corrigirMotivoProcura", "criarAbasRotinas", "doGet", "doPost", "gerarToken", "gravar", "lancExcluir", "lancSalvar", "lerAba", "lerFotos", "lerPermissoes", "lerQuadro", "lerRotina", "lerSobras", "lerTab", "lerTabelaSimples", "listarRegistros", "login", "nomeDaMatricula", "normalizar", "obterPasta", "painelLer", "painelSalvar", "pastaPaineis", "preencherMotivoProcura", "prepararAbaCargas", "removerDuplicatasSobras", "resposta", "revogarTodosOsLogins", "rotLer", "rotSalvar", "rotStatus", "salvarColaboradores", "salvarFoto", "salvarRotina", "salvarSobras", "segredo", "solResponder", "statusSac", "tabelaPermissoes", "testarValidade", "testeGravacao", "testeLogin", "valLer", "validarListas", "validarListasPP", "validarMotivosCarga", "validarToken"];
  const g = (function () { return this; })(), fns = [], htmls = {};
  Object.keys(g).forEach(function (k) {
    try { if (typeof g[k] === 'function' && nossas.indexOf(k) < 0 && k !== 'exportarCodigoValidade') fns.push('// ===== função ' + k + ' =====\n' + g[k].toString()); } catch (e) { }
  });
  const todo = fns.join('\n\n');
  (todo.match(/create(?:HtmlOutput|Template)FromFile\(\s*['"]([^'"]+)['"]/g) || []).forEach(function (m) { htmls[m.replace(/.*\(\s*['"]|['"]$/g, '')] = 1; });
  (todo.match(/include\(\s*['"]([^'"]+)['"]/g) || []).forEach(function (m) { htmls[m.replace(/.*\(\s*['"]|['"]$/g, '')] = 1; });
  ['Index', 'index', 'Validade', 'validade', 'Convocacao', 'convocacao', 'App', 'app', 'Auditoria', 'Pagina', 'pagina'].forEach(function (n) { htmls[n] = htmls[n] || 0; });
  const partes = ['PROJETO EXPORTADO EM ' + new Date(), 'Funções de outros arquivos: ' + fns.length, '', todo];
  Object.keys(htmls).forEach(function (n) {
    try { partes.push('\n\n// ===== HTML: ' + n + ' =====\n' + HtmlService.createTemplateFromFile(n).getRawContent()); } catch (e) { if (htmls[n]) partes.push('\n// (HTML ' + n + ' não encontrado)'); }
  });
  const f = DriveApp.createFile('Projeto_Validade_Exportado.txt', partes.join('\n'), MimeType.PLAIN_TEXT);
  Logger.log('Arquivo criado: ' + f.getUrl());
  return f.getUrl();
}

/* ===================== Notícias (RSS de fontes confiáveis, cache de 30 min) ===================== */
function gnews_(q) { return 'https://news.google.com/rss/search?q=' + encodeURIComponent(q + ' when:7d') + '&hl=pt-BR&gl=BR&ceid=BR:pt-419'; }
const NWS_FEEDS = {
  logistica: [gnews_('logística (site:g1.globo.com OR site:valor.globo.com OR site:exame.com OR site:cnnbrasil.com.br OR site:estadao.com.br OR site:agenciabrasil.ebc.com.br OR site:mundologistica.com.br OR site:logweb.com.br OR site:tecnologistica.com.br)'),
    gnews_('"cadeia de suprimentos" OR "centro de distribuição" OR transportadoras'), 'https://www.mundologistica.com.br/feed', 'https://www.logweb.com.br/feed/'],
  gdf: [gnews_('GDF OR "Governo do Distrito Federal" (site:agenciabrasilia.df.gov.br OR site:agenciabrasil.ebc.com.br OR site:g1.globo.com OR site:correiobraziliense.com.br OR site:metropoles.com)'),
    'https://www.agenciabrasilia.df.gov.br/feed/', gnews_('Distrito Federal Brasília')],
  empresas: ['https://g1.globo.com/rss/g1/economia/', 'https://agenciabrasil.ebc.com.br/rss/economia/feed.xml', gnews_('empresas economia (site:valor.globo.com OR site:exame.com OR site:g1.globo.com)')],
  entretenimento: ['https://g1.globo.com/rss/g1/pop-arte/', 'https://agenciabrasil.ebc.com.br/rss/cultura/feed.xml', gnews_('entretenimento OR cinema OR música OR novela (site:g1.globo.com OR site:omelete.com.br OR site:cnnbrasil.com.br)')]
};
function nwsTxt_(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/\s+/g, ' ').trim();
}
function nwsTag_(xml, tag) { const m = xml.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'i')); return m ? m[1] : ''; }
/** Leitura de RSS por texto (não depende de XML perfeito). */
function nwsParse_(xml, fonteUrl) {
  const canal = nwsTxt_(nwsTag_(xml.split(/<item[\s>]/i)[0], 'title')).replace(/\s*[-–|>].*$/, '') || fonteUrl.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  const out = [];
  (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []).slice(0, 25).forEach(function (it) {
    let tit = nwsTxt_(nwsTag_(it, 'title')), fonte = nwsTxt_(nwsTag_(it, 'source')) || canal;
    if (fonte && tit.slice(-fonte.length - 3) === ' - ' + fonte) tit = tit.slice(0, -fonte.length - 3);
    let link = nwsTxt_(nwsTag_(it, 'link')); if (!link) { const g = it.match(/<guid[^>]*>([^<]+)<\/guid>/i); if (g && /^https?:/.test(g[1].trim())) link = g[1].trim(); }
    const descRaw = nwsTag_(it, 'description').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
    let img = ''; const m1 = it.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i) || it.match(/<enclosure[^>]+url=["']([^"']+\.(?:jpe?g|png|webp)[^"']*)["']/i) || descRaw.match(/<img[^>]+src=["']([^"']+)["']/i); if (m1) img = m1[1].replace(/&amp;/g, '&');
    const resumo = nwsTxt_(descRaw), ts = Date.parse(nwsTxt_(nwsTag_(it, 'pubDate'))) || 0;
    if (tit && link) out.push({ titulo: tit, link: link, fonte: fonte, ts: ts, img: img, resumo: (!resumo || resumo.indexOf(tit) === 0 || /news\.google/.test(fonteUrl)) ? '' : resumo.slice(0, 240) });
  });
  return out;
}
function noticias(cat, forca) {
  if (!NWS_FEEDS[cat]) return { ok: false, erro: 'Categoria de notícias inválida.' };
  const cache = CacheService.getScriptCache(), key = 'nws3_' + cat;
  if (!forca) { const c = cache.get(key); if (c) return JSON.parse(c); }
  const urls = NWS_FEEDS[cat], diag = [];
  let resp = [];
  try { resp = UrlFetchApp.fetchAll(urls.map(function (u) { return { url: u, muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AuditoriaSTA/1.0)', 'Accept': 'application/rss+xml, application/xml, text/xml, */*' } }; })); }
  catch (e) { return { ok: false, erro: 'O Apps Script não tem autorização para acessar sites externos. No editor, execute a função testeNoticias e aceite a permissão. (' + (e.message || e) + ')' }; }
  let itens = [];
  resp.forEach(function (r, i) {
    const host = urls[i].replace(/^https?:\/\/(www\.)?/, '').split('/')[0], code = r.getResponseCode(); let n = 0;
    if (code === 200) { try { const L = nwsParse_(r.getContentText('UTF-8'), urls[i]); n = L.length; itens = itens.concat(L); } catch (e) { } }
    diag.push(host + ': ' + (code === 200 ? n + ' notícia(s)' : 'erro ' + code));
  });
  const vistos = {}; itens = itens.filter(function (x) { const k = x.titulo.toLowerCase().replace(/[^a-z0-9à-ú]/g, '').slice(0, 60); if (vistos[k]) return false; vistos[k] = 1; return true; });
  itens.sort(function (a, b) { return b.ts - a.ts; });
  const out = { ok: true, cat: cat, itens: itens.slice(0, 36), em: Date.now(), diag: diag };
  if (itens.length) { try { cache.put(key, JSON.stringify(out), 1800); } catch (e) { } }
  return out;
}
/** Corrige a loja de um documento Chep já importado. */
function chepLoja(id, destino) {
  const A = abaRot(ABA_CHEP, COLS_CHEP), sh = A.sh, cab = A.cab, n = sh.getLastRow(); if (n < 2) return { ok: false, erro: 'Documento não encontrado.' };
  const ids = sh.getRange(2, cab.indexOf('ID') + 1, n - 1, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) { sh.getRange(i + 2, cab.indexOf('Destino') + 1).setValue(String(destino || '')); return { ok: true }; }
  return { ok: false, erro: 'Documento não encontrado.' };
}
