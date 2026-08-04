const APP = {
  // The new field is appended, so existing rows keep their original columns.
  detailHeader: 'Avaliacao detalhada',
  spreadsheetId: '1nyJs4uF_ooxIDEecBJr3Ja7cdhDYRP56xoJFRmAA2ko',
  sheetName: 'Avaliações',
  headers: ['ID', 'Tipo', 'Título', 'Nota', 'Status', 'Ano', 'Tags', 'Comentário', 'Criado em']
};

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Meu Acervo')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getHubUrl() { return PropertiesService.getScriptProperties().getProperty('PERSONAL_ERP_HUB_URL') || ''; }

function getAppData() {
  const entries = getEntries_();
  return { entries: entries, stats: buildStats_(entries) };
}

function saveEntry(data) {
  validateEntry_(data);
  const sheet = getSheet_();
  const id = data.id || Utilities.getUuid();
  const row = [
    id, clean_(data.type), clean_(data.title), Number(data.rating), clean_(data.status),
    clean_(data.year), clean_(data.tags), clean_(data.comment), new Date(), clean_(data.detail)
  ];
  const values = sheet.getDataRange().getValues();
  const position = values.findIndex((item, index) => index > 0 && item[0] === id);
  if (position > 0) {
    row[8] = values[position][8];
    sheet.getRange(position + 1, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
  return getAppData();
}

function deleteEntry(id) {
  const sheet = getSheet_();
  const values = sheet.getDataRange().getValues();
  const position = values.findIndex((row, index) => index > 0 && row[0] === id);
  if (position > 0) sheet.deleteRow(position + 1);
  return getAppData();
}

function getSheet_() {
  const spreadsheet = SpreadsheetApp.openById(APP.spreadsheetId);
  let sheet = spreadsheet.getSheetByName(APP.sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(APP.sheetName);
    sheet.getRange(1, 1, 1, APP.headers.length).setValues([APP.headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, APP.headers.length).setFontWeight('bold').setBackground('#182136').setFontColor('#ffffff');
    sheet.autoResizeColumns(1, APP.headers.length);
  }
  // Existing spreadsheets have nine columns; add the new field without moving data.
  if (sheet.getLastColumn() < 10) {
    sheet.getRange(1, 10).setValue(APP.detailHeader).setFontWeight('bold').setBackground('#182136').setFontColor('#ffffff');
  }
  return sheet;
}

function getEntries_() {
  const sheet = getSheet_();
  const rows = sheet.getDataRange().getValues();
  if (rows.length < 2) return [];
  return rows.slice(1).map(row => ({
    id: row[0], type: row[1], title: row[2], rating: Number(row[3]), status: row[4],
    year: row[5], tags: row[6], comment: row[7], createdAt: row[8] instanceof Date
      ? Utilities.formatDate(row[8], Session.getScriptTimeZone(), 'yyyy-MM-dd') : row[8],
    detail: row[9] || ''
  })).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

function buildStats_(entries) {
  const rated = entries.filter(item => item.rating > 0);
  return {
    total: entries.length,
    average: rated.length ? (rated.reduce((sum, item) => sum + item.rating, 0) / rated.length).toFixed(1) : '—',
    completed: entries.filter(item => item.status === 'Concluído').length,
    favorites: entries.filter(item => item.rating >= 9).length
  };
}

function validateEntry_(data) {
  if (!data || !clean_(data.title)) throw new Error('Informe o título da obra.');
  if (!['Filme', 'Série', 'Anime', 'Livro', 'Jogo'].includes(data.type)) throw new Error('Selecione um tipo válido.');
  if (isNaN(Number(data.rating)) || Number(data.rating) < 0 || Number(data.rating) > 10) throw new Error('A nota deve ficar entre 0 e 10.');
}

function clean_(value) {
  return String(value || '').trim();
}
