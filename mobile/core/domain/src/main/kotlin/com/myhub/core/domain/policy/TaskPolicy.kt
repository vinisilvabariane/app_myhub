package com.myhub.core.domain.policy

import com.myhub.core.model.task.KanbanColumn
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskPriority
import com.myhub.core.model.task.TaskSection
import com.myhub.core.model.task.TaskStatus
import com.myhub.core.model.task.TaskSummary
import com.myhub.core.model.task.TasksOverview
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/** Resumo, quadro Kanban e histórico de tarefas. Só tarefas pessoais entram. */
object TaskPolicy {
    const val SELF = "Eu"
    const val PERSONAL = "Pessoal"

    fun isPersonal(task: Task): Boolean = task.assignee == SELF || task.category == PERSONAL

    fun isOpen(task: Task): Boolean = task.status != TaskStatus.DONE

    fun isOverdue(task: Task, today: LocalDate): Boolean = isOpen(task) && task.dueDate?.isBefore(today) == true

    private val priorityOrder = mapOf(TaskPriority.HIGH to 0, TaskPriority.MEDIUM to 1, TaskPriority.LOW to 2)

    /** Prazo mais próximo primeiro (sem prazo no fim), depois prioridade e criação. */
    val ORDER: Comparator<Task> = compareBy<Task> { it.dueDate ?: LocalDate.MAX }
        .thenBy { priorityOrder.getValue(it.priority) }
        .thenBy { it.createdAt }

    private val RECENT_DONE: Comparator<Task> = compareByDescending { it.completedAt.orEmpty() }

    fun matches(task: Task, search: String): Boolean {
        val query = search.trim().lowercase()
        return query.isEmpty() || "${task.title} ${task.description}".lowercase().contains(query)
    }

    /** Dia local em que a tarefa foi concluída; aceita ISO completo ou só a data. */
    fun completionDay(task: Task, zone: ZoneId): LocalDate? {
        val raw = task.completedAt ?: return null
        return runCatching { Instant.parse(raw).atZone(zone).toLocalDate() }.getOrNull()
            ?: runCatching { LocalDate.parse(raw.take(10)) }.getOrNull()
    }

    fun summary(tasks: List<Task>, today: LocalDate): TaskSummary {
        val personal = tasks.filter(::isPersonal)
        val open = personal.filter(::isOpen)
        return TaskSummary(
            open = open.size,
            inProgress = open.count { it.status == TaskStatus.DOING },
            overdue = open.count { isOverdue(it, today) },
            dueToday = open.count { it.dueDate == today },
            completed = personal.size - open.size,
        )
    }

    fun columns(tasks: List<Task>): List<KanbanColumn> = listOf(
        KanbanColumn(TaskStatus.TODO, "A fazer", "O que ainda não começou", tasks.filter { it.status == TaskStatus.TODO }.sortedWith(ORDER)),
        KanbanColumn(TaskStatus.DOING, "Em andamento", "Seu foco agora", tasks.filter { it.status == TaskStatus.DOING }.sortedWith(ORDER)),
        KanbanColumn(TaskStatus.DONE, "Concluídas", "As mais recentes", tasks.filter { it.status == TaskStatus.DONE }.sortedWith(RECENT_DONE)),
    )

    fun agendaSections(tasks: List<Task>, today: LocalDate): List<TaskSection> {
        val open = tasks.filter(::isOpen).sortedWith(ORDER)
        return listOf(
            TaskSection("overdue", "Atrasadas", open.filter { isOverdue(it, today) }),
            TaskSection("today", "Hoje", open.filter { it.dueDate == today }),
            TaskSection("upcoming", "Próximas", open.filter { it.dueDate?.isAfter(today) == true }),
            TaskSection("unscheduled", "Sem data", open.filter { it.dueDate == null }),
        ).filter { it.tasks.isNotEmpty() }
    }

    fun historySections(tasks: List<Task>, today: LocalDate, zone: ZoneId): List<TaskSection> {
        val done = tasks.filterNot(::isOpen).sortedWith(RECENT_DONE)
        val weekStart = today.minusDays(6)
        return listOf(
            TaskSection("completed-today", "Concluídas hoje", done.filter { completionDay(it, zone) == today }),
            TaskSection("completed-week", "Últimos 7 dias", done.filter { completionDay(it, zone)?.let { d -> d < today && d >= weekStart } == true }),
            TaskSection("completed-old", "Mais antigas", done.filter { completionDay(it, zone)?.let { d -> d < weekStart } ?: true }),
        ).filter { it.tasks.isNotEmpty() }
    }

    fun overview(all: List<Task>, search: String, today: LocalDate, zone: ZoneId): TasksOverview {
        val personal = all.filter(::isPersonal).sortedWith(ORDER)
        val visible = personal.filter { matches(it, search) }
        return TasksOverview(
            tasks = personal,
            summary = summary(personal, today),
            columns = columns(visible),
            agenda = agendaSections(visible, today),
            history = historySections(visible, today, zone),
        )
    }

    /** Quantos cartões concluídos o quadro mostra; o resto fica no histórico. */
    const val DONE_COLUMN_PREVIEW = 8
}
