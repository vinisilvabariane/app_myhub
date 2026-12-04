package com.myhub.feature.tasks.viewmodel

import com.myhub.core.domain.contract.IDeleteTaskUseCase
import com.myhub.core.domain.contract.IGetTasksOverviewUseCase
import com.myhub.core.domain.contract.IObserveChangesUseCase
import com.myhub.core.domain.contract.ISaveTaskUseCase
import com.myhub.core.domain.contract.ISetTaskStatusUseCase
import com.myhub.core.domain.input.TaskDraft
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskStatus
import com.myhub.feature.tasks.state.TasksUiState
import com.myhub.feature.tasks.state.TasksView
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class TasksViewModel(
    private val getOverview: IGetTasksOverviewUseCase,
    private val saveTask: ISaveTaskUseCase,
    private val setStatus: ISetTaskStatusUseCase,
    private val deleteTask: IDeleteTaskUseCase,
    observeChanges: IObserveChangesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(TasksUiState())
    val state: StateFlow<TasksUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { observeChanges.execute().collect { refresh() } }
    }

    fun refresh() {
        val search = _state.value.search
        viewModelScope.launch {
            getOverview.execute(search)
                .onSuccess { overview -> _state.update { if (it.search == search) it.copy(overview = overview, loaded = true) else it } }
                .onFailure { error -> _state.update { it.copy(loaded = true, message = error.message) } }
        }
    }

    fun changeView(view: TasksView) = _state.update { it.copy(view = view) }

    fun changeSearch(search: String) {
        _state.update { it.copy(search = search) }
        refresh()
    }

    fun newTask() = _state.update { it.copy(draft = TaskDraft()) }

    fun editTask(task: Task) = _state.update {
        it.copy(draft = TaskDraft(task.id, task.title, task.description, task.status, task.priority, task.dueDate, task.recurrence))
    }

    fun changeDraft(draft: TaskDraft) = _state.update { it.copy(draft = draft) }

    fun dismissDraft() = _state.update { it.copy(draft = null) }

    fun saveDraft() {
        val draft = _state.value.draft ?: return
        _state.update { it.copy(saving = true) }
        viewModelScope.launch {
            saveTask.execute(draft)
                .onSuccess { message -> _state.update { it.copy(saving = false, draft = null, message = message) } }
                .onFailure { error -> _state.update { it.copy(saving = false, message = error.message) } }
        }
    }

    fun move(task: Task, status: TaskStatus) {
        if (task.status == status) return
        viewModelScope.launch {
            setStatus.execute(task.id, status)
                .onSuccess { message -> _state.update { it.copy(message = message) } }
                .onFailure { error -> _state.update { it.copy(message = error.message) } }
        }
    }

    fun askDelete() {
        val id = _state.value.draft?.id?.takeIf { it.isNotBlank() } ?: return
        val task = _state.value.overview?.tasks?.firstOrNull { it.id == id } ?: return
        _state.update { it.copy(pendingDelete = task, draft = null) }
    }

    fun dismissDelete() = _state.update { it.copy(pendingDelete = null) }

    fun confirmDelete() {
        val target = _state.value.pendingDelete ?: return
        _state.update { it.copy(pendingDelete = null) }
        viewModelScope.launch {
            deleteTask.execute(target.id)
                .onSuccess { message -> _state.update { it.copy(message = message) } }
                .onFailure { error -> _state.update { it.copy(message = error.message) } }
        }
    }

    fun messageShown() = _state.update { it.copy(message = null) }
}
