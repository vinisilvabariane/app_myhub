package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.INoteStore
import com.myhub.core.domain.contract.IDeleteNoteUseCase
import com.myhub.core.domain.error.*
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class DeleteNoteUseCase(
    private val store: INoteStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IDeleteNoteUseCase {
    override suspend fun execute(id: String): Result<String> = withContext(io) {
        runCatching {
            require(store.delete(id)) { NoteErrors.NOT_FOUND }
            "Nota removida."
        }
    }
}
