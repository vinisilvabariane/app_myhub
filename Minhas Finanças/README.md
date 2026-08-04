# Gerenciador financeiro simples — Google Apps Script

Esta versão possui quatro áreas:

- Resumo mensal;
- Ganhos únicos ou recorrentes mensalmente;
- Despesas únicas ou recorrentes mensalmente;
- Reservas com categoria, meta, saldo e histórico de entradas/retiradas.

## Instalação

1. No projeto do Apps Script, substitua todo o conteúdo de `Code.gs` pelo arquivo novo.
2. Substitua todo o conteúdo de `Index.html` pelo arquivo novo.
3. Confira que o arquivo HTML se chama exatamente `Index.html`, com `I` maiúsculo.
4. Salve o projeto.
5. Execute manualmente a função `setupFinanceApp` e aceite as permissões.
6. Em **Implantar > Gerenciar implantações**, edite a implantação.
7. Em **Versão**, selecione **Nova versão** e clique em **Implantar**.
8. Abra novamente a URL do aplicativo web.

## Abas criadas

A aplicação cria estas abas sem apagar as abas anteriores:

- `Financeiro_Lancamentos`
- `Financeiro_Reservas`
- `Financeiro_Movimentacoes`

As abas antigas `Financeiro_Transacoes` e `Financeiro_Categorias`, criadas pela primeira versão, não são apagadas automaticamente.

## Como funciona a recorrência

- Um lançamento não recorrente aparece somente no mês da data informada.
- Um lançamento recorrente aparece todos os meses a partir da data inicial.
- A data final é opcional. Sem ela, o lançamento continua aparecendo nos meses seguintes.
- Ao excluir um lançamento recorrente, ele é removido de todos os meses.

## Reservas

Ao criar uma reserva, você pode informar:

- nome;
- categoria;
- meta opcional;
- quanto já possui como saldo inicial.

Depois, use **Adicionar** e **Retirar** para registrar cada movimentação. O saldo é calculado pelo histórico e não deve ser alterado manualmente na planilha.
