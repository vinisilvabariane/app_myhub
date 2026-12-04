package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.ITaskStore
import com.myhub.core.domain.contract.IDeleteTaskUseCase
import com.myhub.core.domain.error.*
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class DeleteTaskUseCase(
    private val store: ITaskStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IDeleteTaskUseCase {
    override suspend fun execute(id: String): Result<String> = withContext(io) {
        runCatching {
            require(store.delete(id)) { TaskErrors.NOT_FOUND }
            "Tarefa removida."
        }
    }
}
