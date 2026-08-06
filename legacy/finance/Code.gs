const FINANCE_CONFIG = Object.freeze({
  SPREADSHEET_ID: '1r7PHfvrJEnXZgguFJsVb1YJlyN-nD86CjsnIdbb2jVc',
  ENTRIES_SHEET: 'Financeiro_Lancamentos',
  RESERVES_SHEET: 'Financeiro_Reservas',
  MOVEMENTS_SHEET: 'Financeiro_Movimentacoes',
  ENTRY_HEADERS: [
    'ID',
    'Tipo',
    'Descricao',
    'Categoria',
    'Valor',
    'DataInicio',
    'Recorrente',
    'DataFim',
    'Observacao',
    'CriadoEm',
    'AtualizadoEm',
    'FrequenciaRecorrencia',
    'DiasSemana'
  ],
  RESERVE_HEADERS: [
    'ID',
    'Nome',
    'Categoria',
    'Meta',
    'CriadoEm',
    'AtualizadoEm',
    'AporteMensal'
  ],
  MOVEMENT_HEADERS: [
    'ID',
    'ReservaID',
    'Data',
    'Tipo',
    'Valor',
    'Observacao',
    'CriadoEm'
  ]
});

function doGet() {
  ensureFinanceStructure_();

  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Minhas Finanças')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** URL do Hub publicada. Defina em Propriedades do script como PERSONAL_ERP_HUB_URL. */
function getHubUrl() {
  return PropertiesService.getScriptProperties().getProperty('PERSONAL_ERP_HUB_URL') || '';
}

/**
 * Execute esta função manualmente uma vez para criar as abas e autorizar o acesso.
 */
function setupFinanceApp() {
  ensureFinanceStructure_();
  return 'Estrutura financeira criada com sucesso.';
}

function getAppData(period) {
  ensureFinanceStructure_();

  const selectedPeriod = normalizePeriod_(period);
  const selectedMonth = selectedPeriod.startDate.substring(0, 7);
  const allEntries = readEntries_();
  const monthEntries = allEntries
    .reduce(function (occurrences, entry) {
      return occurrences.concat(getOccurrencesForPeriod_(entry, selectedPeriod.startDate, selectedPeriod.endDate));
    }, [])
    .sort(sortEntries_);

  const allMovements = readMovements_();
  const reserves = readReserves_().map(function (reserve) {
    const reserveMovements = allMovements
      .filter(function (movement) {
        return movement.reserveId === reserve.id;
      })
      .sort(function (a, b) {
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      });

    const balance = calculateReserveBalance_(reserveMovements);
    return Object.assign({}, reserve, {
      balance: balance,
      progress: reserve.goal > 0 ? Math.min((balance / reserve.goal) * 100, 100) : 0,
      movements: reserveMovements
    });
  });

  const incomeEntries = monthEntries.filter(function (entry) {
    return entry.type === 'Receita';
  });
  const expenseEntries = monthEntries.filter(function (entry) {
    return entry.type === 'Despesa';
  });

  const monthlyIncome = sumValues_(incomeEntries);
  const monthlyExpense = sumValues_(expenseEntries);
  const scheduledContributions = calculateScheduledContributionsForPeriod_(
    allEntries,
    reserves,
    selectedPeriod.startDate,
    selectedPeriod.endDate
  );
  const totalSaved = reserves.reduce(function (sum, reserve) {
    return sum + reserve.balance;
  }, 0);

  return {
    month: selectedMonth,
    period: selectedPeriod,
    summary: {
      income: monthlyIncome,
      expense: monthlyExpense,
      contributions: scheduledContributions,
      balance: roundMoney_(monthlyIncome - monthlyExpense - scheduledContributions),
      saved: totalSaved
    },
    incomeEntries: incomeEntries,
    expenseEntries: expenseEntries,
    reserves: reserves,
    analytics: buildAnalytics_(allEntries, incomeEntries, expenseEntries, selectedMonth, reserves),
    categories: {
      income: uniqueCategories_(allEntries, 'Receita'),
      expense: uniqueCategories_(allEntries, 'Despesa'),
      reserve: uniqueReserveCategories_(reserves)
    }
  };
}

function normalizePeriod_(period) {
  // Mantém compatibilidade com a chamada antiga, que enviava apenas "AAAA-MM".
  if (typeof period === 'string' && isValidMonth_(period)) {
    return {
      mode: 'month',
      startDate: period + '-01',
      endDate: getLastDateOfMonth_(period),
      label: period
    };
  }

  const value = period || {};
  const month = isValidMonth_(value.month) ? value.month : getCurrentMonth_();

  // Os intervalos prontos usam o mes escolhido como inicio.
  if (value.mode === 'range') {
    const months = [1, 3, 6, 12].indexOf(Number(value.months)) !== -1
      ? Number(value.months)
      : 1;
    const lastMonth = addMonths_(month, months - 1);
    return {
      mode: 'range',
      months: months,
      startDate: month + '-01',
      endDate: getLastDateOfMonth_(lastMonth),
      label: month + ' / ' + months + ' meses'
    };
  }

  const startDate = String(value.startDate || '').trim();
  const endDate = String(value.endDate || '').trim();
  if (value.mode === 'custom' && isValidIsoDate_(startDate) && isValidIsoDate_(endDate) && startDate <= endDate) {
    return { mode: 'custom', startDate: startDate, endDate: endDate, label: startDate + ' a ' + endDate };
  }

  return { mode: 'month', startDate: month + '-01', endDate: getLastDateOfMonth_(month), label: month };
}

function getLastDateOfMonth_(month) {
  const parts = month.split('-').map(Number);
  const lastDay = new Date(parts[0], parts[1], 0).getDate();
  return month + '-' + String(lastDay).padStart(2, '0');
}

function buildAnalytics_(allEntries, incomeEntries, expenseEntries, selectedMonth, reserves) {
  let accumulated = 0;
  let totalReserveBalance = reserves.reduce(function (sum, reserve) { return sum + reserve.balance; }, 0);
  const projection = [];

  for (let offset = 0; offset < 60; offset += 1) {
    const month = addMonths_(selectedMonth, offset);
    const occurrences = allEntries.reduce(function (result, entry) {
      return result.concat(getOccurrencesForMonth_(entry, month));
    }, []);
    const income = sumValues_(occurrences.filter(function (entry) { return entry.type === 'Receita'; }));
    const expense = sumValues_(occurrences.filter(function (entry) { return entry.type === 'Despesa'; }));
    const net = roundMoney_(income - expense);
    let available = Math.max(net, 0);
    const contributions = reserves.reduce(function (sum, reserve) {
      // O aporte programado so acontece por inteiro. Se o saldo livre do mes
      // nao comportar o valor da reserva, nao registra aporte parcial.
      const contribution = available >= reserve.monthlyContribution
        ? reserve.monthlyContribution
        : 0;
      available = roundMoney_(available - contribution);
      return roundMoney_(sum + contribution);
    }, 0);
    const netAfterContributions = roundMoney_(net - contributions);
    accumulated = roundMoney_(accumulated + netAfterContributions);
    totalReserveBalance = roundMoney_(totalReserveBalance + contributions);
    projection.push({
      month: month,
      income: income,
      expense: expense,
      net: net,
      contributions: contributions,
      netAfterContributions: netAfterContributions,
      accumulated: accumulated,
      reserveBalance: totalReserveBalance
    });
  }

  return {
    incomeByCategory: sumByCategory_(incomeEntries),
    expenseByCategory: sumByCategory_(expenseEntries),
    projection: projection,
    scheduledMonthlyContributions: roundMoney_(reserves.reduce(function (sum, reserve) { return sum + reserve.monthlyContribution; }, 0))
  };
}

function sumByCategory_(entries) {
  const totals = {};
  entries.forEach(function (entry) {
    const category = entry.category || 'Sem categoria';
    totals[category] = roundMoney_((totals[category] || 0) + entry.value);
  });
  return Object.keys(totals)
    .map(function (category) { return { category: category, value: totals[category] }; })
    .sort(function (a, b) { return b.value - a.value; });
}

function addMonths_(month, offset) {
  const parts = month.split('-').map(Number);
  const date = new Date(parts[0], parts[1] - 1 + offset, 1, 12, 0, 0);
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}

function saveEntry(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    ensureFinanceStructure_();
    const entry = validateEntry_(payload || {});
    const sheet = getSpreadsheet_().getSheetByName(FINANCE_CONFIG.ENTRIES_SHEET);
    const now = new Date();

    if (entry.id) {
      const row = findRowById_(sheet, entry.id);
      if (!row) {
        throw new Error('Lançamento não encontrado para edição.');
      }

      const createdAt = sheet.getRange(row, 10).getValue() || now;
      sheet.getRange(row, 1, 1, FINANCE_CONFIG.ENTRY_HEADERS.length).setValues([[
        entry.id,
        entry.type,
        entry.description,
        entry.category,
        entry.value,
        parseIsoDate_(entry.startDate),
        entry.recurring,
        entry.endDate ? parseIsoDate_(entry.endDate) : '',
        entry.notes,
        createdAt,
        now,
        entry.recurrenceFrequency,
        entry.weekdays.join(',')
      ]]);
    } else {
      entry.id = Utilities.getUuid();
      sheet.appendRow([
        entry.id,
        entry.type,
        entry.description,
        entry.category,
        entry.value,
        parseIsoDate_(entry.startDate),
        entry.recurring,
        entry.endDate ? parseIsoDate_(entry.endDate) : '',
        entry.notes,
        now,
        now,
        entry.recurrenceFrequency,
        entry.weekdays.join(',')
      ]);
    }

    formatEntriesSheet_(sheet);
    return {
      success: true,
      message: entry.type === 'Receita'
        ? 'Ganho salvo com sucesso.'
        : 'Despesa salva com sucesso.'
    };
  } finally {
    lock.releaseLock();
  }
}

