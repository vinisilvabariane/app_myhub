package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.ITaskStore
import com.myhub.core.domain.contract.ISaveTaskUseCase
import com.myhub.core.domain.error.*
import com.myhub.core.domain.input.TaskDraft
import com.myhub.core.domain.policy.TaskPolicy
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskStatus
import java.time.Clock
import java.time.Instant
import java.util.UUID
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SaveTaskUseCase(
    private val store: ITaskStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : ISaveTaskUseCase {
    override suspend fun execute(draft: TaskDraft): Result<String> = withContext(io) {
        runCatching {
            val title = draft.title.trim()
            require(title.isNotEmpty()) { TaskErrors.TITLE_REQUIRED }
            val now = Instant.now(clock).toString()
            val existing = draft.id.takeIf { it.isNotBlank() }?.let { requireNotNull(store.find(it)) { TaskErrors.NOT_FOUND } }
            // `completedAt` segue o status: conclui uma vez e guarda a data; reabrir limpa.
            val completedAt = if (draft.status == TaskStatus.DONE) existing?.completedAt ?: now else null
            store.upsert(
                Task(
                    id = existing?.id ?: UUID.randomUUID().toString(),
                    title = title,
                    description = draft.description.trim(),
                    status = draft.status,
                    priority = draft.priority,
                    dueDate = draft.dueDate,
                    category = TaskPolicy.PERSONAL,
                    assignee = TaskPolicy.SELF,
                    recurrence = draft.recurrence,
                    createdAt = existing?.createdAt ?: now,
                    completedAt = completedAt,
                ),
            )
            if (existing != null) "Tarefa atualizada." else "Tarefa criada."
        }
    }
}
