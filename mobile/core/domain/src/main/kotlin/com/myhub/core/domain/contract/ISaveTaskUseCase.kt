package com.myhub.core.domain.contract

import com.myhub.core.domain.input.TaskDraft
import com.myhub.core.model.task.Task

interface ISaveTaskUseCase {
    suspend fun execute(draft: TaskDraft): Result<String>
}
