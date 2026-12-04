package com.myhub.core.domain.policy

import com.myhub.core.model.agenda.AgendaEvent
import com.myhub.core.model.agenda.AgendaOccurrence
import com.myhub.core.model.task.Recurrence
import java.time.LocalDate
import java.time.LocalTime
import java.time.YearMonth

/**
 * Expansão dos compromissos recorrentes. O evento guarda uma única data (a âncora) e a
 * tela precisa de todas as ocorrências do mês — senão "toda quarta" só aparece uma vez.
 */
object AgendaPolicy {
    fun occurrencesForMonth(event: AgendaEvent, month: YearMonth): List<LocalDate> {
        val anchorMonth = YearMonth.from(event.date)
        return when (event.recurrence) {
            Recurrence.NONE -> if (anchorMonth == month) listOf(event.date) else emptyList()
            Recurrence.MONTHLY -> {
                if (month < anchorMonth) return emptyList()
                val date = month.atDay(minOf(event.date.dayOfMonth, month.lengthOfMonth()))
                if (date.isBefore(event.date)) emptyList() else listOf(date)
            }
            Recurrence.WEEKLY -> {
                if (month < anchorMonth) return emptyList()
                (1..month.lengthOfMonth()).map(month::atDay)
                    .filter { !it.isBefore(event.date) && it.dayOfWeek == event.date.dayOfWeek }
            }
        }
    }

    private val ORDER: Comparator<AgendaOccurrence> =
        compareBy<AgendaOccurrence> { it.event.time ?: LocalTime.MIN }.thenBy { it.event.title }

    /** `data -> ocorrências` do mês, ordenadas por horário (dia inteiro primeiro). */
    fun byDate(events: List<AgendaEvent>, month: YearMonth): Map<LocalDate, List<AgendaOccurrence>> =
        events.flatMap { event -> occurrencesForMonth(event, month).map { AgendaOccurrence(event, it) } }
            .groupBy { it.date }
            .mapValues { (_, list) -> list.sortedWith(ORDER) }

    /** Ocorrências de hoje até `days` dias à frente, agrupadas por data. */
    fun upcoming(events: List<AgendaEvent>, today: LocalDate, days: Int): List<Pair<LocalDate, List<AgendaOccurrence>>> {
        val limit = today.plusDays(days.toLong())
        return RecurrencePolicy.months(YearMonth.from(today), YearMonth.from(limit))
            .flatMap { byDate(events, it).entries }
            .filter { !it.key.isBefore(today) && !it.key.isAfter(limit) }
            .sortedBy { it.key }
            .map { it.key to it.value }
    }
}
