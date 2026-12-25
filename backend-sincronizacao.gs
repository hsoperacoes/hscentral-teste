/* HS Central - backend de TESTE (Apps Script): versao por colecao.
   Colar este arquivo no projeto Apps Script de teste e ligar no doPost:
     if (dados.action === 'sincronizar') return responder(hsSincronizar(dados, carregarColecaoHS));
   onde carregarColecaoHS(nome, dados) chama as funcoes existentes de leitura
   (listarNotificacoes, painelDia, listarNotasAConferir, listarMural, ...) e
   devolve o mesmo objeto que elas ja devolvem ao app.
   Apos cada escrita que mude uma colecao: hsTocarColecao('notas') etc.
   Push: incluir no data do FCM hsDadosPush('notas') => {colecao, versao}.
   Edicao manual na planilha: onEdit abaixo (gatilho simples; se a planilha
   for outra, instalar gatilho onEdit apontando para hsOnEditPlanilha). */
var HS_COLECOES = ['notificacoes','resumo','notas','mural','usuarios','filiais','sugestoes','reservas','folgas','divergencias','transferencias','sacolas'];
/* Ajustar: nome da aba (minusculas) -> colecao. */
var HS_ABA_COLECAO = { 'notificacoes':'notificacoes', 'notas':'notas', 'mural':'mural', 'usuarios':'usuarios', 'filiais':'filiais' };
function hsProps_() { return PropertiesService.getScriptProperties(); }
function hsVersaoColecao(colecao) { return Number(hsProps_().getProperty('hs_ver_' + colecao) || 0); }
function hsVersoes() { var v = {}; HS_COLECOES.forEach(function (c) { v[c] = hsVersaoColecao(c); }); return v; }
function hsTocarColecao(colecao) { var lock = LockService.getScriptLock(); lock.waitLock(10000); try { var nova = hsVersaoColecao(colecao) + 1; hsProps_().setProperty('hs_ver_' + colecao, String(nova)); return nova; } finally { lock.releaseLock(); } }
function hsDadosPush(colecao) { return { colecao: colecao, versao: String(hsVersaoColecao(colecao)) }; }
function hsSincronizar(dados, carregarColecao) {
  var pedidas = (dados && dados.colecoes && dados.colecoes.length) ? dados.colecoes : HS_COLECOES;
  var versoesCliente = (dados && dados.versoes) || {};
  var mudadas = {};
  pedidas.forEach(function (nome) {
    if (HS_COLECOES.indexOf(nome) < 0) return;
    var versao = hsVersaoColecao(nome);
    var doCliente = versoesCliente[nome];
    if (doCliente != null && Number(doCliente) === versao && versao > 0) return;
    mudadas[nome] = { versao: versao, dados: carregarColecao(nome, dados) };
  });
  return { ok: true, colecoes: mudadas, versoes: hsVersoes() };
}
function hsOnEditPlanilha(e) {
  try {
    var aba = e && e.range && e.range.getSheet && e.range.getSheet().getName();
    var colecao = aba && HS_ABA_COLECAO[String(aba).toLowerCase()];
    if (colecao) hsTocarColecao(colecao);
    else HS_COLECOES.forEach(function (c) { hsTocarColecao(c); });
  } catch (erro) {}
}
function onEdit(e) { hsOnEditPlanilha(e); }
