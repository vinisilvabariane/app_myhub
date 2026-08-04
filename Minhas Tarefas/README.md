# Tarefas da Casa — Google Apps Script

Quadro para cuidar das tarefas pessoais e dividir as tarefas compartilhadas da casa. Cada tarefa possui tipo, responsável, prioridade, prazo e repetição. O app mantém as abas existentes e cria/atualiza somente `Tarefas` e `Pessoas` na planilha configurada.

Durante a configuração, a aba padrão vazia `Página1` é removida automaticamente. Se ela contiver qualquer conteúdo, o app a preserva.

## Configuração e publicação

1. Abra [script.new](https://script.new) na conta com acesso de edição à planilha.
2. Copie `Code.gs` e crie um arquivo HTML chamado `Index` com o conteúdo de `Index.html`.
3. Salve e execute `setupApp` uma vez; autorize o acesso à planilha quando solicitado.
4. Em **Implantar → Nova implantação → App da Web**, execute como você e defina quem pode acessar.

Para alterar a planilha, troque apenas `spreadsheetId` no objeto `APP` de `Code.gs`. Depois de qualquer mudança, salve, execute `setupApp` se necessário e crie uma nova versão da implantação.

## Como usar

- Registre cada morador em **Pessoas da casa**; `Eu` já é criado automaticamente.
- Use **Pessoal** para atividades individuais e **Casa** para ações que precisam de um responsável.
- O filtro **Minha vez** mostra suas pendências; **Sem responsável** torna visível o que ainda precisa ser combinado.
