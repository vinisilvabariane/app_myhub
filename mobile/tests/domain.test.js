const assert = require('node:assert/strict');
const test = require('node:test');

const { occurrencesForMonth, occurrencesForPeriod } = require('../test-build/domain/recurrence');
const {
  buildAnalytics,
  oneOffOccurrences,
  recurringBaseline,
  reserveBalance,
  scheduledContributionsForPeriod,
  sumByCategory,
  withBalances
} = require('../test-build/domain/finance');
const { agendaOccurrencesForMonth, agendaEventsByDate } = require('../test-build/domain/agenda');
const { normalizePeriod } = require('../test-build/domain/period');
const { parseMoney, roundMoney } = require('../test-build/lib/money');
const { addMonths, lastDateOfMonth, parseFlexibleDate, parseWeekdays } = require('../test-build/lib/dates');
const { parseCsv, rowReader } = require('../test-build/lib/csv');
const { buildKanbanColumns, buildTaskSections, buildTaskSummary, validateTask } = require('../test-build/domain/tasks');

/**
 * Verifica o porte contra o comportamento do Apps Script em `apps/finance/Code.gs`.
 * Cobre a recorrencia, a regra tudo-ou-nada do aporte e a projecao, que sao as partes
 * onde um erro passa silencioso.
 */

function entry(overrides) {
  return {
    id: overrides.id ?? 'e1',
    type: overrides.type ?? 'Despesa',
    description: overrides.description ?? 'teste',
    category: overrides.category ?? 'Sem categoria',
    value: overrides.value ?? 100,
    startDate: overrides.startDate ?? '2026-01-15',
    recurring: overrides.recurring ?? false,
    endDate: overrides.endDate ?? null,
    notes: '',
    recurrenceFrequency: overrides.recurrenceFrequency ?? 'Mensal',
    weekdays: overrides.weekdays ?? '',
    createdAt: '2026-01-01T00:00:00',
    updatedAt: '2026-01-01T00:00:00'
  };
}

function task(overrides = {}) {
  return {
    id: overrides.id ?? 't1',
    title: overrides.title ?? 'Tarefa',
    description: overrides.description ?? '',
    status: overrides.status ?? 'Pendente',
    priority: overrides.priority ?? 'Média',
    dueDate: overrides.dueDate ?? null,
    category: overrides.category ?? 'Pessoal',
    assignee: overrides.assignee ?? 'Eu',
    recurrence: overrides.recurrence ?? 'Não repete',
    createdAt: overrides.createdAt ?? '2026-08-01T12:00:00.000Z',
    completedAt: overrides.completedAt ?? null
  };
}

test('tarefas pessoais sao agrupadas por atraso, hoje, proximas e sem data', () => {
  const sections = buildTaskSections([
    task({ id: 'late', dueDate: '2026-08-05' }),
    task({ id: 'today', dueDate: '2026-08-06' }),
    task({ id: 'next', dueDate: '2026-08-07' }),
    task({ id: 'free' }),
    task({ id: 'other', category: 'Casa', assignee: 'Outra pessoa' })
  ], 'agenda', '', '2026-08-06');

  assert.deepEqual(sections.map(section => section.key), ['overdue', 'today', 'upcoming', 'unscheduled']);
  assert.deepEqual(sections.flatMap(section => section.data.map(item => item.id)), ['late', 'today', 'next', 'free']);
});

test('historico usa completedAt e mantem apenas tarefas pessoais', () => {
  const sections = buildTaskSections([
    task({ id: 'today', status: 'Concluída', completedAt: '2026-08-06T15:00:00.000Z' }),
    task({ id: 'week', status: 'Concluída', completedAt: '2026-08-03T15:00:00.000Z' }),
    task({ id: 'old', status: 'Concluída', completedAt: '2026-07-01T15:00:00.000Z' })
  ], 'history', '', '2026-08-06');

  assert.deepEqual(sections.map(section => section.key), ['completed-today', 'completed-week', 'completed-old']);
  assert.equal(buildTaskSummary(sections.flatMap(section => section.data), '2026-08-06').completed, 3);
});

