package com.myhub.feature.finance.viewmodel

import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.domain.contract.IDeleteEntryUseCase
import com.myhub.core.domain.contract.IGetFinanceViewUseCase
import com.myhub.core.domain.contract.IObserveChangesUseCase
import com.myhub.core.domain.contract.ISaveEntryUseCase
import com.myhub.core.domain.input.EntryDraft
import com.myhub.core.model.finance.EntryOccurrence
import com.myhub.core.model.finance.EntryType
import com.myhub.feature.finance.state.FinanceUiState
import com.myhub.feature.finance.state.Horizon
import com.myhub.feature.finance.state.PeriodSelection
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import java.time.LocalDate
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class FinanceViewModel(
    private val getFinanceView: IGetFinanceViewUseCase,
    private val saveEntry: ISaveEntryUseCase,
    private val deleteEntry: IDeleteEntryUseCase,
    observeChanges: IObserveChangesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(FinanceUiState())
    val state: StateFlow<FinanceUiState> = _state.asStateFlow()

    init {
        // A versão do banco emite na assinatura e a cada escrita: substitui o "recarregar na mão".
        viewModelScope.launch { observeChanges.execute().collect { refresh() } }
    }

    fun refresh() {
        val period = _state.value.selection.toPeriod()
        viewModelScope.launch {
            getFinanceView.execute(period)
                .onSuccess { view ->
                    val occurrences = (view.incomeEntries + view.expenseEntries).sortedBy { it.date }
                    _state.update { it.copy(view = view, occurrences = occurrences, loaded = true) }
                }
                .onFailure { error -> _state.update { it.copy(loaded = true, message = error.message) } }
        }
    }

    fun changeSelection(selection: PeriodSelection) {
        _state.update { it.copy(selection = selection) }
        refresh()
    }

    fun changeHorizon(horizon: Horizon) = _state.update { it.copy(horizon = horizon) }

    fun newEntry(type: EntryType) = _state.update { it.copy(draft = EntryDraft(type = type, startDate = LocalDate.now())) }

    fun editEntry(occurrence: EntryOccurrence) {
        val e = occurrence.entry
        _state.update {
            it.copy(
                draft = EntryDraft(
                    id = e.id,
                    type = e.type,
                    description = e.description,
                    category = e.category,
                    value = HubFormat.moneyInput(e.value),
                    startDate = e.startDate,
                    recurring = e.recurring,
                    endDate = e.endDate,
                    frequency = e.recurrenceFrequency,
                    weekdays = e.weekdays,
                    notes = e.notes,
                ),
            )
        }
    }

    fun changeDraft(draft: EntryDraft) = _state.update { it.copy(draft = draft) }

    fun dismissDraft() = _state.update { it.copy(draft = null) }

    fun saveDraft() {
        val draft = _state.value.draft ?: return
        _state.update { it.copy(saving = true) }
        viewModelScope.launch {
            saveEntry.execute(draft)
                .onSuccess { message -> _state.update { it.copy(saving = false, draft = null, message = message) } }
                .onFailure { error -> _state.update { it.copy(saving = false, message = error.message) } }
        }
    }

    fun askDelete(occurrence: EntryOccurrence) = _state.update { it.copy(pendingDelete = occurrence) }

    fun dismissDelete() = _state.update { it.copy(pendingDelete = null) }

    fun confirmDelete() {
        val target = _state.value.pendingDelete ?: return
        _state.update { it.copy(pendingDelete = null, draft = null) }
        viewModelScope.launch {
            deleteEntry.execute(target.entry.id)
                .onSuccess { message -> _state.update { it.copy(message = message) } }
                .onFailure { error -> _state.update { it.copy(message = error.message) } }
        }
    }

    fun messageShown() = _state.update { it.copy(message = null) }
}
