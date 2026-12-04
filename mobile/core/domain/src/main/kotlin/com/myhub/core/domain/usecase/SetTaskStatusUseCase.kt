package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.ITaskStore
import com.myhub.core.domain.contract.ISetTaskStatusUseCase
import com.myhub.core.domain.error.*
import com.myhub.core.model.task.TaskStatus
import java.time.Clock
import java.time.Instant
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SetTaskStatusUseCase(
    private val store: ITaskStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : ISetTaskStatusUseCase {
    override suspend fun execute(id: String, status: TaskStatus): Result<String> = withContext(io) {
        runCatching {
            val task = requireNotNull(store.find(id)) { TaskErrors.NOT_FOUND }
            store.upsert(task.copy(status = status, completedAt = if (status == TaskStatus.DONE) Instant.now(clock).toString() else null))
            when (status) {
                TaskStatus.DONE -> "Tarefa concluída."
                TaskStatus.DOING -> "Tarefa em andamento."
                TaskStatus.TODO -> "Tarefa movida para A fazer."
            }
        }
    }
}
