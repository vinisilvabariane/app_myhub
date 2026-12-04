package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IBackupStore
import com.myhub.core.data.contract.IEntryStore
import com.myhub.core.data.contract.IPersonStore
import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.data.contract.ITaskStore
import com.myhub.core.domain.contract.IImportCsvUseCase
import com.myhub.core.domain.policy.BackupPolicy
import java.time.Clock
import java.time.Instant
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ImportCsvUseCase(
    private val backup: IBackupStore, private val entries: IEntryStore, private val reserves: IReserveStore, private val tasks: ITaskStore, private val people: IPersonStore,
    private val clock: Clock,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IImportCsvUseCase {
    override suspend fun execute(text: String): Result<String> = withContext(io) {
        runCatching {
            BackupPolicy.import(text, Instant.now(clock).toString(), backup, entries, reserves, tasks, people)
        }
    }
}
