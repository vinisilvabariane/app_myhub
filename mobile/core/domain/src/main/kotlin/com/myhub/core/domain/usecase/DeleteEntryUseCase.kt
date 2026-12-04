package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IEntryStore
import com.myhub.core.domain.contract.IDeleteEntryUseCase
import com.myhub.core.domain.error.*
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class DeleteEntryUseCase(
    private val store: IEntryStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IDeleteEntryUseCase {
    override suspend fun execute(id: String): Result<String> = withContext(io) {
        runCatching {
            require(store.delete(id)) { FinanceErrors.ENTRY_NOT_FOUND }
            "Lançamento excluído."
        }
    }
}
