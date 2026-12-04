package com.myhub.core.model.task

import java.time.LocalDate

/** Aba `Tarefas`. `completedAt` é ISO e alimenta o histórico. */
data class Task(
    val id: String,
    val title: String,
    val description: String,
    val status: TaskStatus,
    val priority: TaskPriority,
    val dueDate: LocalDate?,
    val category: String,
    val assignee: String,
    val recurrence: Recurrence,
    val createdAt: String,
    val completedAt: String?,
)

enum class TaskStatus(val label: String) {
    TODO("Pendente"),
    DOING("Em andamento"),
    DONE("Concluída"),
    ;

    companion object {
        fun fromLabel(value: String): TaskStatus? = entries.firstOrNull { it.label == value.trim() }
    }
}

enum class TaskPriority(val label: String) {
    HIGH("Alta"),
    MEDIUM("Média"),
    LOW("Baixa"),
    ;

    companion object {
        fun fromLabel(value: String): TaskPriority? = entries.firstOrNull { it.label == value.trim() }
    }
}

/** Repetição de tarefa e de compromisso da agenda (mesmos rótulos nas duas abas). */
enum class Recurrence(val label: String) {
    NONE("Não repete"),
    WEEKLY("Semanal"),
    MONTHLY("Mensal"),
    ;

    companion object {
        fun fromLabel(value: String): Recurrence? = entries.firstOrNull { it.label == value.trim() }
    }
}

data class TaskSummary(
    val open: Int,
    val inProgress: Int,
    val overdue: Int,
    val dueToday: Int,
    val completed: Int,
)

data class TaskSection(val key: String, val title: String, val tasks: List<Task>)

data class KanbanColumn(
    val status: TaskStatus,
    val title: String,
    val hint: String,
    val tasks: List<Task>,
)

/** Tudo o que a tela de tarefas precisa, já ordenado e agrupado. */
data class TasksOverview(
    val tasks: List<Task>,
    val summary: TaskSummary,
    val columns: List<KanbanColumn>,
    val agenda: List<TaskSection>,
    val history: List<TaskSection>,
)