function deleteEntry(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    ensureFinanceStructure_();
    const sheet = getSpreadsheet_().getSheetByName(FINANCE_CONFIG.ENTRIES_SHEET);
    const row = findRowById_(sheet, String(id || ''));

    if (!row) {
      throw new Error('Lançamento não encontrado.');
    }

    sheet.deleteRow(row);
    return { success: true, message: 'Lançamento excluído.' };
  } finally {
    lock.releaseLock();
  }
}

function saveReserve(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    ensureFinanceStructure_();
    const reserve = validateReserve_(payload || {});
    const spreadsheet = getSpreadsheet_();
    const sheet = spreadsheet.getSheetByName(FINANCE_CONFIG.RESERVES_SHEET);
    const now = new Date();
    const isNew = !reserve.id;

    if (reserve.id) {
      const row = findRowById_(sheet, reserve.id);
      if (!row) {
        throw new Error('Reserva não encontrada para edição.');
      }

      const createdAt = sheet.getRange(row, 5).getValue() || now;
      sheet.getRange(row, 1, 1, FINANCE_CONFIG.RESERVE_HEADERS.length).setValues([[
        reserve.id,
        reserve.name,
        reserve.category,
        reserve.goal,
        createdAt,
        now,
        reserve.monthlyContribution
      ]]);
    } else {
      reserve.id = Utilities.getUuid();
      sheet.appendRow([
        reserve.id,
        reserve.name,
        reserve.category,
        reserve.goal,
        now,
        now,
        reserve.monthlyContribution
      ]);
    }

    if (isNew && reserve.initialBalance > 0) {
      appendMovement_({
        reserveId: reserve.id,
        date: reserve.initialDate,
        type: 'Entrada',
        value: reserve.initialBalance,
        notes: 'Saldo inicial'
      });
    }

    formatReservesSheet_(sheet);
    return { success: true, message: 'Reserva salva com sucesso.' };
  } finally {
    lock.releaseLock();
  }
}

