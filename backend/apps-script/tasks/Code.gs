const APP = Object.freeze({
  spreadsheetId: '1VJkkNzjyh556E8OrDeevOM_aODhPkjcVJqZoIZV1oY0',
  tasksSheetName: 'Tarefas',
  peopleSheetName: 'Pessoas',
  taskHeaders: ['ID', 'Título', 'Descrição', 'Status', 'Prioridade', 'Prazo', 'Criado em', 'Concluído em', 'Categoria', 'Responsável', 'Repetição'],
  peopleHeaders: ['ID', 'Nome', 'Cor', 'Ativo', 'Criado em']
});

function doGet() {
  setupApp();
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Tarefas da Casa').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function setupApp() { getTasksSheet_(); getPeopleSheet_(); removeBlankDefaultSheet_(); }

function getHubUrl() { return PropertiesService.getScriptProperties().getProperty('PERSONAL_ERP_HUB_URL') || ''; }

function getAppData() {
  const tasks = readTasks_();
  const people = readPeople_();
  const today = dateKey_(new Date());
  const open = tasks.filter(t => t.status !== 'Concluída');
  return { tasks: tasks, people: people, summary: {
    total: tasks.length, mine: open.filter(t => t.assignee === 'Eu').length,
    house: open.filter(t => t.category === 'Casa').length,
    unassigned: open.filter(t => !t.assignee).length,
    dueToday: open.filter(t => t.dueDate === today).length
  }};
}

function saveTask(payload) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const task = validateTask_(payload); const sheet = getTasksSheet_();
    const values = sheet.getDataRange().getValues(); const rowIndex = task.id ? findRowById_(values, task.id) : -1;
    if (task.id && rowIndex < 1) throw new Error('Tarefa não encontrada. Atualize a página e tente novamente.');
    const id = task.id || Utilities.getUuid(); const previous = rowIndex > 0 ? values[rowIndex] : null;
    const row = [id, task.title, task.description, task.status, task.priority, task.dueDate, previous ? previous[6] : new Date(), task.status === 'Concluída' ? (previous && previous[7] || new Date()) : '', task.category, task.assignee, task.recurrence];
    if (rowIndex > 0) sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]); else sheet.appendRow(row);
    return { message: task.id ? 'Tarefa atualizada.' : 'Tarefa atribuída.' };
  } finally { lock.releaseLock(); }
}

function setTaskStatus(id, status) {
  if (!['Pendente', 'Concluída'].includes(status)) throw new Error('Status inválido.');
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sheet = getTasksSheet_(); const index = findRowById_(sheet.getDataRange().getValues(), id);
    if (index < 1) throw new Error('Tarefa não encontrada.');
    sheet.getRange(index + 1, 4, 1, 1).setValue(status); sheet.getRange(index + 1, 8, 1, 1).setValue(status === 'Concluída' ? new Date() : '');
    return { message: status === 'Concluída' ? 'Tarefa concluída.' : 'Tarefa reaberta.' };
  } finally { lock.releaseLock(); }
}

function deleteTask(id) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try { const sheet = getTasksSheet_(); const index = findRowById_(sheet.getDataRange().getValues(), id); if (index < 1) throw new Error('Tarefa não encontrada.'); sheet.deleteRow(index + 1); return { message: 'Tarefa removida.' }; } finally { lock.releaseLock(); }
}

function savePerson(payload) {
  const name = clean_(payload && payload.name); if (!name) throw new Error('Informe o nome da pessoa.');
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sheet = getPeopleSheet_(); const people = sheet.getDataRange().getValues();
    if (people.slice(1).some(row => String(row[1]).toLowerCase() === name.toLowerCase())) throw new Error('Esta pessoa já está na divisão.');
    sheet.appendRow([Utilities.getUuid(), name, clean_(payload.color) || '#52796f', 'Sim', new Date()]);
    return { message: name + ' entrou na divisão da casa.' };
  } finally { lock.releaseLock(); }
}

function getTasksSheet_() {
  const spreadsheet = SpreadsheetApp.openById(APP.spreadsheetId); let sheet = spreadsheet.getSheetByName(APP.tasksSheetName);
  if (!sheet) { sheet = spreadsheet.insertSheet(APP.tasksSheetName); sheet.getRange(1, 1, 1, APP.taskHeaders.length).setValues([APP.taskHeaders]); formatTasksSheet_(sheet); return sheet; }
  const headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0];
  APP.taskHeaders.forEach((header, index) => { if (headers[index] !== header) { if (!headers.includes(header)) sheet.getRange(1, index + 1).setValue(header); } });
  formatTasksSheet_(sheet); return sheet;
}