test('validacao transforma toda nova tarefa em tarefa pessoal', () => {
  const valid = validateTask({
    title: '  Marcar consulta  ',
    status: 'Pendente',
    priority: 'Alta',
    dueDate: '2026-08-10',
    recurrence: 'Não repete'
  });
  assert.equal(valid.title, 'Marcar consulta');
  assert.equal(valid.category, 'Pessoal');
  assert.equal(valid.assignee, 'Eu');
});

test('kanban separa tarefas pessoais nas tres etapas e preserva a ordem', () => {
  const columns = buildKanbanColumns([
    task({ id: 'todo', status: 'Pendente', dueDate: '2026-08-07' }),
    task({ id: 'doing', status: 'Em andamento', dueDate: '2026-08-06' }),
    task({ id: 'done', status: 'Concluída', completedAt: '2026-08-06T15:00:00.000Z' }),
    task({ id: 'other', status: 'Em andamento', category: 'Casa', assignee: 'Outra pessoa' })
  ]);

  assert.deepEqual(columns.map(column => column.status), ['Pendente', 'Em andamento', 'Concluída']);
  assert.deepEqual(columns.map(column => column.data.map(item => item.id)), [['todo'], ['doing'], ['done']]);
  assert.equal(buildTaskSummary(columns.flatMap(column => column.data), '2026-08-06').inProgress, 1);
});

test('lancamento avulso aparece so no mes da data inicial', () => {
  const single = entry({ startDate: '2026-03-10' });
  assert.equal(occurrencesForMonth(single, '2026-03').length, 1);
  assert.equal(occurrencesForMonth(single, '2026-04').length, 0);
  assert.equal(occurrencesForMonth(single, '2026-02').length, 0);
});

test('recorrencia mensal do dia 31 encolhe para o ultimo dia do mes', () => {
  const monthly = entry({ startDate: '2026-01-31', recurring: true });
  assert.equal(occurrencesForMonth(monthly, '2026-01')[0].occurrenceDate, '2026-01-31');
  // Fevereiro de 2026 tem 28 dias.
  assert.equal(occurrencesForMonth(monthly, '2026-02')[0].occurrenceDate, '2026-02-28');
  assert.equal(occurrencesForMonth(monthly, '2026-04')[0].occurrenceDate, '2026-04-30');
});

test('recorrencia mensal respeita a data final', () => {
  const monthly = entry({ startDate: '2026-01-10', recurring: true, endDate: '2026-03-10' });
  assert.equal(occurrencesForMonth(monthly, '2026-03').length, 1);
  assert.equal(occurrencesForMonth(monthly, '2026-04').length, 0);
});

test('recorrencia semanal cai em cada dia marcado', () => {
  // 2026-08-03 e uma segunda-feira. Marca segunda (1) e quarta (3).
  const weekly = entry({
    startDate: '2026-08-03',
    recurring: true,
    recurrenceFrequency: 'Semanal',
    weekdays: '1,3'
  });
  const august = occurrencesForMonth(weekly, '2026-08');
  assert.ok(august.length > 0);
  for (const occurrence of august) {
    const day = new Date(...occurrence.occurrenceDate.split('-').map((n, i) => (i === 1 ? Number(n) - 1 : Number(n)))).getDay();
    assert.ok(day === 1 || day === 3, `${occurrence.occurrenceDate} caiu no dia ${day}`);
  }
  assert.ok(august.every(o => o.occurrenceDate >= '2026-08-03'));
});

test('recorrencia semanal sem dias marcados usa o dia da semana da data inicial', () => {
  const weekly = entry({
    startDate: '2026-08-03',
    recurring: true,
    recurrenceFrequency: 'Semanal',
    weekdays: ''
  });
  const august = occurrencesForMonth(weekly, '2026-08');
  // Segundas de agosto de 2026: 3, 10, 17, 24, 31.
  assert.deepEqual(
    august.map(o => o.occurrenceDate),
    ['2026-08-03', '2026-08-10', '2026-08-17', '2026-08-24', '2026-08-31']
  );
});

test('occurrencesForPeriod corta nas bordas do intervalo', () => {
  const monthly = entry({ startDate: '2026-01-20', recurring: true });
  const inside = occurrencesForPeriod(monthly, '2026-02-01', '2026-04-30');
  assert.deepEqual(
    inside.map(o => o.occurrenceDate),
    ['2026-02-20', '2026-03-20', '2026-04-20']
  );
  // A borda exclui o dia 20 quando o intervalo termina antes dele.
  assert.equal(occurrencesForPeriod(monthly, '2026-02-01', '2026-02-19').length, 0);
});

