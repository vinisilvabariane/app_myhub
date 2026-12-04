package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.INoteStore
import com.myhub.core.domain.contract.IListNotesUseCase
import com.myhub.core.model.note.Note
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ListNotesUseCase(
    private val store: INoteStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IListNotesUseCase {
    override suspend fun execute(): Result<List<Note>> = withContext(io) {
        runCatching {
            store.all()
        }
    }
}
