package com.myhub.feature.agenda.viewmodel

import com.myhub.core.domain.contract.IDeleteAgendaEventUseCase
import com.myhub.core.domain.contract.IListAgendaEventsUseCase
import com.myhub.core.domain.contract.IObserveChangesUseCase
import com.myhub.core.domain.contract.ISaveAgendaEventUseCase
import com.myhub.core.domain.contract.ISyncRemindersUseCase
import com.myhub.core.domain.input.AgendaDraft
import com.myhub.core.domain.policy.AgendaPolicy
import com.myhub.core.domain.usecase.SyncRemindersUseCase
import com.myhub.core.model.agenda.AgendaEvent
import com.myhub.feature.agenda.state.AgendaUiState
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import java.time.LocalDate
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class AgendaViewModel(
    private val listEvents: IListAgendaEventsUseCase,
    private val saveEvent: ISaveAgendaEventUseCase,
    private val deleteEvent: IDeleteAgendaEventUseCase,
    private val syncReminders: ISyncRemindersUseCase,
    observeChanges: IObserveChangesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(AgendaUiState())
    val state: StateFlow<AgendaUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { observeChanges.execute().collect { refresh() } }
    }

    fun refresh() {
        viewModelScope.launch {
            listEvents.execute()
                .onSuccess { events ->
                    _state.update { recompute(it.copy(events = events, loaded = true, remindersEnabled = syncReminders.enabled())) }
                    // Lembretes ativos acompanham a agenda: qualquer mudança reagenda.
                    syncReminders.execute()
                }
                .onFailure { error -> _state.update { it.copy(loaded = true, message = error.message) } }
        }
    }

    private fun recompute(state: AgendaUiState) = state.copy(
        byDate = AgendaPolicy.byDate(state.events, state.month),
        upcoming = AgendaPolicy.upcoming(state.events, LocalDate.now(), SyncRemindersUseCase.WINDOW_DAYS),
    )

    fun changeMonth(offset: Long) = _state.update {
        val month = it.month.plusMonths(offset)
        recompute(it.copy(month = month, selectedDate = month.atDay(1)))
    }

    fun selectDate(date: LocalDate) = _state.update { it.copy(selectedDate = date) }

    fun newEvent() = _state.update { it.copy(draft = AgendaDraft(date = it.selectedDate)) }

    fun openEvent(event: AgendaEvent) = _state.update {
        it.copy(draft = AgendaDraft(event.id, event.title, event.date, event.time, event.category, event.notes, event.recurrence))
    }

    fun changeDraft(draft: AgendaDraft) = _state.update { it.copy(draft = draft) }

    fun dismissDraft() = _state.update { it.copy(draft = null) }

    fun saveDraft() {
        val draft = _state.value.draft ?: return
        _state.update { it.copy(saving = true) }
        viewModelScope.launch {
            saveEvent.execute(draft)
                .onSuccess { message -> _state.update { it.copy(saving = false, draft = null, message = message) } }
                .onFailure { error -> _state.update { it.copy(saving = false, message = error.message) } }
        }
    }

    fun askDelete() = _state.update { it.copy(pendingDelete = true) }

    fun dismissDelete() = _state.update { it.copy(pendingDelete = false) }

    fun confirmDelete() {
        val id = _state.value.draft?.id?.takeIf { it.isNotBlank() } ?: return
        _state.update { it.copy(pendingDelete = false, draft = null) }
        viewModelScope.launch {
            deleteEvent.execute(id)
                .onSuccess { message -> _state.update { it.copy(message = message) } }
                .onFailure { error -> _state.update { it.copy(message = error.message) } }
        }
    }

    /** Chamado pelo app depois do pedido de permissão de notificação. */
    fun onPermissionResult(granted: Boolean) {
        if (!granted) {
            _state.update { it.copy(remindersEnabled = false, message = "Permita as notificações nas configurações do aparelho.") }
            return
        }
        viewModelScope.launch {
            syncReminders.execute()
                .onSuccess { count ->
                    val message = if ((count ?: 0) > 0) "Lembretes ativados para $count compromisso(s)." else "Lembretes ativados."
                    _state.update { it.copy(remindersEnabled = syncReminders.enabled(), message = message) }
                }
                .onFailure { _state.update { it.copy(message = "Não foi possível ativar os lembretes.") } }
        }
    }

    fun messageShown() = _state.update { it.copy(message = null) }
}
