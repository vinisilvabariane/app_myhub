const APP = Object.freeze({
  spreadsheetId: '1VJkkNzjyh556E8OrDeevOM_aODhPkjcVJqZoIZV1oY0',
  sheetName: 'Tarefas',
  headers: ['ID', 'Título', 'Descrição', 'Status', 'Prioridade', 'Prazo', 'Criado em', 'Concluído em']
});

function doGet() {
  setupApp();
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Minhas Tarefas')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function setupApp() {
  getSheet_();
}

function getAppData() {
  const tasks = readTasks_();
  const today = dateKey_(new Date());
  return {
    tasks: tasks,
    summary: {
      total: tasks.length,
      open: tasks.filter(task => task.status !== 'Concluída').length,
      dueToday: tasks.filter(task => task.status !== 'Concluída' && task.dueDate === today).length,
      completed: tasks.filter(task => task.status === 'Concluída').length
    }
  };
}

function saveTask(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const task = validateTask_(payload);
    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    const rowIndex = task.id ? findRowById_(values, task.id) : -1;
    const id = task.id || Utilities.getUuid();
    const previous = rowIndex > 0 ? values[rowIndex] : null;
    const row = [
      id, task.title, task.description, task.status, task.priority, task.dueDate,
      previous ? previous[6] : new Date(), task.status === 'Concluída' ? (previous && previous[7] || new Date()) : ''
    ];
    if (rowIndex > 0) sheet.getRange(rowIndex + 1, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);
    return { message: task.id ? 'Tarefa atualizada.' : 'Tarefa adicionada.' };
  } finally {
    lock.releaseLock();
  }
}

function setTaskStatus(id, status) {
  if (!['Pendente', 'Concluída'].includes(status)) throw new Error('Status inválido.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    const rowIndex = findRowById_(values, id);
    if (rowIndex < 1) throw new Error('Tarefa não encontrada. Atualize a página e tente novamente.');
    sheet.getRange(rowIndex + 1, 4).setValue(status);
    sheet.getRange(rowIndex + 1, 8).setValue(status === 'Concluída' ? new Date() : '');
    return { message: status === 'Concluída' ? 'Tarefa concluída.' : 'Tarefa reaberta.' };
  } finally {
    lock.releaseLock();
  }
}

function deleteTask(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = getSheet_();
    const rowIndex = findRowById_(sheet.getDataRange().getValues(), id);
    if (rowIndex < 1) throw new Error('Tarefa não encontrada.');
    sheet.deleteRow(rowIndex + 1);
    return { message: 'Tarefa removida.' };
  } finally {
    lock.releaseLock();
  }
}

function getSheet_() {
  const spreadsheet = SpreadsheetApp.openById(APP.spreadsheetId);
  let sheet = spreadsheet.getSheetByName(APP.sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(APP.sheetName);
    sheet.getRange(1, 1, 1, APP.headers.length).setValues([APP.headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, APP.headers.length).setBackground('#23343b').setFontColor('#ffffff').setFontWeight('bold');
    sheet.getRange('F:F').setNumberFormat('yyyy-mm-dd');
    sheet.autoResizeColumns(1, APP.headers.length);
  }
  return sheet;
}

function readTasks_() {
  const rows = getSheet_().getDataRange().getValues();
  if (rows.length < 2) return [];
  return rows.slice(1).filter(row => row[0]).map(row => ({
    id: String(row[0]), title: String(row[1] || ''), description: String(row[2] || ''),
    status: String(row[3] || 'Pendente'), priority: String(row[4] || 'Média'),
    dueDate: row[5] instanceof Date ? dateKey_(row[5]) : String(row[5] || ''),
    createdAt: row[6] instanceof Date ? dateKey_(row[6]) : String(row[6] || ''),
    completedAt: row[7] instanceof Date ? dateKey_(row[7]) : String(row[7] || '')
  })).sort((a, b) => {
    if (a.status === 'Concluída' !== (b.status === 'Concluída')) return a.status === 'Concluída' ? 1 : -1;
    return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
  });
}

function validateTask_(payload) {
  const task = payload || {};
  const title = clean_(task.title);
  const dueDate = clean_(task.dueDate);
  if (!title) throw new Error('Informe o título da tarefa.');
  if (!['Pendente', 'Concluída'].includes(clean_(task.status))) throw new Error('Selecione um status válido.');
  if (!['Alta', 'Média', 'Baixa'].includes(clean_(task.priority))) throw new Error('Selecione uma prioridade válida.');
  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new Error('Informe um prazo válido.');
  return { id: clean_(task.id), title: title, description: clean_(task.description), status: clean_(task.status), priority: clean_(task.priority), dueDate: dueDate };
}

function findRowById_(values, id) {
  return values.findIndex((row, index) => index > 0 && String(row[0]) === String(id));
}

function clean_(value) { return String(value || '').trim(); }

function dateKey_(date) { return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