test('saldo de reserva e a soma do historico', () => {
  const movements = [
    { id: 'm1', reserveId: 'r1', date: '2026-01-01', type: 'Entrada', value: 500, notes: '', createdAt: 'a' },
    { id: 'm2', reserveId: 'r1', date: '2026-02-01', type: 'Saída', value: 120.5, notes: '', createdAt: 'b' },
    { id: 'm3', reserveId: 'r1', date: '2026-03-01', type: 'Entrada', value: 20.25, notes: '', createdAt: 'c' }
  ];
  assert.equal(reserveBalance(movements), 399.75);
});

test('progresso da reserva limita em 100% e trata meta zero', () => {
  const movements = [
    { id: 'm1', reserveId: 'r1', date: '2026-01-01', type: 'Entrada', value: 1500, notes: '', createdAt: 'a' }
  ];
  const [withGoal] = withBalances(
    [{ id: 'r1', name: 'Meta', category: 'Casa', goal: 1000, monthlyContribution: 0, createdAt: 'a', updatedAt: 'a' }],
    movements
  );
  assert.equal(withGoal.progress, 100);

  const [noGoal] = withBalances(
    [{ id: 'r1', name: 'Livre', category: 'Casa', goal: 0, monthlyContribution: 0, createdAt: 'a', updatedAt: 'a' }],
    movements
  );
  assert.equal(noGoal.progress, 0);
});

test('aporte e tudo ou nada: saldo insuficiente nao gera aporte parcial', () => {
  const entries = [
    entry({ id: 'in', type: 'Receita', value: 1000, startDate: '2026-01-05', recurring: true }),
    entry({ id: 'out', type: 'Despesa', value: 700, startDate: '2026-01-06', recurring: true })
  ];
  // Saldo livre mensal = 300. Um aporte de 500 nunca cabe.
  const tooBig = [{ id: 'r1', name: 'Grande', category: 'Casa', goal: 0, monthlyContribution: 500, balance: 0, progress: 0, movements: [], createdAt: 'a', updatedAt: 'a' }];
  const period = normalizePeriod({ mode: 'month', month: '2026-01' });
  assert.equal(scheduledContributionsForPeriod(entries, tooBig, period.startDate, period.endDate), 0);

  // Um aporte de 300 cabe exatamente.
  const exact = [{ ...tooBig[0], monthlyContribution: 300 }];
  assert.equal(scheduledContributionsForPeriod(entries, exact, period.startDate, period.endDate), 300);
});

test('reservas competem pelo saldo na ordem da lista', () => {
  const entries = [entry({ id: 'in', type: 'Receita', value: 500, startDate: '2026-01-05', recurring: true })];
  const base = { goal: 0, balance: 0, progress: 0, movements: [], createdAt: 'a', updatedAt: 'a', category: 'Casa' };
  const reserves = [
    { ...base, id: 'r1', name: 'Primeira', monthlyContribution: 400 },
    { ...base, id: 'r2', name: 'Segunda', monthlyContribution: 200 }
  ];
  const period = normalizePeriod({ mode: 'month', month: '2026-01' });
  // A primeira leva 400, sobram 100, entao a segunda (200) nao cabe.
  assert.equal(scheduledContributionsForPeriod(entries, reserves, period.startDate, period.endDate), 400);
});

test('projecao acumula o liquido depois dos aportes por 60 meses', () => {
  const entries = [
    entry({ id: 'in', type: 'Receita', value: 1000, startDate: '2026-01-05', recurring: true }),
    entry({ id: 'out', type: 'Despesa', value: 400, startDate: '2026-01-06', recurring: true })
  ];
  const reserves = [
    {
      id: 'r1',
      name: 'Emergência',
      category: 'Emergência',
      goal: 0,
      monthlyContribution: 100,
      balance: 250,
      progress: 0,
      movements: [],
      createdAt: 'a',
      updatedAt: 'a'
    }
  ];

  const analytics = buildAnalytics(entries, [], [], '2026-01', reserves);
  assert.equal(analytics.projection.length, 60);
  assert.equal(analytics.scheduledMonthlyContributions, 100);

  const first = analytics.projection[0];
  assert.equal(first.income, 1000);
  assert.equal(first.expense, 400);
  assert.equal(first.net, 600);
  assert.equal(first.contributions, 100);
  assert.equal(first.netAfterContributions, 500);
  assert.equal(first.accumulated, 500);
  // Saldo inicial da reserva 250 + o primeiro aporte.
  assert.equal(first.reserveBalance, 350);

  const third = analytics.projection[2];
  assert.equal(third.accumulated, 1500);
  assert.equal(third.reserveBalance, 550);
});

