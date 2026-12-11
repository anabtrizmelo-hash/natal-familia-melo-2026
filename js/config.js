// Configuração do site.
// Depois de publicar o Apps Script (veja o README), cole aqui o endereço
// do aplicativo da Web, que termina em /exec. Enquanto estiver vazio,
// o site funciona em "modo de demonstração" e guarda as respostas só no aparelho.
window.NATAL_CONFIG = {
  scriptUrl: "https://script.google.com/macros/s/AKfycbxVgDl0VBWkxItdJgf1uapF5k0lIH5WmXlVjLnFah7A37_WWXiymWsVDON84RjO68mu6g/exec",
  // Eventos para o botão "Salvar na agenda" (horário de Brasília).
  // O horário do almoço é uma estimativa: ajuste se precisar.
  eventos: {
    jantar: { titulo: "Jantar de Natal · Família Melo", inicio: "20261224T200000", fim: "20261225T000000" },
    almoco: { titulo: "Almoço de Natal · Família Melo", inicio: "20261225T120000", fim: "20261225T160000" },
  },
  local: "Casa da Tia Mércia",
  // Brincadeiras mostradas no site. Se a aba "Gincanas" da planilha tiver
  // linhas preenchidas, o site usa a planilha no lugar desta lista.
  brincadeiras: [
    { quando: "24 de dezembro", nome: "Amigo da onça", descricao: "Cada um leva um presente para trocarmos de forma aleatória. As regras, quem é de casa já sabe…" },
    { quando: "24 de dezembro", nome: "Karaokê", descricao: "O Gustavo vai tentar levar o karaokê." },
    { quando: "25 de dezembro", nome: "Amigo chocolate", descricao: "Cada participante leva uma barra de chocolate e R$ 2." },
    { quando: "25 de dezembro", nome: "Bingo", descricao: "Cada família leva uma prenda simbólica para participar." },
    { quando: "25 de dezembro", nome: "Imagem e Ação dos Campeões", descricao: "Somente os FORTES seguirão invictos." },
  ],
};
