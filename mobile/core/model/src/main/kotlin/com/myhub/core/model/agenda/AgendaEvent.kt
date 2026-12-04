package com.myhub.core.model.agenda

import com.myhub.core.model.task.Recurrence
import java.time.LocalDate
import java.time.LocalTime

/** Compromisso da Agenda. `time` nulo = dia inteiro. `date` é a âncora da recorrência. */
data class AgendaEvent(
    val id: String,
    val title: String,
    val date: LocalDate,
    val time: LocalTime?,
    val category: AgendaCategory,
    val notes: String,
    val recurrence: Recurrence,
    val createdAt: String,
    val updatedAt: String,
)

enum class AgendaCategory(val label: String) {
    PERSONAL("Pessoal"),
    WORK("Trabalho"),
    HEALTH("Saúde"),
    HOME("Casa"),
    OTHER("Outro"),
    ;

    companion object {
        fun fromLabel(value: String): AgendaCategory? = entries.firstOrNull { it.label == value.trim() }
    }
}

/** Uma ocorrência concreta (recorrentes geram várias por mês). */
data class AgendaOccurrence(val event: AgendaEvent, val date: LocalDate)
