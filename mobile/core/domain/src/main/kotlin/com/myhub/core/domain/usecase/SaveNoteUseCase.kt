package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.INoteStore
import com.myhub.core.domain.contract.ISaveNoteUseCase
import com.myhub.core.domain.error.*
import com.myhub.core.domain.input.NoteDraft
import com.myhub.core.model.note.Note
import java.time.Clock
import java.time.Instant
import java.util.UUID
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SaveNoteUseCase(
    private val store: INoteStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : ISaveNoteUseCase {
    override suspend fun execute(draft: NoteDraft): Result<String> = withContext(io) {
        runCatching {
            val title = draft.title.trim()
            val body = draft.body.trim()
            val items = draft.items
                .map { it.copy(id = it.id.ifBlank { UUID.randomUUID().toString() }, text = it.text.trim()) }
                .filter { it.text.isNotEmpty() }
            require(title.isNotEmpty() || body.isNotEmpty() || items.isNotEmpty()) { NoteErrors.EMPTY }
            val now = Instant.now(clock).toString()
            val existing = draft.id.takeIf { it.isNotBlank() }?.let { requireNotNull(store.find(it)) { NoteErrors.NOT_FOUND } }
            store.upsert(Note(existing?.id ?: UUID.randomUUID().toString(), title, body, items, draft.pinned, existing?.createdAt ?: now, now))
            if (existing != null) "Nota atualizada." else "Nota guardada."
        }
    }
}
