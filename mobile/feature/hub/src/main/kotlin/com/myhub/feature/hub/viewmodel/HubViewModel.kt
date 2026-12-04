package com.myhub.feature.hub.viewmodel

import com.myhub.core.domain.contract.IGetFinanceViewUseCase
import com.myhub.core.domain.contract.IGetTasksOverviewUseCase
import com.myhub.core.domain.contract.IListAgendaEventsUseCase
import com.myhub.core.domain.contract.IObserveChangesUseCase
import com.myhub.core.domain.policy.AgendaPolicy
import com.myhub.core.model.finance.Period
import com.myhub.feature.hub.state.HubUiState
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import java.time.LocalDate
import java.time.YearMonth
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class HubViewModel(
    private val getFinanceView: IGetFinanceViewUseCase,
    private val getTasksOverview: IGetTasksOverviewUseCase,
    private val listAgendaEvents: IListAgendaEventsUseCase,
    observeChanges: IObserveChangesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(HubUiState())
    val state: StateFlow<HubUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { observeChanges.execute().collect { refresh() } }
    }

    fun refresh() {
        val month = YearMonth.now()
        viewModelScope.launch {
            val finance = getFinanceView.execute(Period.Month(month))
            val tasks = getTasksOverview.execute("")
            val events = listAgendaEvents.execute()
            val error = listOf(finance, tasks, events).firstNotNullOfOrNull { it.exceptionOrNull()?.message }
            val today = LocalDate.now()
            _state.update { state ->
                state.copy(
                    month = month,
                    finance = finance.getOrNull()?.summary,
                    tasks = tasks.getOrNull()?.summary,
                    focusTasks = tasks.getOrNull()?.agenda?.flatMap { it.tasks }?.take(3).orEmpty(),
                    nextEvents = events.getOrNull()?.let { AgendaPolicy.upcoming(it, today, 7).flatMap { day -> day.second } }?.take(3).orEmpty(),
                    loaded = true,
                    message = error ?: state.message,
                )
            }
        }
    }

    fun messageShown() = _state.update { it.copy(message = null) }
}
