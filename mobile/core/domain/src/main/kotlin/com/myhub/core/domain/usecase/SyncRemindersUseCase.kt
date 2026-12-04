package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IAgendaStore
import com.myhub.core.domain.contract.IReminderScheduler
import com.myhub.core.domain.contract.ISyncRemindersUseCase
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * "Cancela tudo e reagenda a janela": editar ou apagar um compromisso nunca deixa um
 * lembrete órfão.
 */
class SyncRemindersUseCase(
    private val store: IAgendaStore,
    private val scheduler: IReminderScheduler,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : ISyncRemindersUseCase {
    override fun enabled(): Boolean = scheduler.canNotify()

    override suspend fun execute(): Result<Int?> = withContext(io) {
        runCatching { if (scheduler.canNotify()) scheduler.reschedule(store.all(), WINDOW_DAYS) else null }
    }

    companion object {
        const val WINDOW_DAYS = 30
    }
}
