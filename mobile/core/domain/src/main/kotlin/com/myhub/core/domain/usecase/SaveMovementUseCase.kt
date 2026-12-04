package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.domain.contract.ISaveMovementUseCase
import com.myhub.core.domain.error.*
import com.myhub.core.domain.input.MovementDraft
import com.myhub.core.domain.policy.FinancePolicy
import com.myhub.core.domain.policy.Money
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.MovementType
import java.time.Clock
import java.time.Instant
import java.util.UUID
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SaveMovementUseCase(
    private val store: IReserveStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : ISaveMovementUseCase {
    override suspend fun execute(draft: MovementDraft): Result<String> = withContext(io) {
        runCatching {
            val value = Money.parse(draft.value)
            val date = draft.date
            requireNotNull(store.findReserve(draft.reserveId)) { FinanceErrors.RESERVE_NOT_FOUND }
            require(value > 0) { FinanceErrors.VALUE_POSITIVE }
            require(date != null) { FinanceErrors.DATE_REQUIRED }
            if (draft.type == MovementType.WITHDRAW) {
                require(value <= FinancePolicy.reserveBalance(store.movementsOf(draft.reserveId))) { FinanceErrors.WITHDRAW_OVER_BALANCE }
            }
            store.upsertMovement(
                Movement(UUID.randomUUID().toString(), draft.reserveId, date, draft.type, value, draft.notes.trim(), Instant.now(clock).toString()),
            )
            if (draft.type == MovementType.DEPOSIT) "Valor adicionado à reserva." else "Valor retirado da reserva."
        }
    }
}
