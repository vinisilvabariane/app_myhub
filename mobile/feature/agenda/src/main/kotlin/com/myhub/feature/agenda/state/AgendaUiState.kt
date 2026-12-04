package com.myhub.feature.agenda.state

import com.myhub.core.domain.input.AgendaDraft
import com.myhub.core.model.agenda.AgendaEvent
import com.myhub.core.model.agenda.AgendaOccurrence
import java.time.LocalDate
import java.time.YearMonth

data class AgendaUiState(
    val month: YearMonth = YearMonth.now(),
    val selectedDate: LocalDate = LocalDate.now(),
    val events: List<AgendaEvent> = emptyList(),
    /** Ocorrências do mês visível, já expandidas as recorrentes. */
    val byDate: Map<LocalDate, List<AgendaOccurrence>> = emptyMap(),
    /** Próximos 30 dias, para a tela de lembretes. */
    val upcoming: List<Pair<LocalDate, List<AgendaOccurrence>>> = emptyList(),
    val loaded: Boolean = false,
    val remindersEnabled: Boolean = false,
    val draft: AgendaDraft? = null,
    val saving: Boolean = false,
    val pendingDelete: Boolean = false,
    val message: String? = null,
)

data class AgendaActions(
    val onMenu: () -> Unit,
    val onChangeMonth: (Long) -> Unit,
    val onSelectDate: (LocalDate) -> Unit,
    val onNewEvent: () -> Unit,
    val onOpenEvent: (AgendaEvent) -> Unit,
    val onDraftChange: (AgendaDraft) -> Unit,
    val onSaveDraft: () -> Unit,
    val onDismissDraft: () -> Unit,
    val onAskDelete: () -> Unit,
    val onConfirmDelete: () -> Unit,
    val onDismissDelete: () -> Unit,
    val onOpenReminders: () -> Unit,
    val onMessageShown: () -> Unit,
)

data class RemindersActions(
    val onMenu: () -> Unit,
    val onBack: () -> Unit,
    val onEnable: () -> Unit,
    val onMessageShown: () -> Unit,
)
