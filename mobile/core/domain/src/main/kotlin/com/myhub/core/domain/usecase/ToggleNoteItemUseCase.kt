package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.INoteStore
import com.myhub.core.domain.contract.IToggleNoteItemUseCase
import com.myhub.core.domain.error.*
import java.time.Clock
import java.time.Instant
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ToggleNoteItemUseCase(
    private val store: INoteStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IToggleNoteItemUseCase {
    override suspend fun execute(noteId: String, itemId: String): Result<Unit> = withContext(io) {
        runCatching {
            val note = requireNotNull(store.find(noteId)) { NoteErrors.NOT_FOUND }
            val items = note.items.map { if (it.id == itemId) it.copy(done = !it.done) else it }
            store.upsert(note.copy(items = items, updatedAt = Instant.now(clock).toString()))
        }
    }
}
