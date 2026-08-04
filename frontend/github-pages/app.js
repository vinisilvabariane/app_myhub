const config = window.PERSONAL_ERP_CONFIG || { scripts: {}, scopes: [] };
const labels = { hub: 'Visão geral', finance: 'Finanças', tasks: 'Tarefas', library: 'Acervo', rpg: 'Ascenda' };
let accessToken = '';
let tokenClient;

document.querySelectorAll('.nav button').forEach(button => button.addEventListener('click', () => show(button.dataset.view)));

function show(view) {
  document.querySelectorAll('.view').forEach(section => section.classList.toggle('active', section.id === view));
  document.querySelectorAll('.nav button').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  history.replaceState(null, '', '#' + view);
  if (view !== 'hub') loadModule(view);
}

async function loadModule(module) {
  const scriptId = config.scripts && config.scripts[module];
  const content = document.getElementById(module + '-content');
  if (!scriptId) return;
  if (!accessToken) {
    content.innerHTML = '<h2>Conecte sua conta Google</h2><p>O módulo só carrega os seus dados depois do login. Isso mantém suas planilhas privadas.</p><button class="button" onclick="connectGoogle()">Conectar Google</button>';
    return;
  }
  content.innerHTML = '<p>Carregando dados…</p>';
  try {
    const response = await fetch('https://script.googleapis.com/v1/scripts/' + encodeURIComponent(scriptId) + ':run', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ function: 'getAppData', parameters: [] })
    });
    if (!response.ok) throw new Error('A API respondeu com erro ' + response.status + '.');
    const result = await response.json();
    if (result.error) throw new Error(result.error.message || 'Não foi possível executar o módulo.');
    if (result.response && result.response.error) throw new Error(result.response.error.details?.[0]?.errorMessage || 'O módulo retornou um erro.');
    renderModule(module, result.response.result);
  } catch (error) {
    content.innerHTML = '<h2>Não foi possível conectar</h2><p>' + escapeHtml(error.message) + '</p><p>Confira o ID do script, a implantação API Executable e as permissões OAuth.</p>';
  }
}

function connectGoogle() {
  if (!config.googleClientId || config.googleClientId.startsWith('COLE_')) return alert('Preencha googleClientId em docs/config.js primeiro.');
  if (!window.google || !google.accounts) return alert('O Google Login ainda está carregando. Tente novamente em alguns segundos.');
  tokenClient = tokenClient || google.accounts.oauth2.initTokenClient({
    client_id: config.googleClientId,
    scope: (config.scopes || []).join(' '),
    callback: response => {
      if (response.error) return alert('Não foi possível concluir o login: ' + response.error);
      accessToken = response.access_token;
      const active = document.querySelector('.view.active');
      if (active && active.id !== 'hub') loadModule(active.id);
    }
  });
  tokenClient.requestAccessToken({ prompt: accessToken ? '' : 'consent' });
}

function renderModule(module, data) {
  const summary = document.getElementById(module + '-summary');
  const content = document.getElementById(module + '-content');
  const metrics = module === 'finance' ? [['Ganhos', money(data.summary.income)], ['Despesas', money(data.summary.expense)], ['Saldo', money(data.summary.balance)], ['Reservas', money(data.summary.saved)]]
    : module === 'tasks' ? [['Total', data.summary.total], ['Minha vez', data.summary.mine], ['Casa', data.summary.house], ['Vence hoje', data.summary.dueToday]]
      : module === 'library' ? [['No acervo', data.stats.total], ['Nota média', data.stats.average], ['Concluídos', data.stats.completed], ['Favoritos', data.stats.favorites]]
        : [['Nível', data.profile.level], ['XP hoje', data.summary.todayXP], ['Prática semanal', Math.round(data.summary.practiceMinutes / 60) + 'h'], ['Consistência', data.summary.consistency + '%']];
  summary.innerHTML = metrics.map(([label, value]) => '<article class="metric"><span>' + label + '</span><strong>' + escapeHtml(value) + '</strong></article>').join('');
  content.innerHTML = '<h2>' + labels[module] + ' conectado</h2><p>Dados carregados diretamente da planilha através das funções existentes do Apps Script.</p>';
}

function money(value) { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0); }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char])); }
const initialView = location.hash.slice(1); if (labels[initialView]) show(initialView);
