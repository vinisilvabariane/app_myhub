package com.myhub.feature.tasks.state

import com.myhub.core.domain.input.TaskDraft
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskStatus
import com.myhub.core.model.task.TasksOverview

enum class TasksView { BOARD, HISTORY }

data class TasksUiState(
    val overview: TasksOverview? = null,
    val loaded: Boolean = false,
    val view: TasksView = TasksView.BOARD,
    val search: String = "",
    val draft: TaskDraft? = null,
    val saving: Boolean = false,
    val pendingDelete: Task? = null,
    val message: String? = null,
)

data class TasksActions(
    val onMenu: () -> Unit,
    val onViewChange: (TasksView) -> Unit,
    val onSearchChange: (String) -> Unit,
    val onNewTask: () -> Unit,
    val onEditTask: (Task) -> Unit,
    val onMoveTask: (Task, TaskStatus) -> Unit,
    val onDraftChange: (TaskDraft) -> Unit,
    val onSaveDraft: () -> Unit,
    val onDismissDraft: () -> Unit,
    val onAskDelete: () -> Unit,
    val onConfirmDelete: () -> Unit,
    val onDismissDelete: () -> Unit,
    val onMessageShown: () -> Unit,
)
