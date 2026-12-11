/**
 * Natal da Fam\u00edlia Melo 2026 \u2014 liga\u00e7\u00e3o entre o site e a planilha.
 *
 * Como usar (passo a passo completo no README do reposit\u00f3rio):
 * 1. Na planilha, abra Extens\u00f5es > Apps Script e cole este c\u00f3digo.
 * 2. Rode a fun\u00e7\u00e3o "configurarPlanilha" uma vez (cria as abas).
 * 3. Implantar > Nova implanta\u00e7\u00e3o > Aplicativo da Web
 *    (Executar como: Eu; Quem pode acessar: Qualquer pessoa).
 * 4. Copie o endere\u00e7o que termina em /exec e cole em js/config.js.
 */

const PLANILHA_ID = "1EoCKCBXUOpFTsOCB48wPq8-UZoRtmVA1PqAE7-U2z1k";
const ABA_CONVIDADOS = "Convidados";
const ABA_PRATOS = "Pratos";
const ABA_GINCANAS = "Gincanas";
const CATEGORIAS = ["Entrada", "Principal", "Sobremesa"];

const CAB_CONVIDADOS = ["Atualizado em", "Respons\u00e1vel", "Vai?", "Quantidade", "Nomes", "Pratos que vai levar", "Recado", "Quais dias"];
const CAB_PRATOS = ["Categoria", "Prato", "Escolhido por", "Escolhido em", "Sugerido por convidado?"];
const CAB_GINCANAS = ["Gincana", "Descri\u00e7\u00e3o", "Quando"];

// ------------------------------------------------------------
// Configura\u00e7\u00e3o inicial: rode uma vez pelo editor
// ------------------------------------------------------------
function configurarPlanilha() {
  const ss = planilha();
  const conv = garantirAba(ss, ABA_CONVIDADOS, CAB_CONVIDADOS);
  const pratos = garantirAba(ss, ABA_PRATOS, CAB_PRATOS);
  const ginc = garantirAba(ss, ABA_GINCANAS, CAB_GINCANAS);

  if (pratos.getLastRow() < 2) {
    const exemplo = [
      ["Entrada", "Salpic\u00e3o"], ["Entrada", "T\u00e1bua de frios"], ["Entrada", "P\u00e3o de alho"],
      ["Entrada", "Salada de maionese"], ["Entrada", "Bolinho de bacalhau"],
      ["Principal", "Peru assado"], ["Principal", "Pernil"], ["Principal", "Bacalhoada"],
      ["Principal", "Arroz \u00e0 grega"], ["Principal", "Farofa de natal"],
      ["Sobremesa", "Pav\u00ea"], ["Sobremesa", "Pudim"], ["Sobremesa", "Rabanada"],
      ["Sobremesa", "Panetone"], ["Sobremesa", "Mousse de maracuj\u00e1"],
    ].map((l) => [l[0], l[1], "", "", ""]);
    pratos.getRange(2, 1, exemplo.length, 5).setValues(exemplo);
  }
  const regra = SpreadsheetApp.newDataValidation().requireValueInList(CATEGORIAS, true).build();
  pratos.getRange("A2:A500").setDataValidation(regra);
  pratos.setColumnWidth(2, 220); pratos.setColumnWidth(3, 180);
  conv.setColumnWidth(5, 320); conv.setColumnWidth(6, 260);
  ginc.setColumnWidth(2, 360);

  // remove a aba vazia padr\u00e3o, se existir
  const padrao = ss.getSheetByName("P\u00e1gina1") || ss.getSheetByName("Sheet1");
  if (padrao && ss.getSheets().length > 3 && padrao.getLastRow() === 0) ss.deleteSheet(padrao);
}

function garantirAba(ss, nome, cabecalho) {
  let aba = ss.getSheetByName(nome);
  if (!aba) aba = ss.insertSheet(nome);
  aba.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]).setFontWeight("bold").setBackground("#f6efe0");
  aba.setFrozenRows(1);
  return aba;
}

// ------------------------------------------------------------
// Web app
// ------------------------------------------------------------
function doGet(e) {
  const acao = (e && e.parameter && e.parameter.action) || "dados";
  if (acao === "dados") return json(Object.assign({ ok: true }, dadosPublicos()));
  return json({ ok: false, erro: "A\u00e7\u00e3o desconhecida" });
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json({ ok: false, erro: "Dados inv\u00e1lidos" }); }
  if (d.action !== "confirmar") return json({ ok: false, erro: "A\u00e7\u00e3o desconhecida" });

  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) { return json({ ok: false, erro: "Muita gente respondendo agora. Tente de novo em alguns segundos." }); }
  try {
    return json(confirmar(d));
  } finally {
    lock.releaseLock();
  }
}

