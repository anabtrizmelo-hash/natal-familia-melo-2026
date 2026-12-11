// Comunicação com a planilha (Google Apps Script).
// Sem endereço configurado, usa um "servidor de mentira" no próprio aparelho.
(function () {
  const CATEGORIAS = ["Entrada", "Principal", "Sobremesa"];

  function normalizar(texto) {
    return String(texto || "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase().replace(/\s+/g, " ").trim();
  }
  function idPrato(categoria, nome) {
    return normalizar(categoria) + "|" + normalizar(nome);
  }

  // ---------- Planilha de verdade ----------
  async function real(url) {
    return {
      async carregar() {
        const r = await fetch(url + "?action=dados&t=" + Date.now());
        if (!r.ok) throw new Error("Falha ao ler a planilha");
        return r.json();
      },
      async enviar(dados) {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(Object.assign({ action: "confirmar" }, dados)),
        });
        if (!r.ok) throw new Error("Falha ao enviar");
        return r.json();
      },
    };
  }

  // ---------- Demonstração (localStorage) ----------
  const CHAVE = "natal-melo-demo-v1";
  const EXEMPLO = {
    Entrada: ["Salpicão", "Tábua de frios", "Pão de alho", "Salada de maionese", "Bolinho de bacalhau"],
    Principal: ["Peru assado", "Pernil", "Bacalhoada", "Arroz à grega", "Farofa de natal"],
    Sobremesa: ["Pavê", "Pudim", "Rabanada", "Panetone", "Mousse de maracujá"],
  };
  function lerDemo() {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE));
      if (salvo) return salvo;
    } catch (e) { /* ignora */ }
    const pratos = [];
    CATEGORIAS.forEach((c) => EXEMPLO[c].forEach((n) => pratos.push({ categoria: c, nome: n, escolhidoPor: "" })));
    pratos[1].escolhidoPor = "Tia Mércia"; // um exemplo de prato já escolhido
    return { pratos, convidados: [], gincanas: [] };
  }
  function salvarDemo(db) { try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch (e) { /* ignora */ } }
  function publico(db) {
    return {
      ok: true,
      pratos: db.pratos.map((p) => ({ id: idPrato(p.categoria, p.nome), categoria: p.categoria, nome: p.nome, escolhidoPor: p.escolhidoPor })),
      gincanas: db.gincanas,
    };
  }
  function demo() {
    return {
      demo: true,
      async carregar() { await espera(500); return publico(lerDemo()); },
      async enviar(d) {
        await espera(600);
        const db = lerDemo();
        const quem = normalizar(d.responsavel);
        if (!quem) return { ok: false, erro: "Escreva o seu nome." };
        const desejados = new Set(d.vai ? d.pratos || [] : []);
        const conflitos = [];
        const novos = [];
        (d.vai ? d.sugestoes || [] : []).forEach((s) => {
          const id = idPrato(s.categoria, s.nome);
          const ja = db.pratos.find((p) => idPrato(p.categoria, p.nome) === id);
          if (ja) desejados.add(id); else novos.push(s);
        });
        desejados.forEach((id) => {
          const p = db.pratos.find((x) => idPrato(x.categoria, x.nome) === id);
          if (!p) conflitos.push(id.split("|")[1]);
          else if (p.escolhidoPor && normalizar(p.escolhidoPor) !== quem) conflitos.push(p.nome);
        });
        if (conflitos.length) return Object.assign(publico(db), { ok: false, conflitos });
        db.pratos = db.pratos.filter((p) => !(p.sugerido && normalizar(p.escolhidoPor) === quem && !desejados.has(idPrato(p.categoria, p.nome))));
        db.pratos.forEach((p) => {
          const id = idPrato(p.categoria, p.nome);
          if (normalizar(p.escolhidoPor) === quem && !desejados.has(id)) p.escolhidoPor = "";
          if (desejados.has(id)) p.escolhidoPor = d.responsavel.trim();
        });
        novos.forEach((s) => db.pratos.push({ categoria: s.categoria, nome: s.nome.trim(), escolhidoPor: d.responsavel.trim(), sugerido: true }));
        db.convidados = db.convidados.filter((c) => normalizar(c.responsavel) !== quem);
        db.convidados.push({ responsavel: d.responsavel, vai: d.vai, dias: d.dias, nomes: d.nomes, mensagem: d.mensagem });
        salvarDemo(db);
        return publico(db);
      },
    };
  }
  function espera(ms) { return new Promise((r) => setTimeout(r, ms)); }

  const url = (window.NATAL_CONFIG && window.NATAL_CONFIG.scriptUrl || "").trim();
  window.NatalAPI = {
    CATEGORIAS, normalizar, idPrato,
    criar: () => (url ? real(url) : Promise.resolve(demo())),
  };
})();
