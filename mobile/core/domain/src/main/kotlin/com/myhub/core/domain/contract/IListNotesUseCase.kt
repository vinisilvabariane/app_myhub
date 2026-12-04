package com.myhub.core.domain.contract

import com.myhub.core.model.note.Note

interface IListNotesUseCase {
    suspend fun execute(): Result<List<Note>>
}