function confirmar(d) {
  const nome = limpar(d.responsavel, 60);
  if (!nome) return { ok: false, erro: "Escreva o seu nome." };
  const eu = normalizar(nome);
  const vai = d.vai === true;
  const nomes = vai ? (d.nomes || []).map((n) => limpar(n, 60)).filter(String) : [];
  const mensagem = limpar(d.mensagem, 300);
  // aceita o texto da op\u00e7\u00e3o escolhida no site (sem depender de acentos)
  const dias = vai ? limpar(d.dias, 40) : "";

  const ss = planilha();
  const aba = ss.getSheetByName(ABA_PRATOS);
  const linhas = lerPratos(aba);
  const porId = {};
  linhas.forEach((p) => (porId[p.id] = p));

  const desejados = {};
  (vai ? d.pratos || [] : []).forEach((id) => (desejados[String(id)] = true));
  const novos = [];
  (vai ? d.sugestoes || [] : []).slice(0, 10).forEach((s) => {
    const cat = CATEGORIAS.indexOf(s.categoria) >= 0 ? s.categoria : null;
    const n = limpar(s.nome, 50);
    if (!cat || !n) return;
    const id = idPrato(cat, n);
    if (porId[id]) desejados[id] = true;
    else if (!novos.some((x) => idPrato(x.categoria, x.nome) === id)) novos.push({ categoria: cat, nome: n });
  });

  // confere se algum prato desejado j\u00e1 \u00e9 de outra pessoa
  const conflitos = [];
  Object.keys(desejados).forEach((id) => {
    const p = porId[id];
    if (!p) conflitos.push(id.split("|")[1] || id);
    else if (p.escolhidoPor && normalizar(p.escolhidoPor) !== eu) conflitos.push(p.nome);
  });
  if (conflitos.length) return Object.assign({ ok: false, conflitos: conflitos }, dadosPublicos());

  // aplica: solta o que a pessoa desmarcou, marca o que escolheu
  const agora = new Date();
  const apagar = [];
  linhas.forEach((p) => {
    const meu = p.escolhidoPor && normalizar(p.escolhidoPor) === eu;
    if (meu && !desejados[p.id]) {
      if (p.sugerido) apagar.push(p.linha);
      else aba.getRange(p.linha, 3, 1, 2).setValues([["", ""]]);
    } else if (desejados[p.id] && !meu) {
      aba.getRange(p.linha, 3, 1, 2).setValues([[nome, agora]]);
    }
  });
  apagar.sort((a, b) => b - a).forEach((l) => aba.deleteRow(l));
  if (novos.length) {
    aba.getRange(aba.getLastRow() + 1, 1, novos.length, 5)
      .setValues(novos.map((s) => [s.categoria, s.nome, nome, agora, "sim"]));
  }

  // guarda a resposta (atualiza se a pessoa j\u00e1 tinha respondido)
  const meusPratos = lerPratos(aba).filter((p) => normalizar(p.escolhidoPor) === eu).map((p) => p.nome);
  const conv = ss.getSheetByName(ABA_CONVIDADOS);
  const linha = [agora, nome, vai ? "Sim" : "N\u00e3o", nomes.length, nomes.join(", "), meusPratos.join(", "), mensagem, dias];
  if (!conv.getRange(1, 8).getValue()) conv.getRange(1, 8).setValue("Quais dias").setFontWeight("bold").setBackground("#f6efe0");
  const valores = conv.getLastRow() > 1 ? conv.getRange(2, 2, conv.getLastRow() - 1, 1).getValues() : [];
  const idx = valores.findIndex((v) => normalizar(v[0]) === eu);
  if (idx >= 0) conv.getRange(idx + 2, 1, 1, linha.length).setValues([linha]);
  else conv.appendRow(linha);

  return Object.assign({ ok: true }, dadosPublicos());
}

// ------------------------------------------------------------
// Leitura
// ------------------------------------------------------------
function dadosPublicos() {
  const ss = planilha();
  const pratos = lerPratos(ss.getSheetByName(ABA_PRATOS)).map((p) => ({
    id: p.id, categoria: p.categoria, nome: p.nome, escolhidoPor: p.escolhidoPor,
  }));
  const g = ss.getSheetByName(ABA_GINCANAS);
  const gincanas = g && g.getLastRow() > 1
    ? g.getRange(2, 1, g.getLastRow() - 1, 3).getValues()
        .filter((l) => String(l[0]).trim())
        .map((l) => ({ nome: String(l[0]), descricao: String(l[1] || ""), quando: String(l[2] || "") }))
    : [];
  return { pratos: pratos, gincanas: gincanas };
}

function lerPratos(aba) {
  if (!aba || aba.getLastRow() < 2) return [];
  return aba.getRange(2, 1, aba.getLastRow() - 1, 5).getValues()
    .map((l, i) => ({
      linha: i + 2,
      categoria: String(l[0]).trim(),
      nome: String(l[1]).trim(),
      escolhidoPor: String(l[2]).trim(),
      sugerido: String(l[4]).trim().toLowerCase() === "sim",
    }))
    .filter((p) => p.categoria && p.nome)
    .map((p) => Object.assign(p, { id: idPrato(p.categoria, p.nome) }));
}

// ------------------------------------------------------------
// Utilidades
// ------------------------------------------------------------
function planilha() { return SpreadsheetApp.openById(PLANILHA_ID); }

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function normalizar(t) {
  return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

function idPrato(categoria, nome) { return normalizar(categoria) + "|" + normalizar(nome); }

// corta o tamanho e evita que o texto vire f\u00f3rmula na planilha
function limpar(t, max) {
  let s = String(t || "").replace(/\s+/g, " ").trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
