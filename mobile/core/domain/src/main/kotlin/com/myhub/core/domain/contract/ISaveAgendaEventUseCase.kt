package com.myhub.core.domain.contract

import com.myhub.core.domain.input.AgendaDraft

interface ISaveAgendaEventUseCase {
    suspend fun execute(draft: AgendaDraft): Result<String>
}
