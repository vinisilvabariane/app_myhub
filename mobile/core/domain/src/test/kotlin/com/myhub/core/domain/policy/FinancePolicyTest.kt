package com.myhub.core.domain.policy

import com.myhub.core.model.finance.Entry
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.Period
import com.myhub.core.model.finance.RecurrenceFrequency
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.MovementType
import com.myhub.core.model.reserve.Reserve
import com.myhub.core.model.reserve.ReserveWithBalance
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Porte de `tests/domain.test.js` do app legado: recorrência, aporte tudo-ou-nada e projeção. */
class FinancePolicyTest {
    private fun entry(
        id: String = "e1",
        type: EntryType = EntryType.EXPENSE,
        value: Double = 100.0,
        start: String = "2026-01-15",
        recurring: Boolean = false,
        end: String? = null,
        frequency: RecurrenceFrequency = RecurrenceFrequency.MONTHLY,
        weekdays: Set<DayOfWeek> = emptySet(),
        category: String = "Sem categoria",
        description: String = "teste",
    ) = Entry(id, type, description, category, value, LocalDate.parse(start), recurring, end?.let(LocalDate::parse), "", frequency, weekdays, "a", "a")

    private fun reserve(id: String, monthly: Double, balance: Double = 0.0, goal: Double = 0.0) =
        ReserveWithBalance(Reserve(id, id, "Casa", goal, monthly, "a", "a"), balance, 0.0, emptyList())

    private val jan = YearMonth.of(2026, 1)

    @Test
    fun oneOffAppearsOnlyInStartMonth() {
        val e = entry()
        assertEquals(1, RecurrencePolicy.occurrencesForMonth(e, jan).size)
        assertTrue(RecurrencePolicy.occurrencesForMonth(e, jan.plusMonths(1)).isEmpty())
    }

    @Test
    fun monthlyOn31ShrinksToLastDay() {
        val e = entry(start = "2026-01-31", recurring = true)
        assertEquals(LocalDate.parse("2026-02-28"), RecurrencePolicy.occurrencesForMonth(e, YearMonth.of(2026, 2)).single().date)
        assertEquals(LocalDate.parse("2026-04-30"), RecurrencePolicy.occurrencesForMonth(e, YearMonth.of(2026, 4)).single().date)
        assertEquals(LocalDate.parse("2028-02-29"), RecurrencePolicy.occurrencesForMonth(e, YearMonth.of(2028, 2)).single().date)
    }

    @Test
    fun monthlyRespectsEndDate() {
        val e = entry(start = "2026-01-15", recurring = true, end = "2026-03-10")
        assertEquals(1, RecurrencePolicy.occurrencesForMonth(e, YearMonth.of(2026, 2)).size)
        assertTrue(RecurrencePolicy.occurrencesForMonth(e, YearMonth.of(2026, 3)).isEmpty())
    }

    @Test
    fun weeklyFallsOnEveryMarkedDay() {
        val e = entry(start = "2026-01-01", recurring = true, frequency = RecurrenceFrequency.WEEKLY, weekdays = setOf(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY))
        val days = RecurrencePolicy.occurrencesForMonth(e, jan)
        assertEquals(8, days.size)
        assertTrue(days.all { it.date.dayOfWeek == DayOfWeek.MONDAY || it.date.dayOfWeek == DayOfWeek.WEDNESDAY })
    }

    @Test
    fun weeklyWithoutDaysUsesStartWeekday() {
        // 2026-01-01 é quinta: sem marcação, cai toda quinta (e não domingo, o bug do original).
        val e = entry(start = "2026-01-01", recurring = true, frequency = RecurrenceFrequency.WEEKLY)
        val days = RecurrencePolicy.occurrencesForMonth(e, jan)
        assertEquals(5, days.size)
        assertTrue(days.all { it.date.dayOfWeek == DayOfWeek.THURSDAY })
    }

    @Test
    fun periodCutsAtEdges() {
        val e = entry(start = "2026-01-01", recurring = true, frequency = RecurrenceFrequency.WEEKLY, weekdays = setOf(DayOfWeek.THURSDAY))
        val list = RecurrencePolicy.occurrencesForPeriod(e, LocalDate.parse("2026-01-10"), LocalDate.parse("2026-01-20"))
        assertEquals(listOf(LocalDate.parse("2026-01-15")), list.map { it.date })
    }

