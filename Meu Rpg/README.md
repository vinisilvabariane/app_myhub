# Ascenda — RPG de evolução pessoal

Web App para Google Apps Script com persistência na planilha fornecida. O projeto cria automaticamente as abas `profile`, `attributes`, `skills`, `activities`, `missions` e `events`, sem alterar abas existentes.

## Instalação

1. Crie um projeto Apps Script em [script.google.com](https://script.google.com) e adicione `Code.gs` e `Index.html` deste diretório.
2. Salve o projeto. A planilha já está configurada no servidor, em `APP.spreadsheetId`.
3. Execute `setupApp` uma vez e autorize acesso ao Google Sheets.
4. Em **Implantar > Nova implantação > Aplicativo da Web**, escolha quem pode acessar e clique em **Implantar**.

Após editar, salve e crie uma nova versão da implantação. A tela fornece painel, práticas, obrigações, habilidades, missões e histórico. As regras de limites de XP são aplicadas no servidor, nunca apenas no navegador.
