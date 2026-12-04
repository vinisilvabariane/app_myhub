package com.myhub.core.domain.policy

import com.myhub.core.model.finance.CategoryTotal
import com.myhub.core.model.finance.Entry
import com.myhub.core.model.finance.EntryOccurrence
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.FinanceAnalytics
import com.myhub.core.model.finance.FinanceCategories
import com.myhub.core.model.finance.FinanceSummary
import com.myhub.core.model.finance.FinanceView
import com.myhub.core.model.finance.Period
import com.myhub.core.model.finance.ProjectionMonth
import com.myhub.core.model.finance.RecurringBaseline
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.MovementType
import com.myhub.core.model.reserve.Reserve
import com.myhub.core.model.reserve.ReserveWithBalance
import java.time.LocalDate
import java.time.YearMonth

/** Porte de `getAppData`, `buildAnalytics_` e dos cálculos de reserva do Apps Script. */
object FinancePolicy {
    const val PROJECTION_MONTHS = 60
    val RANGE_MONTHS = listOf(1, 3, 6, 12)

    val DEFAULT_INCOME_CATEGORIES = listOf("Salário", "Freelance", "Benefício", "Venda", "Outros")
    val DEFAULT_EXPENSE_CATEGORIES = listOf("Moradia", "Alimentação", "Transporte", "Saúde", "Educação", "Lazer", "Assinaturas", "Outros")
    val DEFAULT_RESERVE_CATEGORIES = listOf("Emergência", "Viagem", "Veículo", "Casa", "Estudos", "Investimentos", "Outros")

    /** Porte de `calculateReserveBalance_`: o saldo é o histórico, nunca um campo editável. */
    fun reserveBalance(movements: List<Movement>): Double =
        Money.round(movements.sumOf { if (it.type == MovementType.DEPOSIT) it.value else -it.value })

    fun withBalances(reserves: List<Reserve>, movements: List<Movement>): List<ReserveWithBalance> {
        val byReserve = movements.groupBy { it.reserveId }
        return reserves.map { reserve ->
            val history = byReserve[reserve.id].orEmpty()
                .sortedWith(compareByDescending<Movement> { it.date }.thenByDescending { it.createdAt })
            val balance = reserveBalance(history)
            ReserveWithBalance(
                reserve = reserve,
                balance = balance,
                progress = if (reserve.goal > 0) minOf(balance / reserve.goal * 100, 100.0) else 0.0,
                movements = history,
            )
        }
    }

    private fun total(occurrences: List<EntryOccurrence>, type: EntryType): Double =
        Money.sum(occurrences.filter { it.entry.type == type }.map { it.entry.value })

    /**
     * Cascata de aportes de um mês. O aporte só acontece por inteiro: se a sobra não cobre o
     * valor da reserva, aquele mês não registra aporte — nunca parcial. As reservas competem
     * pela sobra na ordem da lista.
     */
    fun contributionsFor(net: Double, reserves: List<ReserveWithBalance>): Double {
        var available = maxOf(net, 0.0)
        var total = 0.0
        for (reserve in reserves) {
            val contribution = if (available >= reserve.reserve.monthlyContribution) reserve.reserve.monthlyContribution else 0.0
            available = Money.round(available - contribution)
            total = Money.round(total + contribution)
        }
        return total
    }

    /** Porte de `calculateScheduledContributionsForPeriod_`. */
    fun scheduledContributionsForPeriod(entries: List<Entry>, reserves: List<ReserveWithBalance>, start: LocalDate, end: LocalDate): Double {
        val first = YearMonth.from(start)
        val last = YearMonth.from(end)
        var total = 0.0
        for (month in RecurrencePolicy.months(first, last)) {
            val monthStart = if (month == first) start else month.atDay(1)
            val monthEnd = if (month == last) end else month.atEndOfMonth()
            val occurrences = entries.flatMap { RecurrencePolicy.occurrencesForPeriod(it, monthStart, monthEnd) }
            val net = total(occurrences, EntryType.INCOME) - total(occurrences, EntryType.EXPENSE)
            total = Money.round(total + contributionsFor(net, reserves))
        }
        return total
    }

    /** Porte de `sumByCategory_`. */
    fun sumByCategory(occurrences: List<EntryOccurrence>): List<CategoryTotal> =
        occurrences.groupBy { it.entry.category.ifBlank { "Sem categoria" } }
            .map { (category, items) -> CategoryTotal(category, Money.sum(items.map { it.entry.value })) }
            .sortedByDescending { it.value }

