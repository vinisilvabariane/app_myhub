# Meu Acervo — Google Apps Script

Aplicação web pessoal para registrar avaliações de filmes, séries, animes, livros e jogos. Os dados são armazenados na planilha Google definida em `Code.gs`; o app cria a aba `Avaliações` no primeiro uso, se ela ainda não existir.

## Publicar

1. Abra [script.new](https://script.new) na conta Google que guardará os dados.
2. Substitua o conteúdo de `Code.gs` pelo arquivo [Code.gs](Code.gs).
3. Crie um arquivo HTML chamado `Index` e cole nele o conteúdo de [Index.html](Index.html).
4. Clique em **Implantar → Nova implantação → App da Web**. Execute como você e deixe o acesso em **Somente eu** para manter sua lista privada. Autorize o acesso solicitado e abra a URL gerada.

> Para usar outra planilha, altere apenas `spreadsheetId` no objeto `APP` de `Code.gs`. A conta que executar o app precisa ter acesso de edição à planilha.
