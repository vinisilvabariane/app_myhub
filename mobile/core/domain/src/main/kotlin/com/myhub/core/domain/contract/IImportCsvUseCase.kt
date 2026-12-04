package com.myhub.core.domain.contract

interface IImportCsvUseCase {
    suspend fun execute(text: String): Result<String>
}
