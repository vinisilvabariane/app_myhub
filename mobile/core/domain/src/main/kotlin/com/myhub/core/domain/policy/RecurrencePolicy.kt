package com.myhub.core.domain.policy

import com.myhub.core.model.finance.Entry
import com.myhub.core.model.finance.EntryOccurrence
import com.myhub.core.model.finance.RecurrenceFrequency
import java.time.LocalDate
import java.time.YearMonth

/**
 * Porte de `getOccurrencesForMonth_` e `getOccurrencesForPeriod_`.
 *
 * - não recorrente aparece só no mês da data inicial;
 * - mensal cai no mesmo dia do mês, limitado ao último dia (31 vira 28/29/30);
 * - semanal cai em cada dia marcado; sem marcação usa o dia da semana da data inicial;
 * - data final vazia = recorrência sem fim.
 */
object RecurrencePolicy {
    fun occurrencesForMonth(entry: Entry, month: YearMonth): List<EntryOccurrence> {
        val startMonth = YearMonth.from(entry.startDate)
        val end = entry.endDate

        if (!entry.recurring) {
            return if (startMonth == month) listOf(EntryOccurrence(entry, entry.startDate)) else emptyList()
        }
        if (month < startMonth || (end != null && month > YearMonth.from(end))) return emptyList()

        if (entry.recurrenceFrequency != RecurrenceFrequency.WEEKLY) {
            val day = minOf(entry.startDate.dayOfMonth, month.lengthOfMonth())
            val date = month.atDay(day)
            val inRange = !date.isBefore(entry.startDate) && (end == null || !date.isAfter(end))
            return if (inRange) listOf(EntryOccurrence(entry, date)) else emptyList()
        }

        val weekdays = entry.weekdays.ifEmpty { setOf(entry.startDate.dayOfWeek) }
        return (1..month.lengthOfMonth())
            .map(month::atDay)
            .filter { !it.isBefore(entry.startDate) && (end == null || !it.isAfter(end)) && it.dayOfWeek in weekdays }
            .map { EntryOccurrence(entry, it) }
    }

    fun occurrencesForPeriod(entry: Entry, start: LocalDate, end: LocalDate): List<EntryOccurrence> =
        months(YearMonth.from(start), YearMonth.from(end))
            .flatMap { occurrencesForMonth(entry, it) }
            .filter { !it.date.isBefore(start) && !it.date.isAfter(end) }

    fun expand(entries: List<Entry>, start: LocalDate, end: LocalDate): List<EntryOccurrence> =
        entries.flatMap { occurrencesForPeriod(it, start, end) }.sortedWith(ORDER)

    /** Porte de `sortEntries_`. */
    val ORDER: Comparator<EntryOccurrence> = compareBy<EntryOccurrence> { it.date }.thenBy { it.entry.description }

    fun months(first: YearMonth, last: YearMonth): List<YearMonth> =
        generateSequence(first) { it.plusMonths(1) }.takeWhile { it <= last }.toList()
}
