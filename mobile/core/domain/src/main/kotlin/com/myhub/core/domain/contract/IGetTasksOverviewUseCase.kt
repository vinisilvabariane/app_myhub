package com.myhub.core.domain.contract

import com.myhub.core.model.task.TasksOverview

interface IGetTasksOverviewUseCase {
    suspend fun execute(search: String): Result<TasksOverview>
}
