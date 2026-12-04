package com.myhub.core.domain.input

import com.myhub.core.model.agenda.AgendaCategory
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.RecurrenceFrequency
import com.myhub.core.model.note.NoteItem
import com.myhub.core.model.reserve.MovementType
import com.myhub.core.model.task.Recurrence
import com.myhub.core.model.task.TaskPriority
import com.myhub.core.model.task.TaskStatus
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalTime

/**
 * O que os formulários enviam. Valores monetários chegam como texto digitado
 * (`1.234,56`) e são validados no caso de uso — o banco é persistência, não validador.
 * `id` vazio = criar.
 */
data class EntryDraft(
    val id: String = "",
    val type: EntryType = EntryType.EXPENSE,
    val description: String = "",
    val category: String = "",
    val value: String = "",
    val startDate: LocalDate? = null,
    val recurring: Boolean = false,
    val endDate: LocalDate? = null,
    val frequency: RecurrenceFrequency = RecurrenceFrequency.MONTHLY,
    val weekdays: Set<DayOfWeek> = emptySet(),
    val notes: String = "",
)

data class ReserveDraft(
    val id: String = "",
    val name: String = "",
    val category: String = "",
    val goal: String = "",
    val initialBalance: String = "",
    val initialDate: LocalDate? = null,
    val monthlyContribution: String = "",
)

data class MovementDraft(
    val reserveId: String = "",
    val type: MovementType = MovementType.DEPOSIT,
    val value: String = "",
    val date: LocalDate? = null,
    val notes: String = "",
)

data class TaskDraft(
    val id: String = "",
    val title: String = "",
    val description: String = "",
    val status: TaskStatus = TaskStatus.TODO,
    val priority: TaskPriority = TaskPriority.MEDIUM,
    val dueDate: LocalDate? = null,
    val recurrence: Recurrence = Recurrence.NONE,
)

data class AgendaDraft(
    val id: String = "",
    val title: String = "",
    val date: LocalDate? = null,
    val time: LocalTime? = null,
    val category: AgendaCategory = AgendaCategory.PERSONAL,
    val notes: String = "",
    val recurrence: Recurrence = Recurrence.NONE,
)

data class NoteDraft(
    val id: String = "",
    val title: String = "",
    val body: String = "",
    val items: List<NoteItem> = emptyList(),
    val pinned: Boolean = false,
)