    @Test
    fun reserveBalanceIsHistorySum() {
        val movements = listOf(
            Movement("m1", "r1", LocalDate.parse("2026-01-01"), MovementType.DEPOSIT, 100.10, "", "a"),
            Movement("m2", "r1", LocalDate.parse("2026-01-02"), MovementType.DEPOSIT, 50.20, "", "a"),
            Movement("m3", "r1", LocalDate.parse("2026-01-03"), MovementType.WITHDRAW, 30.0, "", "a"),
        )
        assertEquals(120.3, FinancePolicy.reserveBalance(movements), 0.0)
        val withGoal = FinancePolicy.withBalances(listOf(Reserve("r1", "x", "Casa", 50.0, 0.0, "a", "a")), movements).single()
        assertEquals(100.0, withGoal.progress, 0.0)
        val noGoal = FinancePolicy.withBalances(listOf(Reserve("r1", "x", "Casa", 0.0, 0.0, "a", "a")), movements).single()
        assertEquals(0.0, noGoal.progress, 0.0)
    }

    @Test
    fun contributionIsAllOrNothing() {
        val entries = listOf(
            entry("in", EntryType.INCOME, 1000.0, "2026-01-05", recurring = true),
            entry("out", EntryType.EXPENSE, 700.0, "2026-01-06", recurring = true),
        )
        val period = Period.Month(jan)
        assertEquals(0.0, FinancePolicy.scheduledContributionsForPeriod(entries, listOf(reserve("r1", 500.0)), period.start, period.end), 0.0)
        assertEquals(300.0, FinancePolicy.scheduledContributionsForPeriod(entries, listOf(reserve("r1", 300.0)), period.start, period.end), 0.0)
    }

    @Test
    fun reservesCompeteInListOrder() {
        val entries = listOf(entry("in", EntryType.INCOME, 500.0, "2026-01-05", recurring = true))
        val period = Period.Month(jan)
        val total = FinancePolicy.scheduledContributionsForPeriod(entries, listOf(reserve("r1", 400.0), reserve("r2", 200.0)), period.start, period.end)
        assertEquals(400.0, total, 0.0)
    }

    @Test
    fun projectionAccumulatesNetAfterContributionsFor60Months() {
        val entries = listOf(
            entry("in", EntryType.INCOME, 1000.0, "2026-01-05", recurring = true),
            entry("out", EntryType.EXPENSE, 400.0, "2026-01-06", recurring = true),
        )
        val analytics = FinancePolicy.analytics(entries, emptyList(), emptyList(), jan, listOf(reserve("r1", 100.0, balance = 250.0)))
        assertEquals(60, analytics.projection.size)
        assertEquals(100.0, analytics.scheduledMonthlyContributions, 0.0)
        val first = analytics.projection[0]
        assertEquals(600.0, first.net, 0.0)
        assertEquals(100.0, first.contributions, 0.0)
        assertEquals(500.0, first.accumulated, 0.0)
        assertEquals(350.0, first.reserveBalance, 0.0)
        assertEquals(1500.0, analytics.projection[2].accumulated, 0.0)
        assertEquals(550.0, analytics.projection[2].reserveBalance, 0.0)
    }

    @Test
    fun baselineSumsOnlyRecurringAndOneOffsStayInHorizon() {
        val entries = listOf(
            entry("in", EntryType.INCOME, 1000.0, "2026-01-05", recurring = true),
            entry("bonus", EntryType.INCOME, 5000.0, "2026-03-10"),
            entry("old", EntryType.EXPENSE, 50.0, "2025-12-10"),
        )
        val baseline = FinancePolicy.recurringBaseline(entries, emptyList(), jan)
        assertEquals(1000.0, baseline.income, 0.0)
        assertEquals(listOf("bonus"), FinancePolicy.oneOffs(entries, jan, 12).map { it.entry.id })
    }

    @Test
    fun sumByCategorySortsDescending() {
        val occurrences = listOf(
            entry("a", value = 10.0, category = "Lazer"),
            entry("b", value = 30.0, category = "Moradia"),
            entry("c", value = 15.0, category = "Lazer"),
        ).flatMap { RecurrencePolicy.occurrencesForMonth(it, jan) }
        val totals = FinancePolicy.sumByCategory(occurrences)
        assertEquals(listOf("Moradia", "Lazer"), totals.map { it.category })
        assertEquals(25.0, totals[1].value, 0.0)
    }

    @Test
    fun periodsCoverRangeAndCustom() {
        val range = Period.Range(jan, 3)
        assertEquals(LocalDate.parse("2026-01-01"), range.start)
        assertEquals(LocalDate.parse("2026-03-31"), range.end)
        assertEquals(LocalDate.parse("2026-02-28"), Period.Month(YearMonth.of(2026, 2)).end)
    }
}
