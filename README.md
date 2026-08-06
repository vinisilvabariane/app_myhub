# Personal ERP

Sistema pessoal de finanças e tarefas. O aplicativo ativo é o **mobile React Native**, com banco SQLite local. Os apps Google Apps Script ficam no repositório como origem dos dados e alternativa web.

## Estrutura

```text
mobile/          Aplicativo React Native (Expo SDK 57) — banco SQLite local
apps/hub/        Apps Script: portal de entrada dos apps web
apps/finance/    Apps Script: ganhos, despesas, reservas e projeções
apps/tasks/      Apps Script: tarefas pessoais e da casa
apps/skills/     Convenções de desenvolvimento usadas neste repositório
```

## Qual usar

| | `mobile/` | `apps/` |
| --- | --- | --- |
| Onde os dados ficam | SQLite no aparelho | Google Sheets |
| Precisa de internet | Não | Sim |
| Sincroniza entre aparelhos | Não | Sim, via Sheets |
| Interface | Nativa, offline | Navegador |

As regras de negócio são as mesmas: `mobile/src/domain/` é o porte direto de `apps/finance/Code.gs` e `apps/tasks/Code.gs`, com os testes em `mobile/tests/domain.test.js` verificando recorrência, aporte tudo-ou-nada e projeção.

**Não há sincronização automática entre os dois.** A ponte é CSV: exporte uma aba da planilha e importe em **Ajustes → Importar das planilhas** no app. O `ID` é preservado, então reimportar não duplica.

## Mobile

```sh
cd mobile
npm install
npm start
```

Detalhes de arquitetura, camadas, regras preservadas e limites: [`mobile/README.md`](mobile/README.md).

Verificação:

```sh
cd mobile
npm run typecheck
npm test
```

## Apps Script

Cada pasta em `apps/` corresponde a **um** projeto do Apps Script e contém exatamente três arquivos:

| Arquivo | Papel |
| --- | --- |
| `Code.gs` | Acesso a dados, validação e regras de negócio |
| `Index.html` | Markup, CSS e JavaScript do navegador |
| `README.md` | Instalação e uso daquele app |

O nome `Index.html` precisa ser mantido com `I` maiúsculo: `doGet()` chama `HtmlService.createTemplateFromFile('Index')`.

### Planilhas

Cada app abre uma planilha existente por ID, definido no objeto de configuração congelado no topo de `Code.gs`:

| App | Constante | Abas |
| --- | --- | --- |
| `finance` | `FINANCE_CONFIG.SPREADSHEET_ID` | `Financeiro_Lancamentos`, `Financeiro_Reservas`, `Financeiro_Movimentacoes` |
| `tasks` | `APP.spreadsheetId` | `Tarefas`, `Pessoas` |
| `hub` | — (usa apenas propriedades do script) | — |

As abas e os cabeçalhos são criados de forma idempotente. Nenhum app apaga ou renomeia abas existentes.

### Publicar um app

1. Crie um projeto em [script.new](https://script.new) com a conta que edita a planilha.
2. Cole `Code.gs` e crie um arquivo HTML chamado `Index` com o conteúdo de `Index.html`.
3. Ajuste o ID da planilha na configuração do topo de `Code.gs`.
4. Execute a função de setup uma vez e autorize o acesso (`setupFinanceApp` em finance, `setupApp` em tasks; o hub não precisa).
5. **Implantar → Nova implantação → App da Web**, executando como você.

Depois de qualquer alteração: salvar → rodar o setup se o schema mudou → **Implantar → Gerenciar implantações → Nova versão**.

### Ligar os apps ao Hub

A navegação é feita por propriedades do script, não por URLs no código.

- No projeto do **hub**: abra o app, clique em **Configurar atalhos** e cole a URL `/exec` de finance e tasks. Fica salvo em `PERSONAL_ERP_APP_URLS`.
- Nos projetos **finance** e **tasks**: em **Configurações do projeto → Propriedades do script**, crie `PERSONAL_ERP_HUB_URL` com a URL `/exec` do hub. É o que `getHubUrl()` lê para montar o link de volta.

Sem essas propriedades os apps funcionam normalmente; só os links de navegação ficam inativos.

### Contrato cliente-servidor

Toda chamada do navegador usa `google.script.run.withSuccessHandler(...).withFailureHandler(...)`. Após uma mutação bem-sucedida o cliente recarrega tudo pelo endpoint de leitura em vez de reconciliar o DOM.

| App | Leitura | Mutações |
| --- | --- | --- |
| `hub` | `getHubData()` | `saveAppUrls(urls)` |
| `finance` | `getAppData(period)` | `saveEntry`, `deleteEntry`, `saveReserve`, `deleteReserve`, `saveReserveMovement`, `deleteReserveMovement` |
| `tasks` | `getAppData()` | `saveTask`, `setTaskStatus`, `deleteTask`, `savePerson` |
