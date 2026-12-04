package com.myhub.core.domain.contract

import com.myhub.core.domain.input.EntryDraft
import com.myhub.core.model.finance.Entry

interface ISaveEntryUseCase {
    suspend fun execute(draft: EntryDraft): Result<String>
}
