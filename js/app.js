(function () {
  const { CATEGORIAS, normalizar, idPrato } = window.NatalAPI;
  const $ = (s) => document.querySelector(s);
  const LEMBRAR = "natal-melo-resposta";
  const ROTULOS = { Entrada: "Entradas", Principal: "Pratos principais", Sobremesa: "Sobremesas" };

  const estado = {
    api: null,
    pratos: [],
    selecionados: new Set(),
    sugestoes: [], // {categoria, nome}
    primeiroNomeEditado: false,
    rascunho: {}, // texto digitado nas sugestões, por categoria
  };

  // ---------------- Carregamento ----------------
  const inicio = Date.now();
  const imagensProntas = new Promise((r) => (document.readyState === "complete" ? r() : window.addEventListener("load", r)));
  function esconderCarregamento() {
    const falta = Math.max(0, 1200 - (Date.now() - inicio));
    setTimeout(() => $("#carregando").classList.add("sumir"), falta);
  }

  // ---------------- Menu ----------------
  (function menu() {
    const nav = $("#menu");
    if (!nav || !("IntersectionObserver" in window)) { if (nav) nav.classList.add("visivel"); return; }
    const obsConvite = new IntersectionObserver(([e]) => nav.classList.toggle("visivel", !e.isIntersecting), { threshold: 0.05 });
    obsConvite.observe($("#convite"));
    const links = [...nav.querySelectorAll("a")];
    const obsSecoes = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("ativo", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) obsSecoes.observe(s); });
    ["como", "presepio"].forEach((id) => {
      const s = document.getElementById(id);
      if (s) new IntersectionObserver(([e]) => { if (e.isIntersecting) links.forEach((a) => a.classList.remove("ativo")); }, { rootMargin: "-45% 0px -50% 0px" }).observe(s);
    });
  })();

  // ---------------- Nomes ----------------
  const lista = $("#listaNomes");
  function addNome(valor, foco) {
    const li = document.createElement("li");
    const input = document.createElement("input");
    input.type = "text"; input.maxLength = 60; input.placeholder = "Nome"; input.value = valor || "";
    input.setAttribute("aria-label", "Nome de quem vai");
    const btn = document.createElement("button");
    btn.type = "button"; btn.textContent = "×"; btn.setAttribute("aria-label", "Remover");
    btn.addEventListener("click", () => { if (lista.children.length > 1) li.remove(); else input.value = ""; });
    if (!lista.children.length) input.addEventListener("input", () => (estado.primeiroNomeEditado = true));
    li.append(input, btn); lista.append(li);
    if (foco) input.focus();
  }
  $("#addNome").addEventListener("click", () => addNome("", true));
  function nomes() { return [...lista.querySelectorAll("input")].map((i) => i.value.trim()).filter(Boolean); }

  // ---------------- Vai / não vai ----------------
  function diasValor() { const r = document.querySelector('input[name="dias"]:checked'); return r ? r.value : ""; }
  function vaiValor() { const r = document.querySelector('input[name="vai"]:checked'); return r ? r.value : ""; }
  document.querySelectorAll('input[name="vai"]').forEach((r) => r.addEventListener("change", () => {
    $("#blocoSim").hidden = vaiValor() !== "sim";
  }));

  // ---------------- Responsável ----------------
  const resp = $("#responsavel");
  let timer;
  resp.addEventListener("input", () => {
    const primeiro = lista.querySelector("input");
    if (primeiro && !estado.primeiroNomeEditado) primeiro.value = resp.value;
    clearTimeout(timer); timer = setTimeout(atualizarDonos, 300);
  });
  function atualizarDonos() {
    const eu = normalizar(resp.value);
    estado.pratos.forEach((p) => {
      const dono = normalizar(p.escolhidoPor);
      if (dono && eu && dono === eu) estado.selecionados.add(p.id);
      else if (dono && dono !== eu) estado.selecionados.delete(p.id);
    });
    desenharPratos();
  }

  // ---------------- Pratos ----------------
  function desenharPratos() {
    const box = $("#pratos");
    const eu = normalizar(resp.value);
    const cats = CATEGORIAS.concat([...new Set(estado.pratos.map((p) => p.categoria))].filter((c) => !CATEGORIAS.includes(c)));
    box.innerHTML = "";
    cats.forEach((cat) => {
      const doGrupo = estado.pratos.filter((p) => p.categoria === cat);
      const grupo = document.createElement("div"); grupo.className = "grupo";
      const h = document.createElement("h3"); h.textContent = ROTULOS[cat] || cat; grupo.append(h);
      const ul = document.createElement("ul");
      doGrupo.forEach((p) => {
        const dono = p.escolhidoPor && normalizar(p.escolhidoPor) !== eu ? p.escolhidoPor : "";
        ul.append(itemPrato(p.nome, p.id, estado.selecionados.has(p.id), dono, false));
      });
      estado.sugestoes.filter((s) => s.categoria === cat).forEach((s) => {
        ul.append(itemPrato(s.nome + " (sugestão)", "novo:" + idPrato(s.categoria, s.nome), true, "", true));
      });
      if (!ul.children.length) { const li = document.createElement("li"); li.className = "ajuda"; li.textContent = "Nenhum prato ainda."; ul.append(li); }
      grupo.append(ul);
      // sugerir
      const f = document.createElement("div"); f.className = "sugerir";
      const inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 50; inp.placeholder = "Sugerir outro prato";
      inp.value = estado.rascunho[cat] || "";
      inp.addEventListener("input", () => (estado.rascunho[cat] = inp.value));
      inp.setAttribute("aria-label", "Sugerir " + (ROTULOS[cat] || cat).toLowerCase());
      const b = document.createElement("button"); b.type = "button"; b.textContent = "+";
      b.setAttribute("aria-label", "Adicionar sugestão");
      const add = () => sugerir(cat, inp.value);
      b.addEventListener("click", add);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
      f.append(inp, b); grupo.append(f);
      if (cat === "Sobremesa" || CATEGORIAS.includes(cat) || doGrupo.length) box.append(grupo);
    });
  }
  function itemPrato(nome, id, marcado, dono, novo) {
    const li = document.createElement("li");
    const label = document.createElement("label");
    label.className = "prato" + (dono ? " ocupado" : "") + (novo ? " novo" : "");
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = marcado && !dono; cb.disabled = !!dono;
    const span = document.createElement("span");
    const n = document.createElement("span"); n.className = "nome"; n.textContent = nome;
    span.append(n);
    if (dono) { const q = document.createElement("small"); q.className = "quem"; q.textContent = "vai com " + dono; span.append(q); }
    cb.addEventListener("change", () => {
      if (novo) {
        const chave = id.slice(5);
        estado.sugestoes = estado.sugestoes.filter((s) => idPrato(s.categoria, s.nome) !== chave);
        desenharPratos();
      } else if (cb.checked) estado.selecionados.add(id); else estado.selecionados.delete(id);
    });
    label.append(cb, span); li.append(label);
    return li;
  }
  function sugerir(cat, texto) {
    const nome = texto.trim().replace(/\s+/g, " ");
    if (!nome) return;
    const id = idPrato(cat, nome);
    const existe = estado.pratos.find((p) => p.id === id);
    if (existe) {
      const dono = existe.escolhidoPor && normalizar(existe.escolhidoPor) !== normalizar(resp.value);
      if (dono) return mostrarAviso(`"${existe.nome}" já vai com ${existe.escolhidoPor}.`);
      estado.selecionados.add(id);
      estado.rascunho[cat] = "";
    } else if (!estado.sugestoes.some((s) => idPrato(s.categoria, s.nome) === id)) {
      estado.rascunho[cat] = "";
      estado.sugestoes.push({ categoria: cat, nome: nome.charAt(0).toUpperCase() + nome.slice(1) });
    }
    esconderAviso();
    desenharPratos();
  }

  function receberPratos(dados) {
    estado.pratos = (dados.pratos || []).map((p) => Object.assign({}, p, { id: p.id || idPrato(p.categoria, p.nome) }));
    // tira da seleção o que não existe mais
    const ids = new Set(estado.pratos.map((p) => p.id));
    [...estado.selecionados].forEach((id) => { if (!ids.has(id)) estado.selecionados.delete(id); });
    atualizarDonos();
  }

  // ---------------- Gincanas ----------------
  function desenharGincanas(lista) {
    if (!lista || !lista.length) lista = window.NATAL_CONFIG.brincadeiras || [];
    if (!lista.length) return;
    const ul = $("#listaGincanas"); ul.innerHTML = "";
    let diaAtual = null;
    lista.forEach((g) => {
      const dia = (g.quando || "").trim();
      if (dia && dia !== diaAtual) {
        const d = document.createElement("li"); d.className = "dia"; d.textContent = dia; ul.append(d);
        diaAtual = dia;
      }
      const li = document.createElement("li");
      const s = document.createElement("strong"); s.textContent = g.nome; li.append(s);
      if (g.descricao) { const p = document.createElement("p"); p.textContent = g.descricao; li.append(p); }
      ul.append(li);
    });
  }
  desenharGincanas([]);

  // ---------------- Aviso ----------------
  function mostrarAviso(t, ok) { const a = $("#aviso"); a.textContent = t; a.className = "aviso" + (ok ? " ok" : ""); a.hidden = false; }
  function esconderAviso() { $("#aviso").hidden = true; }

  // ---------------- Enviar ----------------
  $("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    esconderAviso();
    const responsavel = resp.value.trim();
    const vai = vaiValor();
    if (!responsavel) { resp.focus(); return mostrarAviso("Escreva o seu nome."); }
    if (!vai) return mostrarAviso("Conta pra gente: você vai?");
    const listaNomes = nomes();
    const dias = diasValor();
    if (vai === "sim" && !dias) return mostrarAviso("Conta pra gente: você vai no jantar do dia 24, no almoço do dia 25 ou nos dois?");
    if (vai === "sim" && !listaNomes.length) return mostrarAviso("Coloque o nome de pelo menos uma pessoa que vai.");
    const dados = {
      responsavel,
      vai: vai === "sim",
      dias: vai === "sim" ? dias : "",
      nomes: vai === "sim" ? listaNomes : [],
      pratos: vai === "sim" ? [...estado.selecionados] : [],
      sugestoes: vai === "sim" ? estado.sugestoes : [],
      mensagem: $("#mensagem").value.trim(),
    };
    const btn = $("#enviar"); btn.disabled = true; btn.textContent = "Enviando…";
    try {
      const r = await estado.api.enviar(dados);
      if (r.pratos) { estado.sugestoes = r.ok ? [] : estado.sugestoes; receberPratos(r); }
      if (!r.ok) {
        if (r.conflitos && r.conflitos.length) {
          estado.sugestoes = estado.sugestoes.filter((s) => !r.conflitos.some((c) => normalizar(c) === normalizar(s.nome)));
          desenharPratos();
          mostrarAviso("Ops! Alguém acabou de escolher: " + r.conflitos.join(", ") + ". Escolha outro prato e envie de novo.");
        } else mostrarAviso(r.erro || "Não deu para enviar. Tente de novo.");
        return;
      }
      try { localStorage.setItem(LEMBRAR, JSON.stringify({ responsavel, vai, dias: dados.dias, nomes: listaNomes, mensagem: dados.mensagem })); } catch (err) { /* ignora */ }
      mostrarObrigado(dados);
    } catch (err) {
      mostrarAviso("Não deu para enviar agora. Verifique a internet e tente de novo.");
    } finally {
      btn.disabled = false; btn.textContent = "Enviar resposta";
    }
  });

  function mostrarObrigado(d) {
    $("#form").hidden = true; $("#obrigado").hidden = false;
    const meus = estado.pratos.filter((p) => normalizar(p.escolhidoPor) === normalizar(d.responsavel)).map((p) => p.nome);
    if (d.vai) {
      $("#obrigadoTitulo").textContent = "Oba, te esperamos!";
      const quando = { "Só no jantar do dia 24": "no jantar do dia 24", "Só no almoço do dia 25": "no almoço do dia 25", "Nos dois": "no jantar do dia 24 e no almoço do dia 25" }[d.dias];
      $("#obrigadoTexto").textContent =
        (quando ? `Esperamos vocês ${quando}. ` : "") +
        (d.nomes.length > 1 ? `Confirmamos ${d.nomes.length} pessoas: ${d.nomes.join(", ")}. ` : `Presença de ${d.nomes[0]} confirmada. `) +
        (meus.length ? `Na ceia, vocês levam: ${meus.join(", ")}.` : "Ainda não escolheram prato. Dá para voltar e escolher quando quiser.");
      desenharAgenda(d.dias);
    } else {
      $("#obrigadoTitulo").textContent = "Que pena!";
      $("#obrigadoTexto").textContent = "Vamos sentir sua falta. Se mudar de ideia, é só responder de novo com o mesmo nome.";
      desenharAgenda("");
    }
    $("#confirmar").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("#editar").addEventListener("click", () => { $("#obrigado").hidden = true; $("#form").hidden = false; atualizarDonos(); });

  // ---------------- Agenda (muda conforme os dias escolhidos) ----------------
  function linkAgenda(ev) {
    const cfg = window.NATAL_CONFIG;
    return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent(ev.titulo) + "&dates=" + ev.inicio + "/" + ev.fim +
      "&ctz=America/Sao_Paulo&location=" + encodeURIComponent(cfg.local);
  }
  function desenharAgenda(dias) {
    const box = $("#agenda"); box.innerHTML = "";
    const ev = window.NATAL_CONFIG.eventos;
    const lista = dias === "Só no jantar do dia 24" ? [["Salvar o jantar na agenda", ev.jantar]]
      : dias === "Só no almoço do dia 25" ? [["Salvar o almoço na agenda", ev.almoco]]
      : dias === "Nos dois" ? [["Salvar o jantar do dia 24", ev.jantar], ["Salvar o almoço do dia 25", ev.almoco]]
      : [];
    lista.forEach(([texto, e]) => {
      const a = document.createElement("a");
      a.className = "botao-linha"; a.target = "_blank"; a.rel = "noopener";
      a.textContent = texto; a.href = linkAgenda(e);
      box.append(a);
    });
    box.hidden = !lista.length;
  }

  // ---------------- Lembrar resposta anterior ----------------
  let lembrado = null;
  try { lembrado = JSON.parse(localStorage.getItem(LEMBRAR)); } catch (e) { /* ignora */ }
  if (lembrado && lembrado.responsavel) {
    resp.value = lembrado.responsavel;
    const r = document.querySelector(`input[name="vai"][value="${lembrado.vai}"]`);
    if (r) { r.checked = true; $("#blocoSim").hidden = lembrado.vai !== "sim"; }
    const rd = lembrado.dias && [...document.querySelectorAll('input[name="dias"]')].find((x) => x.value === lembrado.dias);
    if (rd) rd.checked = true;
    (lembrado.nomes && lembrado.nomes.length ? lembrado.nomes : [lembrado.responsavel]).forEach((n) => addNome(n));
    estado.primeiroNomeEditado = true;
    $("#mensagem").value = lembrado.mensagem || "";
  } else addNome("");

  // ---------------- Início ----------------
  (async function iniciar() {
    let dadosOk = false;
    try {
      estado.api = await window.NatalAPI.criar();
      if (estado.api.demo) $("#demo").hidden = false;
      const dados = await Promise.race([estado.api.carregar(), new Promise((_, rej) => setTimeout(() => rej(new Error("tempo")), 12000))]);
      receberPratos(dados);
      desenharGincanas(dados.gincanas);
      dadosOk = true;
    } catch (e) {
      $("#pratos").innerHTML = '<p class="ajuda">Não consegui carregar os pratos agora. Recarregue a página em instantes.</p>';
    }
    await Promise.race([imagensProntas, new Promise((r) => setTimeout(r, 4000))]);
    esconderCarregamento();
    return dadosOk;
  })();
})();
