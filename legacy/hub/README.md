# Hub — Google Apps Script

Portal de entrada dos aplicativos pessoais. Mostra um cartão por app e abre a URL publicada de cada um.

Este app não usa planilha. As URLs ficam na propriedade de script `PERSONAL_ERP_APP_URLS`, em JSON, então não é preciso editar código para trocar um endereço.

## Configuração e publicação

1. Crie um projeto em [script.new](https://script.new).
2. Cole `Code.gs` e crie um arquivo HTML chamado `Index` com o conteúdo de `Index.html`.
3. Salve e implante em **Implantar → Nova implantação → App da Web**, executando como você.
4. Abra o app, clique em **Configurar atalhos** e cole a URL `/exec` de cada aplicativo.

Não existe função de setup: o hub não cria nem altera planilhas.

## Link de volta nos outros apps

Para o botão de retorno aparecer em finance e tasks, copie a URL `/exec` deste hub e crie a propriedade de script `PERSONAL_ERP_HUB_URL` **em cada um daqueles projetos** (Configurações do projeto → Propriedades do script).

## Adicionar um app à lista

Inclua uma entrada em `HUB_APPS`, no topo de `Code.gs`:

```javascript
{ id: 'library', name: 'Meu Acervo', description: 'Filmes, livros e jogos.', icon: 'collection-play', tone: 'library' }
```

- `id` é a chave usada em `PERSONAL_ERP_APP_URLS`; não mude depois de configurar a URL, senão o atalho salvo é perdido.
- `icon` é um nome do [Bootstrap Icons](https://icons.getbootstrap.com/) sem o prefixo `bi-`.
- `tone` precisa ter uma regra `.app.<tone>` em `Index.html` definindo a cor do cartão. Sem ela o cartão fica com a cor padrão.

`saveAppUrls` só aceita URLs `https://` e ignora qualquer chave que não esteja em `HUB_APPS`.
