package com.myhub.core.model.finance

import com.myhub.core.model.reserve.ReserveWithBalance
import java.time.LocalDate
import java.time.YearMonth

data class FinanceSummary(
    val income: Double,
    val expense: Double,
    val contributions: Double,
    val balance: Double,
    val saved: Double,
)

data class CategoryTotal(val category: String, val value: Double)

data class ProjectionMonth(
    val month: YearMonth,
    val income: Double,
    val expense: Double,
    val net: Double,
    val contributions: Double,
    val netAfterContributions: Double,
    val accumulated: Double,
    val reserveBalance: Double,
)

/** O "mês típico": só o que se repete todo mês. */
data class RecurringBaseline(
    val income: Double,
    val expense: Double,
    val contributions: Double,
    val net: Double,
)

data class FinanceAnalytics(
    val incomeByCategory: List<CategoryTotal>,
    val expenseByCategory: List<CategoryTotal>,
    val projection: List<ProjectionMonth>,
    val scheduledMonthlyContributions: Double,
    val recurringBaseline: RecurringBaseline,
    val oneOffs: List<EntryOccurrence>,
)

data class FinanceCategories(
    val income: List<String>,
    val expense: List<String>,
    val reserve: List<String>,
)

/** View model único do módulo financeiro, como o `getAppData` do Apps Script. */
data class FinanceView(
    val period: Period,
    val summary: FinanceSummary,
    val incomeEntries: List<EntryOccurrence>,
    val expenseEntries: List<EntryOccurrence>,
    val reserves: List<ReserveWithBalance>,
    val analytics: FinanceAnalytics,
    val categories: FinanceCategories,
)

/** Período selecionado: um mês, N meses a partir de um mês, ou intervalo livre. */
sealed interface Period {
    val month: YearMonth
    val start: LocalDate
    val end: LocalDate

    data class Month(override val month: YearMonth) : Period {
        override val start: LocalDate get() = month.atDay(1)
        override val end: LocalDate get() = month.atEndOfMonth()
    }

    data class Range(override val month: YearMonth, val months: Int) : Period {
        override val start: LocalDate get() = month.atDay(1)
        override val end: LocalDate get() = month.plusMonths((months - 1).toLong()).atEndOfMonth()
    }

    data class Custom(override val month: YearMonth, override val start: LocalDate, override val end: LocalDate) : Period
}
