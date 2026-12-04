package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IAgendaStore
import com.myhub.core.domain.contract.IListAgendaEventsUseCase
import com.myhub.core.model.agenda.AgendaEvent
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ListAgendaEventsUseCase(
    private val store: IAgendaStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IListAgendaEventsUseCase {
    override suspend fun execute(): Result<List<AgendaEvent>> = withContext(io) {
        runCatching {
            store.all()
        }
    }
}
