package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IEntryStore
import com.myhub.core.domain.contract.ISaveEntryUseCase
import com.myhub.core.domain.error.*
import com.myhub.core.domain.input.EntryDraft
import com.myhub.core.domain.policy.Money
import com.myhub.core.model.finance.Entry
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.RecurrenceFrequency
import java.time.Clock
import java.time.Instant
import java.util.UUID
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SaveEntryUseCase(
    private val store: IEntryStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : ISaveEntryUseCase {
    override suspend fun execute(draft: EntryDraft): Result<String> = withContext(io) {
        runCatching {
            val description = draft.description.trim()
            val value = Money.parse(draft.value)
            val start = draft.startDate
            val end = if (draft.recurring) draft.endDate else null
            val frequency = if (draft.recurring) draft.frequency else RecurrenceFrequency.MONTHLY
            val weekdays = if (draft.recurring && frequency == RecurrenceFrequency.WEEKLY) draft.weekdays else emptySet()
            require(description.isNotEmpty()) { FinanceErrors.DESCRIPTION_REQUIRED }
            require(value > 0) { FinanceErrors.VALUE_POSITIVE }
            require(start != null) { FinanceErrors.DATE_REQUIRED }
            require(end == null || !end.isBefore(start)) { FinanceErrors.END_BEFORE_START }
            require(!(draft.recurring && frequency == RecurrenceFrequency.WEEKLY && weekdays.isEmpty())) { FinanceErrors.WEEKDAY_REQUIRED }
            val now = Instant.now(clock).toString()
            val existing = draft.id.takeIf { it.isNotBlank() }?.let { requireNotNull(store.find(it)) { FinanceErrors.ENTRY_NOT_FOUND } }
            store.upsert(
                Entry(
                    id = existing?.id ?: UUID.randomUUID().toString(),
                    type = draft.type,
                    description = description,
                    category = draft.category.trim().ifEmpty { "Sem categoria" },
                    value = value,
                    startDate = start,
                    recurring = draft.recurring,
                    endDate = end,
                    notes = draft.notes.trim(),
                    recurrenceFrequency = frequency,
                    weekdays = weekdays,
                    createdAt = existing?.createdAt ?: now,
                    updatedAt = now,
                ),
            )
            if (draft.type == EntryType.INCOME) "Ganho salvo com sucesso." else "Despesa salva com sucesso."
        }
    }
}