function getPeopleSheet_() {
  const spreadsheet = SpreadsheetApp.openById(APP.spreadsheetId); let sheet = spreadsheet.getSheetByName(APP.peopleSheetName);
  if (!sheet) { sheet = spreadsheet.insertSheet(APP.peopleSheetName); sheet.getRange(1, 1, 1, APP.peopleHeaders.length).setValues([APP.peopleHeaders]); sheet.appendRow([Utilities.getUuid(), 'Eu', '#31655d', 'Sim', new Date()]); sheet.setFrozenRows(1); sheet.getRange(1,1,1,APP.peopleHeaders.length).setBackground('#214a43').setFontColor('#ffffff').setFontWeight('bold'); }
  return sheet;
}

function removeBlankDefaultSheet_() {
  const spreadsheet = SpreadsheetApp.openById(APP.spreadsheetId);
  const defaultSheet = spreadsheet.getSheetByName('Página1');
  if (!defaultSheet || spreadsheet.getSheets().length <= 1) return;
  if (defaultSheet.getLastRow() > 0 || defaultSheet.getLastColumn() > 0) return;
  spreadsheet.deleteSheet(defaultSheet);
}

function formatTasksSheet_(sheet) { sheet.setFrozenRows(1); sheet.getRange(1, 1, 1, APP.taskHeaders.length).setBackground('#214a43').setFontColor('#ffffff').setFontWeight('bold'); sheet.getRange('F:F').setNumberFormat('yyyy-mm-dd'); }
function readTasks_() { const rows = getTasksSheet_().getDataRange().getValues(); if (rows.length < 2) return []; return rows.slice(1).filter(row => row[0]).map(row => ({ id:String(row[0]), title:String(row[1]||''), description:String(row[2]||''), status:String(row[3]||'Pendente'), priority:String(row[4]||'Média'), dueDate:dateValue_(row[5]), createdAt:dateValue_(row[6]), completedAt:dateValue_(row[7]), category:String(row[8]||'Pessoal'), assignee:String(row[9]||''), recurrence:String(row[10]||'Não repete') })).sort((a,b) => (a.status === 'Concluída') - (b.status === 'Concluída') || (a.dueDate || '9999').localeCompare(b.dueDate || '9999')); }
function readPeople_() { const rows = getPeopleSheet_().getDataRange().getValues(); return rows.slice(1).filter(row => row[0] && String(row[3]) !== 'Não').map(row => ({id:String(row[0]), name:String(row[1]), color:String(row[2]||'#52796f')})); }
function validateTask_(payload) { const t = payload || {}, title = clean_(t.title), dueDate = clean_(t.dueDate), category = clean_(t.category); let assignee = clean_(t.assignee); if (!title) throw new Error('Informe o que precisa ser feito.'); if (!['Pessoal','Casa'].includes(category)) throw new Error('Selecione o tipo de tarefa.'); if (!['Pendente','Concluída'].includes(clean_(t.status))) throw new Error('Status inválido.'); if (!['Alta','Média','Baixa'].includes(clean_(t.priority))) throw new Error('Prioridade inválida.'); if (!['Não repete','Semanal','Mensal'].includes(clean_(t.recurrence))) throw new Error('Repetição inválida.'); if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new Error('Informe um prazo válido.'); if (category === 'Pessoal') assignee = 'Eu'; if (category === 'Casa' && !assignee) throw new Error('Escolha quem ficará responsável pela tarefa da casa.'); return {id:clean_(t.id),title:title,description:clean_(t.description),status:clean_(t.status),priority:clean_(t.priority),dueDate:dueDate,category:category,assignee:assignee,recurrence:clean_(t.recurrence)}; }
function findRowById_(values,id) { return values.findIndex((row,index) => index > 0 && String(row[0]) === String(id)); }
function clean_(value) { return String(value || '').trim(); }
function dateKey_(date) { return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function dateValue_(value) { return value instanceof Date ? dateKey_(value) : String(value || ''); }
