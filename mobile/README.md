# Meu ERP Mobile

Aplicativo React Native (Expo SDK 57) com banco local SQLite. Porte das regras que rodavam nos apps Google Apps Script em `../apps/`.

Sem servidor, sem login, sem rede: os dados vivem num arquivo SQLite deste aparelho.

## Rodar

```sh
npm install
npm start
```

Leia o QR Code com o **Expo Go** (Android) ou com a câmera (iPhone). Computador e celular precisam estar na mesma rede; se a rede bloquear, use `npx expo start --tunnel`.

- Android: `npm run android`
- iOS: `npm run ios` (simulador exige macOS)

### Navegador

Inicie o Expo e o proxy com um único comando:

```sh
npm run web
```

Abra **http://localhost:8080** e mantenha o terminal aberto enquanto estiver usando o app.

A porta 8081 pertence ao Expo e não deve ser aberta diretamente no navegador.

No web o `expo-sqlite` roda um SQLite em WebAssembly que guarda o banco em `SharedArrayBuffer`. O navegador só expõe `SharedArrayBuffer` em páginas *cross-origin isolated*, o que exige `Cross-Origin-Opener-Policy` e `Cross-Origin-Embedder-Policy` na resposta do **documento HTML**. O dev server do Expo serve esse HTML por middleware próprio, que roda antes de `server.enhanceMiddleware` do `metro.config.js` — não existe ponto de injeção dentro do Expo.

Para depurar cada processo separadamente, use dois terminais:

```sh
npm run web:expo   # dev server do Expo na 8081
npm run web:proxy  # proxy na 8080, adiciona os headers
```

O WebSocket é repassado, então o fast refresh continua funcionando.

Portas configuráveis por `PROXY_PORT`, `EXPO_HOST` e `EXPO_PORT`.

O suporte a web do `expo-sqlite` é declarado **alpha** pela Expo, então trate o navegador como ambiente de conferência de layout. Em produção os headers saem do plugin `expo-router` em `app.json`.

## Estrutura

```text
app/                   Rotas (Expo Router, navegação por arquivos)
  _layout.tsx          Portão de migração + providers
  (tabs)/              Início, Finanças, Tarefas, Ajustes
  reserves.tsx         Lista de reservas
  reserve/[id].tsx     Histórico de uma reserva
  analytics.tsx        Projeção e gráficos
src/
  db/schema.ts         Tabelas Drizzle
  db/client.ts         Conexão SQLite + WAL + foreign keys
  domain/              Regras portadas do Apps Script (puras, sem I/O)
  repo/                Escritas: porte das funções servidor
  lib/                 Dinheiro, datas, CSV, arquivos, IDs
  components/          UI compartilhada e gráficos
  hooks/               View models via live query
drizzle/               Migrações geradas — não edite à mão
```

## Camadas

**`src/domain/` é puro.** Nenhum import de banco, de React ou de Expo. É onde vive a regra:

| Arquivo | Porte de |
| --- | --- |
| `domain/recurrence.ts` | `getOccurrencesForMonth_`, `getOccurrencesForPeriod_` |
| `domain/finance.ts` | `getAppData`, `buildAnalytics_`, `calculateScheduledContributionsForPeriod_`, `calculateReserveBalance_` |
| `domain/period.ts` | `normalizePeriod_` |
| `domain/validation.ts` | `validateEntry_`, `validateReserve_`, `validateMovement_` |
| `domain/tasks.ts` | `validateTask_`, resumo de `getAppData`, filtros do `Index.html` |

**`src/repo/` faz as escritas** e devolve `{ message }`, como as funções servidor devolviam. A validação acontece antes do SQL: o SQLite é persistência, não validador.

**A UI não recarrega na mão.** `useLiveQuery` reobserva as tabelas depois de cada escrita, o que substitui o `loadData()` que as telas web chamavam após cada mutação. Por isso `openDatabaseSync` usa `enableChangeListener: true`.

## Regras preservadas do Apps Script

- **Recorrência mensal** cai no mesmo dia do mês e, em meses mais curtos, ajusta para o último dia (dia 31 vira 28/29/30).
- **Recorrência semanal** cai em cada dia da semana marcado; sem marcação usa o dia da semana da data inicial.
- **Data final vazia** significa recorrência sem fim.
- **Aporte de reserva é tudo ou nada**: se o saldo livre do mês não cobre o valor inteiro, aquele mês não registra aporte — nunca parcial. As reservas competem pelo saldo na ordem da lista.
- **Aporte é projeção**, não movimentação: não aparece no histórico da reserva.
- **Saldo de reserva vem do histórico**, nunca de um campo editável. Retirada maior que o saldo é recusada.
- **A agenda mostra apenas suas tarefas.** Novas tarefas são sempre pessoais e vinculadas a `Eu`;
  registros antigos de outras pessoas continuam preservados no banco e no CSV, mas ficam fora da agenda.
- **O Kanban organiza as tarefas** em A fazer, Em andamento e Concluídas. A data continua visível
  em cada cartão; ao concluir, `completed_at` registra o momento e alimenta o Histórico.
- **Excluir um lançamento recorrente** o remove de todos os meses.

Valores monetários ficam em `REAL` e passam por `roundMoney` depois de cada operação, igual ao `roundMoney_` original — o porte fica verificável contra o código antigo e o CSV fecha.

Datas-somente são strings `YYYY-MM-DD` de ponta a ponta. Quando um `Date` é inevitável, é ancorado ao meio-dia local, para nenhum fuso empurrar a data para o dia anterior.

## Importar das planilhas

Em **Ajustes → Importar das planilhas**, escolha um CSV exportado de qualquer aba. O app identifica a aba pelo cabeçalho e aceita tanto `AAAA-MM-DD` quanto `dd/MM/aaaa` (o Sheets exporta o valor exibido) e valores como `R$ 1.234,56`.

Ordem importa: **importe Reservas antes de Movimentações** — uma movimentação sem a reserva correspondente é ignorada e contada como tal.

A importação preserva o `ID` da planilha e faz upsert, então reimportar o mesmo arquivo não duplica nada.

## Banco de dados

`expo-sqlite` com WAL e `foreign_keys = ON`. As migrações são geradas pelo Drizzle e aplicadas no `app/_layout.tsx` por `useMigrations`, que bloqueia a renderização até o schema estar pronto — nenhuma consulta encontra tabela inexistente.

Depois de mudar `src/db/schema.ts`:

```sh
npm run db:generate
```

Isso escreve um novo arquivo em `drizzle/`. Nunca edite uma migração já aplicada; gere outra.

`babel.config.js` usa `babel-plugin-inline-import` e `metro.config.js` adiciona `sql` a `sourceExts` — é o que embute os `.sql` das migrações no bundle.

## Verificação

```sh
npm run typecheck
```

## Limites

- Os dados são deste aparelho. **Desinstalar o app apaga tudo** — exporte um backup antes de trocar de celular.
- Não há sincronização entre aparelhos. Para isso seria preciso um backend (Supabase, por exemplo), com login e resolução de conflito.
- A repetição de tarefa (`Semanal`/`Mensal`) é gravada e exibida, mas não gera automaticamente a próxima ocorrência — mesmo comportamento do app Apps Script original.