function deleteReserve(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    ensureFinanceStructure_();
    const spreadsheet = getSpreadsheet_();
    const reserveSheet = spreadsheet.getSheetByName(FINANCE_CONFIG.RESERVES_SHEET);
    const movementSheet = spreadsheet.getSheetByName(FINANCE_CONFIG.MOVEMENTS_SHEET);
    const reserveId = String(id || '').trim();
    const reserveRow = findRowById_(reserveSheet, reserveId);

    if (!reserveRow) {
      throw new Error('Reserva não encontrada.');
    }

    const lastRow = movementSheet.getLastRow();
    if (lastRow > 1) {
      const ids = movementSheet.getRange(2, 2, lastRow - 1, 1).getDisplayValues();
      for (let index = ids.length - 1; index >= 0; index -= 1) {
        if (ids[index][0] === reserveId) {
          movementSheet.deleteRow(index + 2);
        }
      }
    }

    reserveSheet.deleteRow(reserveRow);
    return { success: true, message: 'Reserva e suas movimentações foram excluídas.' };
  } finally {
    lock.releaseLock();
  }
}

function saveReserveMovement(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    ensureFinanceStructure_();
    const movement = validateMovement_(payload || {});
    const reserve = readReserves_().find(function (item) {
      return item.id === movement.reserveId;
    });

    if (!reserve) {
      throw new Error('Reserva não encontrada.');
    }

    if (movement.type === 'Saída') {
      const currentBalance = calculateReserveBalance_(
        readMovements_().filter(function (item) {
          return item.reserveId === movement.reserveId;
        })
      );

      if (movement.value > currentBalance) {
        throw new Error('A retirada não pode ser maior que o saldo atual da reserva.');
      }
    }

    appendMovement_(movement);
    return {
      success: true,
      message: movement.type === 'Entrada'
        ? 'Valor adicionado à reserva.'
        : 'Valor retirado da reserva.'
    };
  } finally {
    lock.releaseLock();
  }
}