    fun recurringBaseline(entries: List<Entry>, reserves: List<ReserveWithBalance>, month: YearMonth): RecurringBaseline {
        val occurrences = entries.filter { it.recurring }.flatMap { RecurrencePolicy.occurrencesForMonth(it, month) }
        val income = total(occurrences, EntryType.INCOME)
        val expense = total(occurrences, EntryType.EXPENSE)
        val net = Money.round(income - expense)
        return RecurringBaseline(income, expense, contributionsFor(net, reserves), net)
    }

    fun oneOffs(entries: List<Entry>, startMonth: YearMonth, months: Int): List<EntryOccurrence> {
        val lastMonth = startMonth.plusMonths((months - 1).coerceAtLeast(0).toLong())
        return entries.filter { !it.recurring }
            .filter { YearMonth.from(it.startDate) in startMonth..lastMonth }
            .map { EntryOccurrence(it, it.startDate) }
            .sortedWith(RecurrencePolicy.ORDER)
    }

    /** Porte de `buildAnalytics_`: projeta 60 meses inteiros a partir do mês escolhido. */
    fun analytics(
        entries: List<Entry>,
        income: List<EntryOccurrence>,
        expense: List<EntryOccurrence>,
        month: YearMonth,
        reserves: List<ReserveWithBalance>,
    ): FinanceAnalytics {
        var accumulated = 0.0
        var reserveTotal = reserves.sumOf { it.balance }
        val projection = (0 until PROJECTION_MONTHS).map { offset ->
            val current = month.plusMonths(offset.toLong())
            val occurrences = entries.flatMap { RecurrencePolicy.occurrencesForMonth(it, current) }
            val monthIncome = total(occurrences, EntryType.INCOME)
            val monthExpense = total(occurrences, EntryType.EXPENSE)
            val net = Money.round(monthIncome - monthExpense)
            val contributions = contributionsFor(net, reserves)
            val after = Money.round(net - contributions)
            accumulated = Money.round(accumulated + after)
            reserveTotal = Money.round(reserveTotal + contributions)
            ProjectionMonth(current, monthIncome, monthExpense, net, contributions, after, accumulated, reserveTotal)
        }
        return FinanceAnalytics(
            incomeByCategory = sumByCategory(income),
            expenseByCategory = sumByCategory(expense),
            projection = projection,
            scheduledMonthlyContributions = Money.sum(reserves.map { it.reserve.monthlyContribution }),
            recurringBaseline = recurringBaseline(entries, reserves, month),
            oneOffs = oneOffs(entries, month, PROJECTION_MONTHS),
        )
    }

    /** Porte de `uniqueStrings_`: mantém a ordem, compara sem caixa. */
    fun unique(values: List<String>): List<String> {
        val seen = mutableSetOf<String>()
        return values.map { it.trim() }.filter { it.isNotEmpty() && seen.add(it.lowercase()) }
    }

    fun view(entries: List<Entry>, reserves: List<Reserve>, movements: List<Movement>, period: Period): FinanceView {
        val occurrences = RecurrencePolicy.expand(entries, period.start, period.end)
        val withBalance = withBalances(reserves, movements)
        val income = occurrences.filter { it.entry.type == EntryType.INCOME }
        val expense = occurrences.filter { it.entry.type == EntryType.EXPENSE }
        val incomeTotal = Money.sum(income.map { it.entry.value })
        val expenseTotal = Money.sum(expense.map { it.entry.value })
        val contributions = scheduledContributionsForPeriod(entries, withBalance, period.start, period.end)
        return FinanceView(
            period = period,
            summary = FinanceSummary(
                income = incomeTotal,
                expense = expenseTotal,
                contributions = contributions,
                balance = Money.round(incomeTotal - expenseTotal - contributions),
                saved = Money.sum(withBalance.map { it.balance }),
            ),
            incomeEntries = income,
            expenseEntries = expense,
            reserves = withBalance,
            analytics = analytics(entries, income, expense, period.month, withBalance),
            categories = FinanceCategories(
                income = unique(DEFAULT_INCOME_CATEGORIES + entries.filter { it.type == EntryType.INCOME }.map { it.category }),
                expense = unique(DEFAULT_EXPENSE_CATEGORIES + entries.filter { it.type == EntryType.EXPENSE }.map { it.category }),
                reserve = unique(DEFAULT_RESERVE_CATEGORIES + reserves.map { it.category }),
            ),
        )
    }
}
