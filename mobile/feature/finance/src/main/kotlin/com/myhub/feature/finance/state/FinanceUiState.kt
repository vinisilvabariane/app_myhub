package com.myhub.feature.finance.state

import com.myhub.core.domain.input.EntryDraft
import com.myhub.core.model.finance.EntryOccurrence
import com.myhub.core.model.finance.FinanceView
import com.myhub.core.model.finance.Period
import java.time.LocalDate
import java.time.YearMonth

enum class PeriodMode { MONTH, RANGE, CUSTOM }

/** O que o seletor de período guarda; vira um [Period] já validado. */
data class PeriodSelection(
    val mode: PeriodMode = PeriodMode.MONTH,
    val month: YearMonth = YearMonth.now(),
    val months: Int = 3,
    val start: LocalDate? = null,
    val end: LocalDate? = null,
) {
    fun toPeriod(): Period = when {
        mode == PeriodMode.RANGE -> Period.Range(month, months)
        mode == PeriodMode.CUSTOM && start != null && end != null && !end.isBefore(start) -> Period.Custom(month, start, end)
        else -> Period.Month(month)
    }
}

/** Horizonte das análises. */
enum class Horizon(val months: Int, val label: String) {
    ONE_YEAR(12, "1 ano"),
    TWO_YEARS(24, "2 anos"),
    FIVE_YEARS(60, "5 anos"),
}

data class FinanceUiState(
    val selection: PeriodSelection = PeriodSelection(),
    val view: FinanceView? = null,
    val loaded: Boolean = false,
    /** Lançamentos do período em ordem de data. */
    val occurrences: List<EntryOccurrence> = emptyList(),
    /** Não nulo = folha de lançamento aberta. */
    val draft: EntryDraft? = null,
    val saving: Boolean = false,
    val pendingDelete: EntryOccurrence? = null,
    val horizon: Horizon = Horizon.ONE_YEAR,
    val message: String? = null,
)
