package com.myhub.core.domain.contract

interface IExportBackupUseCase {
    suspend fun execute(): Result<String>
}
