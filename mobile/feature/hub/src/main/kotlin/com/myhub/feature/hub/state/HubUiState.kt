package com.myhub.feature.hub.state

import com.myhub.core.model.agenda.AgendaOccurrence
import com.myhub.core.model.finance.FinanceSummary
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskSummary
import java.time.YearMonth

data class HubUiState(
    val month: YearMonth = YearMonth.now(),
    val finance: FinanceSummary? = null,
    val tasks: TaskSummary? = null,
    /** Até 3 tarefas abertas, na ordem da agenda (atrasadas, hoje, próximas). */
    val focusTasks: List<Task> = emptyList(),
    /** Próximos compromissos (7 dias). */
    val nextEvents: List<AgendaOccurrence> = emptyList(),
    val loaded: Boolean = false,
    val message: String? = null,
)

data class HubActions(
    val onMenu: () -> Unit,
    val onNewEntry: () -> Unit,
    val onOpenReserves: () -> Unit,
    val onOpenAgenda: () -> Unit,
    val onOpenNotes: () -> Unit,
    val onOpenTasks: () -> Unit,
    val onOpenReminders: () -> Unit,
    val onOpenSettings: () -> Unit,
    val onMessageShown: () -> Unit,
)
