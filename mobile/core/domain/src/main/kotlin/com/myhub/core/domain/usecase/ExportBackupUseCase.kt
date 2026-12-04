package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IBackupStore
import com.myhub.core.domain.contract.IExportBackupUseCase
import com.myhub.core.domain.policy.BackupPolicy
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ExportBackupUseCase(
    private val backup: IBackupStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IExportBackupUseCase {
    override suspend fun execute(): Result<String> = withContext(io) {
        runCatching {
            BackupPolicy.export(backup.export())
        }
    }
}