test('normalizePeriod cobre os quatro modos e cai no mes quando invalido', () => {
  assert.equal(normalizePeriod('2026-03').startDate, '2026-03-01');
  assert.equal(normalizePeriod('2026-03').endDate, '2026-03-31');

  const range = normalizePeriod({ mode: 'range', month: '2026-01', months: 3 });
  assert.equal(range.startDate, '2026-01-01');
  assert.equal(range.endDate, '2026-03-31');

  // Um numero de meses fora de [1,3,6,12] volta para 1.
  assert.equal(normalizePeriod({ mode: 'range', month: '2026-01', months: 7 }).months, 1);

  const custom = normalizePeriod({ mode: 'custom', startDate: '2026-02-10', endDate: '2026-05-04' });
  assert.equal(custom.mode, 'custom');
  assert.equal(custom.endDate, '2026-05-04');

  // Fim antes do inicio e invalido: volta para o modo mes.
  assert.equal(normalizePeriod({ mode: 'custom', month: '2026-02', startDate: '2026-05-04', endDate: '2026-02-10' }).mode, 'month');
});

test('ultimo dia do mes trata ano bissexto', () => {
  assert.equal(lastDateOfMonth('2024-02'), '2024-02-29');
  assert.equal(lastDateOfMonth('2026-02'), '2026-02-28');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
});

test('parseMoney aceita os formatos que a planilha exporta', () => {
  assert.equal(parseMoney('R$ 1.234,56'), 1234.56);
  assert.equal(parseMoney('1234.56'), 1234.56);
  assert.equal(parseMoney('1.234,56'), 1234.56);
  assert.equal(parseMoney('0,05'), 0.05);
  assert.equal(parseMoney(12.005), 12.01);
  assert.equal(roundMoney(0.1 + 0.2), 0.3);
});

test('parseFlexibleDate aceita ISO e dd/MM/yyyy e recusa lixo', () => {
  assert.equal(parseFlexibleDate('2026-08-05'), '2026-08-05');
  assert.equal(parseFlexibleDate('05/08/2026'), '2026-08-05');
  assert.equal(parseFlexibleDate('5/8/2026'), '2026-08-05');
  assert.equal(parseFlexibleDate('2026-08-05T12:00:00'), '2026-08-05');
  assert.equal(parseFlexibleDate('31/02/2026'), '');
  assert.equal(parseFlexibleDate(''), '');
});

test('parseWeekdays normaliza, remove duplicata e ordena', () => {
  assert.deepEqual(parseWeekdays('3,1,1,9,-2,5'), [1, 3, 5]);
  assert.deepEqual(parseWeekdays([2, 0, 2]), [0, 2]);
  assert.deepEqual(parseWeekdays(''), []);
});

test('sumByCategory soma e ordena do maior para o menor', () => {
  const totals = sumByCategory([
    { category: 'Moradia', value: 100 },
    { category: 'Lazer', value: 30 },
    { category: 'Moradia', value: 50 },
    { category: '', value: 10 }
  ]);
  assert.deepEqual(totals, [
    { category: 'Moradia', value: 150 },
    { category: 'Lazer', value: 30 },
    { category: 'Sem categoria', value: 10 }
  ]);
});

test('parseCsv detecta separador, aspas e cabecalho sem acento', () => {
  const csv = 'ID;Descrição;Valor\n1;"casa; grande";"1.234,56"';
  const table = parseCsv(csv);
  assert.deepEqual(table.header, ['id', 'descricao', 'valor']);
  const get = rowReader(table.header, table.rows[0]);
  assert.equal(get('Descricao'), 'casa; grande');
  assert.equal(parseMoney(get('Valor')), 1234.56);

  const comma = parseCsv('ID,Data,Valor\nx,2026-01-01,10');
  assert.equal(comma.rows[0][1], '2026-01-01');
});

