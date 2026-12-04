# My Hub (Android nativo)

Recriação do **My Hub** (antes React Native/Expo em `../app_myhub/mobile`) em Kotlin + Jetpack Compose,
seguindo a estrutura multi-módulo do `../template`. Sem servidor, sem login, sem rede: os dados vivem
num banco **SQLite** local (`myhub.db`, via `SQLiteOpenHelper` — sem Room, sem dependência extra).

## Módulos

```text
app/                 Application, MainActivity, AppContainer (DI manual), navegação com drawer, lembretes
core/model/          Entidades: Entry, Reserve, Movement, Task, AgendaEvent, Note, Person, Period, FinanceView…
core/data/           SQLite: MyHubDatabase (schema), contratos I*Store, Sqlite*Store, backup, IDataChanges
core/domain/         Regras puras (policy/), drafts de formulário (input/), contratos e casos de uso (contract/, usecase/)
core/designsystem/   Tema violeta, Poppins, ícones em Canvas (Glyph), componentes (HeroHeader, FormSheet, DateField…)
feature/hub          Início: saldo do mês, atalhos, tarefas em foco, próximos compromissos
feature/finance      Lançamentos (recorrência mensal/semanal), período, Análises e projeção 60 meses
feature/reserves     Reservas, histórico, entradas/saídas
feature/agenda       Calendário, compromissos recorrentes, tela de Lembretes
feature/tasks        Quadro Kanban (A fazer / Em andamento / Concluídas) e histórico
feature/notes        Notas com checklist marcável
feature/settings     Backup completo em CSV, restauração e importação das planilhas
feature/welcome      Guia da primeira execução
```

Cada feature segue o padrão do template: `state/` (UiState + Actions), `view/` (Screen), `viewmodel/`,
`component/`. Os view models só recebem casos de uso (`I*UseCase`), e os casos de uso só falam com
contratos de `core:data`.

**Atualização automática:** toda escrita num store chama `IDataChanges.notifyChanged()`; os view models
observam `IObserveChangesUseCase` e recarregam — o papel do `useLiveQuery` no app antigo.

## Regras preservadas do app legado

- Recorrência mensal no mesmo dia, encolhendo para o último dia em meses curtos; semanal nos dias marcados
  (sem marcação: dia da semana da data inicial); data final vazia = sem fim.
- Aporte de reserva é tudo ou nada, as reservas competem pela sobra na ordem da lista, e é projeção
  (não vira movimentação). Saldo da reserva vem só do histórico; retirada maior que o saldo é recusada.
- Valores em `REAL` arredondados como o `roundMoney` do JS (meio para cima).
- Tarefas sempre pessoais (`Eu`); `completedAt` acompanha o status.

## Banco e backup

As tabelas e colunas são as mesmas do app legado, e o backup completo (`Tabela;Dados`, JSON por linha
com chaves camelCase) é o mesmo formato: **um backup exportado no app antigo restaura aqui** e vice-versa.
Também importa os CSV das abas da planilha (Lançamentos, Reservas, Movimentações, Tarefas, Pessoas).
Tudo é upsert por `ID`.

## Build

Requer o JDK do Android Studio (JBR 21) e o SDK com `android-37`.

```powershell
.\gradlew.bat assembleDebug
.\gradlew.bat :core:domain:testDebugUnitTest
```

> O AGP recusa caminhos com caracteres não-ASCII no Windows (a pasta `app_finança` tem `ç`). Se o
> build falhar por isso, copie o projeto para um caminho ASCII (ex.: `C:\dev\myhub`) ou abra por lá
> no Android Studio.

## Diferenças em relação ao app RN

- Navegação por drawer (padrão do template) em vez de abas inferiores.
- Lembretes via `AlarmManager` inexato (`setAndAllowWhileIdle`), reagendados ao ligar o aparelho.
- Sem versão web (o RN rodava no navegador via SQLite WASM).
- Pessoas da casa existem no banco só para compatibilidade de backup; não há tela para elas (igual ao legado).
