package com.myhub.core.domain.contract

interface IToggleNoteItemUseCase {
    suspend fun execute(noteId: String, itemId: String): Result<Unit>
}
