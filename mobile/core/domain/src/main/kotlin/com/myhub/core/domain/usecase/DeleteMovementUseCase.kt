package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.domain.contract.IDeleteMovementUseCase
import com.myhub.core.domain.error.*
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class DeleteMovementUseCase(
    private val store: IReserveStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IDeleteMovementUseCase {
    override suspend fun execute(id: String): Result<String> = withContext(io) {
        runCatching {
            require(store.deleteMovement(id)) { FinanceErrors.MOVEMENT_NOT_FOUND }
            "Movimentação excluída."
        }
    }
}