function deleteReserveMovement(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    ensureFinanceStructure_();
    const sheet = getSpreadsheet_().getSheetByName(FINANCE_CONFIG.MOVEMENTS_SHEET);
    const row = findRowById_(sheet, String(id || ''));

    if (!row) {
      throw new Error('Movimentação não encontrada.');
    }

    sheet.deleteRow(row);
    return { success: true, message: 'Movimentação excluída.' };
  } finally {
    lock.releaseLock();
  }
}

function appendMovement_(movement) {
  const sheet = getSpreadsheet_().getSheetByName(FINANCE_CONFIG.MOVEMENTS_SHEET);
  const now = new Date();

  sheet.appendRow([
    Utilities.getUuid(),
    movement.reserveId,
    parseIsoDate_(movement.date),
    movement.type,
    movement.value,
    movement.notes || '',
    now
  ]);

  formatMovementsSheet_(sheet);
}

function getSpreadsheet_() {
  return SpreadsheetApp.openById(FINANCE_CONFIG.SPREADSHEET_ID);
}

function ensureFinanceStructure_() {
  const spreadsheet = getSpreadsheet_();
  const entriesSheet = getOrCreateSheet_(spreadsheet, FINANCE_CONFIG.ENTRIES_SHEET);
  const reservesSheet = getOrCreateSheet_(spreadsheet, FINANCE_CONFIG.RESERVES_SHEET);
  const movementsSheet = getOrCreateSheet_(spreadsheet, FINANCE_CONFIG.MOVEMENTS_SHEET);

  ensureHeaders_(entriesSheet, FINANCE_CONFIG.ENTRY_HEADERS);
  ensureHeaders_(reservesSheet, FINANCE_CONFIG.RESERVE_HEADERS);
  ensureHeaders_(movementsSheet, FINANCE_CONFIG.MOVEMENT_HEADERS);

  formatEntriesSheet_(entriesSheet);
  formatReservesSheet_(reservesSheet);
  formatMovementsSheet_(movementsSheet);
}

function getOrCreateSheet_(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}

function ensureHeaders_(sheet, headers) {
  const current = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
  const differs = headers.some(function (header, index) {
    return current[index] !== header;
  });

  if (differs) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
}

function formatHeader_(sheet, columnCount) {
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, columnCount)
    .setFontWeight('bold')
    .setBackground('#172033')
    .setFontColor('#ffffff');
}

