# Natal da Família Melo · 2026

Site do convite de Natal: 24 de dezembro, às 20h, na casa da Tia Mércia.

O site tem:

- página de carregamento com o selo de coração
- convite em envelope (toque no selo para abrir)
- confirmação de presença, com quantos nomes a pessoa quiser
- escolha dos pratos (entrada, principal e sobremesa): o prato escolhido fica indisponível para os outros
- aviso de que as bebidas são por conta de cada um
- gincanas (lidas da planilha)
- playlist colaborativa do Spotify

Tudo fica salvo na planilha do Google Sheets.

## Ligar o site à planilha (uma vez só, uns 5 minutos)

1. Abra a planilha:
   https://docs.google.com/spreadsheets/d/1EoCKCBXUOpFTsOCB48wPq8-UZoRtmVA1PqAE7-U2z1k/edit
2. No menu, vá em **Extensões > Apps Script**.
3. Apague o que estiver no editor e cole todo o conteúdo do arquivo [`apps-script/Codigo.gs`](apps-script/Codigo.gs). Clique em **Salvar** (ícone de disquete).
4. No topo do editor, escolha a função **configurarPlanilha** e clique em **Executar**.
   - O Google vai pedir autorização: clique em **Revisar permissões**, escolha sua conta, depois **Avançado > Acessar projeto (não seguro)** e **Permitir**. É normal: o script é seu.
   - Ao terminar, a planilha passa a ter as abas **Convidados**, **Pratos** e **Gincanas**, com uma lista de pratos de exemplo.
5. Clique em **Implantar > Nova implantação**.
   - Em "Selecione o tipo", escolha **App da Web**.
   - **Executar como:** Eu.
   - **Quem pode acessar:** Qualquer pessoa.
   - Clique em **Implantar** e copie o **URL do app da Web** (termina em `/exec`).
6. Me mande esse endereço (ou cole você mesma em `js/config.js`, no campo `scriptUrl`).

Enquanto o endereço não estiver no `config.js`, o site funciona em **modo de demonstração**: dá para testar tudo, mas as respostas ficam só no aparelho de quem testou.

> Se um dia você mudar o código do Apps Script, use **Implantar > Gerenciar implantações > Editar (lápis) > Nova versão**, para o endereço continuar o mesmo.

## Como usar a planilha

**Aba Pratos**

| Categoria | Prato | Escolhido por | Escolhido em | Sugerido por convidado? |
|---|---|---|---|---|

- Para adicionar um prato, escreva uma linha nova com a categoria (Entrada, Principal ou Sobremesa) e o nome. Deixe "Escolhido por" vazio.
- Para liberar um prato, apague o nome em "Escolhido por".
- Pratos sugeridos pelos convidados aparecem com "sim" na última coluna.

**Aba Convidados:** uma linha por pessoa que respondeu. Se ela responder de novo com o mesmo nome, a linha é atualizada (não duplica).

**Aba Gincanas:** escreva o nome, a descrição e quando vai acontecer. Aparece sozinho no site.

## Trocar de prato

O convidado preenche o formulário de novo **com o mesmo nome**. Os pratos dele já aparecem marcados; ele desmarca, marca outros e envia. Se dois convidados clicarem no mesmo prato ao mesmo tempo, só o primeiro fica com ele, e o segundo recebe um aviso para escolher outro.

## Estrutura

```
index.html            página
css/style.css         visual
js/config.js          endereço do Apps Script e dados do evento
js/api.js             conversa com a planilha (ou modo demonstração)
js/app.js             envelope, formulário e pratos
apps-script/Codigo.gs código para colar no Apps Script da planilha
assets/img/           imagens recortadas das referências
```
