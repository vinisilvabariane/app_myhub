package com.myhub.core.domain.contract

import com.myhub.core.model.task.TaskStatus

interface ISetTaskStatusUseCase {
    suspend fun execute(id: String, status: TaskStatus): Result<String>
}
