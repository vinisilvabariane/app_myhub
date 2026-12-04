package com.myhub.core.domain.contract

import com.myhub.core.model.agenda.AgendaEvent

interface IListAgendaEventsUseCase {
    suspend fun execute(): Result<List<AgendaEvent>>
}
