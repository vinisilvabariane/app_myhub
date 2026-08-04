/**
 * Hub pessoal — ponto de entrada dos seus aplicativos.
 *
 * Depois de publicar cada app, abra o Hub, clique em "Configurar atalhos"
 * e cole a URL de implantação de cada um. As URLs ficam guardadas nas
 * propriedades deste projeto, sem precisar editar o código novamente.
 */
const HUB_APPS = Object.freeze([
  { id: 'finance', name: 'Minhas Finanças', description: 'Ganhos, despesas, reservas e projeções.', icon: 'wallet2', tone: 'money' },
  { id: 'tasks', name: 'Minhas Tarefas', description: 'Pendências, rotina da casa e combinados.', icon: 'check2-square', tone: 'tasks' },
  { id: 'library', name: 'Meu Acervo', description: 'Filmes, livros, jogos e memórias culturais.', icon: 'collection-play', tone: 'library' },
  { id: 'rpg', name: 'Ascenda', description: 'Práticas, habilidades, missões e evolução.', icon: 'stars', tone: 'rpg' }
]);

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Meu Hub')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getHubData() {
  const urls = JSON.parse(PropertiesService.getScriptProperties().getProperty('PERSONAL_ERP_APP_URLS') || '{}');
  return { apps: HUB_APPS.map(function(app) { return Object.assign({}, app, { url: urls[app.id] || '' }); }) };
}

function saveAppUrls(urls) {
  const safeUrls = {};
  HUB_APPS.forEach(function(app) {
    const value = String((urls || {})[app.id] || '').trim();
    if (value && !/^https:\/\//i.test(value)) throw new Error('Use uma URL https válida para ' + app.name + '.');
    safeUrls[app.id] = value;
  });
  PropertiesService.getScriptProperties().setProperty('PERSONAL_ERP_APP_URLS', JSON.stringify(safeUrls));
  return getHubData();
}
