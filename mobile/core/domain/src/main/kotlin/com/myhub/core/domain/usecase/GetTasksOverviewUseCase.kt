package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.ITaskStore
import com.myhub.core.domain.contract.IGetTasksOverviewUseCase
import com.myhub.core.domain.policy.TaskPolicy
import com.myhub.core.model.task.TasksOverview
import java.time.Clock
import java.time.LocalDate
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class GetTasksOverviewUseCase(
    private val store: ITaskStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IGetTasksOverviewUseCase {
    override suspend fun execute(search: String): Result<TasksOverview> = withContext(io) {
        runCatching {
            TaskPolicy.overview(store.all(), search, LocalDate.now(clock), clock.zone)
        }
    }
}