function formatEntriesSheet_(sheet) {
  formatHeader_(sheet, FINANCE_CONFIG.ENTRY_HEADERS.length);
  const widths = [220, 100, 220, 160, 110, 110, 100, 110, 260, 160, 160, 140, 150];
  widths.forEach(function (width, index) {
    sheet.setColumnWidth(index + 1, width);
  });

  if (sheet.getMaxRows() > 1) {
    sheet.getRange(2, 5, sheet.getMaxRows() - 1, 1).setNumberFormat('R$ #,##0.00');
    sheet.getRange(2, 6, sheet.getMaxRows() - 1, 1).setNumberFormat('dd/MM/yyyy');
    sheet.getRange(2, 8, sheet.getMaxRows() - 1, 1).setNumberFormat('dd/MM/yyyy');
    sheet.getRange(2, 10, sheet.getMaxRows() - 1, 2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  }
}

function formatReservesSheet_(sheet) {
  formatHeader_(sheet, FINANCE_CONFIG.RESERVE_HEADERS.length);
  const widths = [220, 220, 150, 120, 160, 160, 130];
  widths.forEach(function (width, index) {
    sheet.setColumnWidth(index + 1, width);
  });

  if (sheet.getMaxRows() > 1) {
    sheet.getRange(2, 4, sheet.getMaxRows() - 1, 1).setNumberFormat('R$ #,##0.00');
    sheet.getRange(2, 5, sheet.getMaxRows() - 1, 2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sheet.getRange(2, 7, sheet.getMaxRows() - 1, 1).setNumberFormat('R$ #,##0.00');
  }
}

function formatMovementsSheet_(sheet) {
  formatHeader_(sheet, FINANCE_CONFIG.MOVEMENT_HEADERS.length);
  const widths = [220, 220, 110, 100, 120, 260, 160];
  widths.forEach(function (width, index) {
    sheet.setColumnWidth(index + 1, width);
  });

  if (sheet.getMaxRows() > 1) {
    sheet.getRange(2, 3, sheet.getMaxRows() - 1, 1).setNumberFormat('dd/MM/yyyy');
    sheet.getRange(2, 5, sheet.getMaxRows() - 1, 1).setNumberFormat('R$ #,##0.00');
    sheet.getRange(2, 7, sheet.getMaxRows() - 1, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  }
}

function readEntries_() {
  const sheet = getSpreadsheet_().getSheetByName(FINANCE_CONFIG.ENTRIES_SHEET);
  const lastRow = sheet.getLastRow();

  if (lastRow <= 1) {
    return [];
  }

  return sheet.getRange(2, 1, lastRow - 1, FINANCE_CONFIG.ENTRY_HEADERS.length)
    .getValues()
    .filter(function (row) {
      return String(row[0] || '').trim();
    })
    .map(function (row) {
      return {
        id: String(row[0]),
        type: String(row[1]),
        description: String(row[2]),
        category: String(row[3]),
        value: Number(row[4]) || 0,
        startDate: formatDate_(row[5]),
        recurring: toBoolean_(row[6]),
        endDate: row[7] ? formatDate_(row[7]) : '',
        notes: String(row[8] || ''),
        createdAt: formatDateTime_(row[9]),
        updatedAt: formatDateTime_(row[10]),
        recurrenceFrequency: String(row[11] || 'Mensal'),
        weekdays: parseWeekdays_(row[12])
      };
    });
}

function readReserves_() {
  const sheet = getSpreadsheet_().getSheetByName(FINANCE_CONFIG.RESERVES_SHEET);
  const lastRow = sheet.getLastRow();

  if (lastRow <= 1) {
    return [];
  }

  return sheet.getRange(2, 1, lastRow - 1, FINANCE_CONFIG.RESERVE_HEADERS.length)
    .getValues()
    .filter(function (row) {
      return String(row[0] || '').trim();
    })
    .map(function (row) {
      return {
        id: String(row[0]),
        name: String(row[1]),
        category: String(row[2]),
        goal: Number(row[3]) || 0,
        createdAt: formatDateTime_(row[4]),
        updatedAt: formatDateTime_(row[5]),
        monthlyContribution: Number(row[6]) || 0
      };
    });
}

function readMovements_() {
  const sheet = getSpreadsheet_().getSheetByName(FINANCE_CONFIG.MOVEMENTS_SHEET);
  const lastRow = sheet.getLastRow();

  if (lastRow <= 1) {
    return [];
  }

  return sheet.getRange(2, 1, lastRow - 1, FINANCE_CONFIG.MOVEMENT_HEADERS.length)
    .getValues()
    .filter(function (row) {
      return String(row[0] || '').trim();
    })
    .map(function (row) {
      return {
        id: String(row[0]),
        reserveId: String(row[1]),
        date: formatDate_(row[2]),
        type: String(row[3]),
        value: Number(row[4]) || 0,
        notes: String(row[5] || ''),
        createdAt: formatDateTime_(row[6])
      };
    });
}

function validateEntry_(payload) {
  const type = String(payload.type || '').trim();
  const description = String(payload.description || '').trim();
  const category = String(payload.category || '').trim() || 'Sem categoria';
  const value = parseMoney_(payload.value);
  const startDate = String(payload.startDate || '').trim();
  const recurring = toBoolean_(payload.recurring);
  const endDate = recurring ? String(payload.endDate || '').trim() : '';
  const recurrenceFrequency = recurring
    ? String(payload.recurrenceFrequency || 'Mensal').trim()
    : 'Mensal';
  const weekdays = recurring && recurrenceFrequency === 'Semanal'
    ? parseWeekdays_(payload.weekdays)
    : [];

  if (!['Receita', 'Despesa'].includes(type)) {
    throw new Error('Tipo de lançamento inválido.');
  }
  if (!description) {
    throw new Error('Informe uma descrição.');
  }
  if (!(value > 0)) {
    throw new Error('Informe um valor maior que zero.');
  }
  if (!isValidIsoDate_(startDate)) {
    throw new Error('Informe uma data válida.');
  }
  if (endDate && !isValidIsoDate_(endDate)) {
    throw new Error('A data final é inválida.');
  }
  if (endDate && endDate < startDate) {
    throw new Error('A data final não pode ser anterior à data inicial.');
  }

  if (!['Mensal', 'Semanal'].includes(recurrenceFrequency)) {
    throw new Error('Frequencia de recorrencia invalida.');
  }
  if (recurring && recurrenceFrequency === 'Semanal' && !weekdays.length) {
    throw new Error('Selecione ao menos um dia da semana.');
  }

  return {
    id: String(payload.id || '').trim(),
    type: type,
    description: description,
    category: category,
    value: value,
    startDate: startDate,
    recurring: recurring,
    endDate: endDate,
    recurrenceFrequency: recurrenceFrequency,
    weekdays: weekdays,
    notes: String(payload.notes || '').trim()
  };
}

function validateReserve_(payload) {
  const name = String(payload.name || '').trim();
  const category = String(payload.category || '').trim() || 'Outros';
  const goal = payload.goal === '' || payload.goal === null || payload.goal === undefined
    ? 0
    : parseMoney_(payload.goal);
  const initialBalance = payload.initialBalance === '' || payload.initialBalance === null || payload.initialBalance === undefined
    ? 0
    : parseMoney_(payload.initialBalance);
  const initialDate = String(payload.initialDate || getToday_()).trim();
  const monthlyContribution = payload.monthlyContribution === '' || payload.monthlyContribution === null || payload.monthlyContribution === undefined
    ? 0
    : parseMoney_(payload.monthlyContribution);

  if (!name) {
    throw new Error('Informe o nome da reserva.');
  }
  if (goal < 0) {
    throw new Error('A meta não pode ser negativa.');
  }
  if (initialBalance < 0) {
    throw new Error('O saldo inicial não pode ser negativo.');
  }
  if (monthlyContribution < 0) {
    throw new Error('O aporte mensal não pode ser negativo.');
  }
  if (!isValidIsoDate_(initialDate)) {
    throw new Error('A data do saldo inicial é inválida.');
  }

  return {
    id: String(payload.id || '').trim(),
    name: name,
    category: category,
    goal: goal,
    initialBalance: initialBalance,
    initialDate: initialDate,
    monthlyContribution: monthlyContribution
  };
}

function validateMovement_(payload) {
  const reserveId = String(payload.reserveId || '').trim();
  const type = String(payload.type || '').trim();
  const value = parseMoney_(payload.value);
  const date = String(payload.date || '').trim();

  if (!reserveId) {
    throw new Error('Selecione uma reserva.');
  }
  if (!['Entrada', 'Saída'].includes(type)) {
    throw new Error('Tipo de movimentação inválido.');
  }
  if (!(value > 0)) {
    throw new Error('Informe um valor maior que zero.');
  }
  if (!isValidIsoDate_(date)) {
    throw new Error('Informe uma data válida.');
  }

  return {
    reserveId: reserveId,
    type: type,
    value: value,
    date: date,
    notes: String(payload.notes || '').trim()
  };
}

function getOccurrencesForMonth_(entry, month) {
  const startMonth = entry.startDate.substring(0, 7);
  const endDate = entry.endDate || '';

  if (!entry.recurring) {
    return startMonth === month ? [Object.assign({}, entry, { occurrenceDate: entry.startDate })] : [];
  }
  if (month < startMonth || (endDate && month > endDate.substring(0, 7))) {
    return [];
  }

  if (entry.recurrenceFrequency !== 'Semanal') {
    const parts = month.split('-');
    const year = Number(parts[0]);
    const monthIndex = Number(parts[1]);
    const preferredDay = Number(entry.startDate.substring(8, 10));
    const lastDay = new Date(year, monthIndex, 0).getDate();
    const occurrenceDate = month + '-' + String(Math.min(preferredDay, lastDay)).padStart(2, '0');
    return occurrenceDate >= entry.startDate && (!endDate || occurrenceDate <= endDate)
      ? [Object.assign({}, entry, { occurrenceDate: occurrenceDate })]
      : [];
  }

  const weekdays = entry.weekdays.length ? entry.weekdays : [getWeekdayFromIso_(entry.startDate)];
  const parts = month.split('-');
  const year = Number(parts[0]);
  const monthIndex = Number(parts[1]);
  const lastDay = new Date(year, monthIndex, 0).getDate();
  const occurrences = [];

  for (let day = 1; day <= lastDay; day += 1) {
    const occurrenceDate = month + '-' + String(day).padStart(2, '0');
    if (occurrenceDate < entry.startDate || (endDate && occurrenceDate > endDate)) {
      continue;
    }
    if (weekdays.includes(getWeekdayFromIso_(occurrenceDate))) {
      occurrences.push(Object.assign({}, entry, { occurrenceDate: occurrenceDate }));
    }
  }
  return occurrences;
}

function getOccurrencesForPeriod_(entry, startDate, endDate) {
  const firstMonth = startDate.substring(0, 7);
  const lastMonth = endDate.substring(0, 7);
  const occurrences = [];

  for (let month = firstMonth; month <= lastMonth; month = addMonths_(month, 1)) {
    getOccurrencesForMonth_(entry, month).forEach(function (occurrence) {
      if (occurrence.occurrenceDate >= startDate && occurrence.occurrenceDate <= endDate) {
        occurrences.push(occurrence);
      }
    });
  }
  return occurrences;
}

function calculateScheduledContributionsForPeriod_(allEntries, reserves, startDate, endDate) {
  let total = 0;
  const firstMonth = startDate.substring(0, 7);
  const lastMonth = endDate.substring(0, 7);

  for (let month = firstMonth; month <= lastMonth; month = addMonths_(month, 1)) {
    const monthStart = month === firstMonth ? startDate : month + '-01';
    const monthEnd = month === lastMonth ? endDate : getLastDateOfMonth_(month);
    const occurrences = allEntries.reduce(function (result, entry) {
      return result.concat(getOccurrencesForPeriod_(entry, monthStart, monthEnd));
    }, []);
    let available = Math.max(sumValues_(occurrences.filter(function (entry) { return entry.type === 'Receita'; })) - sumValues_(occurrences.filter(function (entry) { return entry.type === 'Despesa'; })), 0);
    reserves.forEach(function (reserve) {
      // Mantem a mesma regra da projecao: nunca aplica apenas parte do aporte.
      const contribution = available >= reserve.monthlyContribution
        ? reserve.monthlyContribution
        : 0;
      available = roundMoney_(available - contribution);
      total = roundMoney_(total + contribution);
    });
  }
  return total;
}

function getWeekdayFromIso_(value) {
  const parts = value.split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getDay();
}

function parseWeekdays_(value) {
  const values = Array.isArray(value) ? value : String(value || '').split(',');
  return values
    // Sem descartar os itens em branco, `''.split(',')` da `['']` e `Number('')` e 0,
    // que passa pelo filtro de 0-6: uma lista vazia virava [0] (domingo) e o fallback
    // "sem marcacao usa o dia da semana da data inicial" nunca rodava.
    .filter(function (item) { return String(item).trim() !== ''; })
    .map(function (item) { return Number(item); })
    .filter(function (item) { return Number.isInteger(item) && item >= 0 && item <= 6; })
    .filter(function (item, index, array) { return array.indexOf(item) === index; })
    .sort(function (a, b) { return a - b; });
}

function calculateReserveBalance_(movements) {
  return roundMoney_(movements.reduce(function (sum, movement) {
    return sum + (movement.type === 'Entrada' ? movement.value : -movement.value);
  }, 0));
}

function sumValues_(entries) {
  return roundMoney_(entries.reduce(function (sum, entry) {
    return sum + entry.value;
  }, 0));
}

function uniqueCategories_(entries, type) {
  const defaults = type === 'Receita'
    ? ['Salário', 'Freelance', 'Benefício', 'Venda', 'Outros']
    : ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Assinaturas', 'Outros'];

  return uniqueStrings_(defaults.concat(
    entries
      .filter(function (entry) { return entry.type === type; })
      .map(function (entry) { return entry.category; })
  ));
}

function uniqueReserveCategories_(reserves) {
  return uniqueStrings_([
    'Emergência',
    'Viagem',
    'Veículo',
    'Casa',
    'Estudos',
    'Investimentos',
    'Outros'
  ].concat(reserves.map(function (reserve) {
    return reserve.category;
  })));
}

function uniqueStrings_(values) {
  const seen = {};
  return values.filter(function (value) {
    const clean = String(value || '').trim();
    const key = clean.toLowerCase();
    if (!clean || seen[key]) {
      return false;
    }
    seen[key] = true;
    return true;
  });
}

function findRowById_(sheet, id) {
  if (!id || sheet.getLastRow() <= 1) {
    return 0;
  }

  const ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getDisplayValues();
  for (let index = 0; index < ids.length; index += 1) {
    if (ids[index][0] === id) {
      return index + 2;
    }
  }
  return 0;
}

function sortEntries_(a, b) {
  return a.occurrenceDate.localeCompare(b.occurrenceDate) || a.description.localeCompare(b.description);
}

function parseMoney_(value) {
  if (typeof value === 'number') {
    return roundMoney_(value);
  }

  let normalized = String(value || '')
    .replace(/\s/g, '')
    .replace(/R\$/gi, '');

  if (normalized.includes(',')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  }

  return roundMoney_(Number(normalized));
}

function roundMoney_(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return NaN;
  }
  return Math.round((number + Number.EPSILON) * 100) / 100;
}

function toBoolean_(value) {
  return value === true || String(value).toLowerCase() === 'true' || String(value).toLowerCase() === 'sim';
}

function parseIsoDate_(value) {
  const parts = value.split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
}

function isValidIsoDate_(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = parseIsoDate_(value);
  return formatDate_(date) === value;
}

function isValidMonth_(value) {
  if (!/^\d{4}-\d{2}$/.test(String(value || ''))) {
    return false;
  }
  const parts = value.split('-').map(Number);
  return parts[1] >= 1 && parts[1] <= 12;
}

function formatDate_(value) {
  if (!value) {
    return '';
  }
  const date = value instanceof Date ? value : new Date(value);
  return Utilities.formatDate(date, getSpreadsheet_().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
}

function formatDateTime_(value) {
  if (!value) {
    return '';
  }
  const date = value instanceof Date ? value : new Date(value);
  return Utilities.formatDate(date, getSpreadsheet_().getSpreadsheetTimeZone(), "yyyy-MM-dd'T'HH:mm:ss");
}

function getCurrentMonth_() {
  return Utilities.formatDate(new Date(), getSpreadsheet_().getSpreadsheetTimeZone(), 'yyyy-MM');
}

function getToday_() {
  return Utilities.formatDate(new Date(), getSpreadsheet_().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
}
