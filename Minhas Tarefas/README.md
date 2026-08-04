# Minhas Tarefas — Google Apps Script

Aplicação web pessoal para organizar tarefas com prioridade, prazo, conclusão e filtros. Os dados são salvos na aba `Tarefas` da planilha Google configurada no `Code.gs`. A aba é criada automaticamente, sem modificar as abas já existentes.

## Publicar

1. Abra [script.new](https://script.new) na conta que possui acesso de edição à planilha.
2. Cole [Code.gs](Code.gs) no arquivo de script padrão.
3. Crie um arquivo HTML chamado `Index` e cole [Index.html](Index.html).
4. Clique em **Implantar → Nova implantação → App da Web**. Execute como você e escolha o acesso adequado. Autorize e abra a URL publicada.

Para trocar a planilha usada pelo app, substitua somente `spreadsheetId` no objeto `APP` em `Code.gs`.
