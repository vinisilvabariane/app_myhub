package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IAgendaStore
import com.myhub.core.domain.contract.IDeleteAgendaEventUseCase
import com.myhub.core.domain.error.*
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class DeleteAgendaEventUseCase(
    private val store: IAgendaStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IDeleteAgendaEventUseCase {
    override suspend fun execute(id: String): Result<String> = withContext(io) {
        runCatching {
            require(store.delete(id)) { AgendaErrors.NOT_FOUND }
            "Compromisso removido."
        }
    }
}
