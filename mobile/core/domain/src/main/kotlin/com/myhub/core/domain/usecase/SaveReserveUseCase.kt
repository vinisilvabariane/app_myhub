package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.domain.contract.ISaveReserveUseCase
import com.myhub.core.domain.error.*
import com.myhub.core.domain.input.ReserveDraft
import com.myhub.core.domain.policy.Money
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.MovementType
import com.myhub.core.model.reserve.Reserve
import java.time.Clock
import java.time.Instant
import java.time.LocalDate
import java.util.UUID
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SaveReserveUseCase(
    private val store: IReserveStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : ISaveReserveUseCase {
    override suspend fun execute(draft: ReserveDraft): Result<String> = withContext(io) {
        runCatching {
            val name = draft.name.trim()
            val goal = Money.parseOptional(draft.goal)
            val initial = Money.parseOptional(draft.initialBalance)
            val monthly = Money.parseOptional(draft.monthlyContribution)
            require(name.isNotEmpty()) { FinanceErrors.RESERVE_NAME_REQUIRED }
            require(!goal.isNaN() && goal >= 0) { FinanceErrors.GOAL_NEGATIVE }
            require(!initial.isNaN() && initial >= 0) { FinanceErrors.INITIAL_NEGATIVE }
            require(!monthly.isNaN() && monthly >= 0) { FinanceErrors.CONTRIBUTION_NEGATIVE }
            val now = Instant.now(clock).toString()
            val existing = draft.id.takeIf { it.isNotBlank() }?.let { requireNotNull(store.findReserve(it)) { FinanceErrors.RESERVE_NOT_FOUND } }
            val reserve = Reserve(
                id = existing?.id ?: UUID.randomUUID().toString(),
                name = name,
                category = draft.category.trim().ifEmpty { "Outros" },
                goal = goal,
                monthlyContribution = monthly,
                createdAt = existing?.createdAt ?: now,
                updatedAt = now,
            )
            // Reserva nova e saldo inicial entram juntos: sem isso a pessoa lançaria o valor duas vezes.
            val opening = if (existing == null && initial > 0) {
                Movement(UUID.randomUUID().toString(), reserve.id, draft.initialDate ?: LocalDate.now(clock), MovementType.DEPOSIT, initial, "Saldo inicial", now)
            } else null
            store.upsertReserve(reserve, opening)
            "Reserva salva com sucesso."
        }
    }
}
