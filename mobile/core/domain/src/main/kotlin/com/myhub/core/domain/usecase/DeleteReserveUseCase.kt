package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.domain.contract.IDeleteReserveUseCase
import com.myhub.core.domain.error.*
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class DeleteReserveUseCase(
    private val store: IReserveStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IDeleteReserveUseCase {
    override suspend fun execute(id: String): Result<String> = withContext(io) {
        runCatching {
            require(store.deleteReserve(id)) { FinanceErrors.RESERVE_NOT_FOUND }
            "Reserva e suas movimentações foram excluídas."
        }
    }
}
