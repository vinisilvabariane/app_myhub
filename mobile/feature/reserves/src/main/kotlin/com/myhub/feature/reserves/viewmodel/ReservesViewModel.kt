package com.myhub.feature.reserves.viewmodel

import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.domain.contract.IDeleteMovementUseCase
import com.myhub.core.domain.contract.IDeleteReserveUseCase
import com.myhub.core.domain.contract.IGetFinanceViewUseCase
import com.myhub.core.domain.contract.IObserveChangesUseCase
import com.myhub.core.domain.contract.ISaveMovementUseCase
import com.myhub.core.domain.contract.ISaveReserveUseCase
import com.myhub.core.domain.input.MovementDraft
import com.myhub.core.domain.input.ReserveDraft
import com.myhub.core.model.finance.Period
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.ReserveWithBalance
import com.myhub.feature.reserves.state.ReservesUiState
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import java.time.LocalDate
import java.time.YearMonth
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class ReservesViewModel(
    private val getFinanceView: IGetFinanceViewUseCase,
    private val saveReserve: ISaveReserveUseCase,
    private val deleteReserve: IDeleteReserveUseCase,
    private val saveMovement: ISaveMovementUseCase,
    private val deleteMovement: IDeleteMovementUseCase,
    observeChanges: IObserveChangesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(ReservesUiState())
    val state: StateFlow<ReservesUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { observeChanges.execute().collect { refresh() } }
    }

    fun refresh() {
        viewModelScope.launch {
            getFinanceView.execute(Period.Month(YearMonth.now()))
                .onSuccess { view ->
                    _state.update {
                        it.copy(
                            reserves = view.reserves,
                            categories = view.categories.reserve,
                            saved = view.summary.saved,
                            monthlyContributions = view.analytics.scheduledMonthlyContributions,
                            loaded = true,
                        )
                    }
                }
                .onFailure { error -> _state.update { it.copy(loaded = true, message = error.message) } }
        }
    }

    fun open(reserve: ReserveWithBalance) = _state.update { it.copy(selectedId = reserve.reserve.id) }

    fun close() = _state.update { it.copy(selectedId = null) }

    fun newReserve() = _state.update { it.copy(reserveDraft = ReserveDraft(initialDate = LocalDate.now())) }

    fun editReserve(item: ReserveWithBalance) = _state.update {
        val r = item.reserve
        it.copy(reserveDraft = ReserveDraft(r.id, r.name, r.category, HubFormat.moneyInput(r.goal), "", null, HubFormat.moneyInput(r.monthlyContribution)))
    }

    fun changeReserveDraft(draft: ReserveDraft) = _state.update { it.copy(reserveDraft = draft) }

    fun saveReserveDraft() {
        val draft = _state.value.reserveDraft ?: return
        write({ saveReserve.execute(draft) }) { it.copy(reserveDraft = null) }
    }

    fun newMovement() {
        val id = _state.value.selectedId ?: return
        _state.update { it.copy(movementDraft = MovementDraft(reserveId = id, date = LocalDate.now())) }
    }

    fun changeMovementDraft(draft: MovementDraft) = _state.update { it.copy(movementDraft = draft) }

    fun saveMovementDraft() {
        val draft = _state.value.movementDraft ?: return
        write({ saveMovement.execute(draft) }) { it.copy(movementDraft = null) }
    }

    fun askDeleteReserve(item: ReserveWithBalance) = _state.update { it.copy(pendingDeleteReserve = item, reserveDraft = null) }

    fun askDeleteMovement(movement: Movement) = _state.update { it.copy(pendingDeleteMovement = movement) }

    fun confirmDelete() {
        val reserve = _state.value.pendingDeleteReserve
        val movement = _state.value.pendingDeleteMovement
        _state.update { it.copy(pendingDeleteReserve = null, pendingDeleteMovement = null) }
        when {
            reserve != null -> write({ deleteReserve.execute(reserve.reserve.id) }) {
                if (it.selectedId == reserve.reserve.id) it.copy(selectedId = null) else it
            }
            movement != null -> write({ deleteMovement.execute(movement.id) }) { it }
        }
    }

    fun dismissDialogs() = _state.update {
        it.copy(reserveDraft = null, movementDraft = null, pendingDeleteReserve = null, pendingDeleteMovement = null)
    }

    fun messageShown() = _state.update { it.copy(message = null) }

    private fun write(action: suspend () -> Result<String>, onSuccess: (ReservesUiState) -> ReservesUiState) {
        _state.update { it.copy(saving = true) }
        viewModelScope.launch {
            action()
                .onSuccess { message -> _state.update { onSuccess(it).copy(saving = false, message = message) } }
                .onFailure { error -> _state.update { it.copy(saving = false, message = error.message) } }
        }
    }
}