function agendaEvent(overrides = {}) {
  return {
    id: overrides.id ?? 'a1',
    title: overrides.title ?? 'Compromisso',
    date: overrides.date ?? '2026-08-05',
    time: overrides.time ?? '',
    category: overrides.category ?? 'Pessoal',
    notes: overrides.notes ?? '',
    recurrence: overrides.recurrence ?? 'Não repete',
    createdAt: '2026-08-01T12:00:00.000Z',
    updatedAt: '2026-08-01T12:00:00.000Z'
  };
}

test('agenda: não repete aparece só no próprio dia e mês', () => {
  const event = agendaEvent({ date: '2026-08-05' });
  assert.deepEqual(agendaOccurrencesForMonth(event, '2026-08'), ['2026-08-05']);
  assert.deepEqual(agendaOccurrencesForMonth(event, '2026-09'), []);
});

test('agenda: semanal marca todas as quartas do mês a partir da âncora', () => {
  // 2026-08-05 é uma quarta-feira.
  const event = agendaEvent({ date: '2026-08-05', recurrence: 'Semanal' });
  assert.deepEqual(agendaOccurrencesForMonth(event, '2026-08'), [
    '2026-08-05',
    '2026-08-12',
    '2026-08-19',
    '2026-08-26'
  ]);
  // No mês seguinte segue caindo nas quartas, sem depender da âncora.
  assert.deepEqual(agendaOccurrencesForMonth(event, '2026-09'), [
    '2026-09-02',
    '2026-09-09',
    '2026-09-16',
    '2026-09-23',
    '2026-09-30'
  ]);
  // Nunca antes da âncora.
  assert.deepEqual(agendaOccurrencesForMonth(event, '2026-07'), []);
});

test('agenda: mensal cai no mesmo dia e encolhe para o último dia em meses curtos', () => {
  const event = agendaEvent({ date: '2026-01-31', recurrence: 'Mensal' });
  assert.deepEqual(agendaOccurrencesForMonth(event, '2026-01'), ['2026-01-31']);
  assert.deepEqual(agendaOccurrencesForMonth(event, '2026-02'), ['2026-02-28']);
  assert.deepEqual(agendaOccurrencesForMonth(event, '2026-04'), ['2026-04-30']);
});

test('agenda: mapa por data expande recorrentes no mês visível', () => {
  const events = [
    agendaEvent({ id: 'semanal', date: '2026-08-05', recurrence: 'Semanal', time: '09:00' }),
    agendaEvent({ id: 'pontual', date: '2026-08-12', time: '' })
  ];
  const map = agendaEventsByDate(events, '2026-08');
  assert.equal(map.get('2026-08-05').length, 1);
  // 12/08 tem a ocorrência semanal e o compromisso pontual; dia-todo ('') vem antes de 09:00.
  const twelfth = map.get('2026-08-12');
  assert.equal(twelfth.length, 2);
  assert.equal(twelfth[0].id, 'pontual');
});

test('projeção: mês típico soma só os recorrentes', () => {
  const entries = [
    entry({ id: 'salario', type: 'Receita', value: 5000, recurring: true, startDate: '2026-01-05' }),
    entry({ id: 'aluguel', type: 'Despesa', value: 1500, recurring: true, startDate: '2026-01-10' }),
    entry({ id: 'tv', type: 'Despesa', value: 999, recurring: false, startDate: '2026-08-20' })
  ];
  const baseline = recurringBaseline(entries, [], '2026-08');
  assert.equal(baseline.income, 5000);
  assert.equal(baseline.expense, 1500);
  assert.equal(baseline.net, 3500);
  assert.equal(baseline.contributions, 0);
});

test('projeção: pontuais listam só os não recorrentes dentro do horizonte', () => {
  const entries = [
    entry({ id: 'salario', type: 'Receita', value: 5000, recurring: true, startDate: '2026-01-05' }),
    entry({ id: 'tv', type: 'Despesa', value: 999, recurring: false, startDate: '2026-09-20' }),
    entry({ id: 'longe', type: 'Despesa', value: 200, recurring: false, startDate: '2030-01-01' })
  ];
  const oneOffs = oneOffOccurrences(entries, '2026-08', 12);
  assert.equal(oneOffs.length, 1);
  assert.equal(oneOffs[0].id, 'tv');
  assert.equal(oneOffs[0].month, '2026-09');
});
