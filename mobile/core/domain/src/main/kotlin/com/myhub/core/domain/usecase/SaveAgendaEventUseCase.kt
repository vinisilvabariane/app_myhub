package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IAgendaStore
import com.myhub.core.domain.contract.ISaveAgendaEventUseCase
import com.myhub.core.domain.error.*
import com.myhub.core.domain.input.AgendaDraft
import com.myhub.core.model.agenda.AgendaEvent
import java.time.Clock
import java.time.Instant
import java.util.UUID
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SaveAgendaEventUseCase(
    private val store: IAgendaStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : ISaveAgendaEventUseCase {
    override suspend fun execute(draft: AgendaDraft): Result<String> = withContext(io) {
        runCatching {
            val title = draft.title.trim()
            val date = draft.date
            require(title.isNotEmpty()) { AgendaErrors.TITLE_REQUIRED }
            require(date != null) { AgendaErrors.DATE_REQUIRED }
            val now = Instant.now(clock).toString()
            val existing = draft.id.takeIf { it.isNotBlank() }?.let { requireNotNull(store.find(it)) { AgendaErrors.NOT_FOUND } }
            store.upsert(
                AgendaEvent(
                    id = existing?.id ?: UUID.randomUUID().toString(),
                    title = title,
                    date = date,
                    time = draft.time,
                    category = draft.category,
                    notes = draft.notes.trim(),
                    recurrence = draft.recurrence,
                    createdAt = existing?.createdAt ?: now,
                    updatedAt = now,
                ),
            )
            if (existing != null) "Compromisso atualizado." else "Compromisso criado."
        }
    }
}
