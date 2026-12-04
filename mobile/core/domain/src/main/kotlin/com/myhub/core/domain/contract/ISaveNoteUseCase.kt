package com.myhub.core.domain.contract

import com.myhub.core.domain.input.NoteDraft
import com.myhub.core.model.note.Note

interface ISaveNoteUseCase {
    suspend fun execute(draft: NoteDraft): Result<String>
}
