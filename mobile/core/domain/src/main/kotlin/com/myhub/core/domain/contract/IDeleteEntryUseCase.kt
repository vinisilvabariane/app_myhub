package com.myhub.core.domain.contract

interface IDeleteEntryUseCase {
    suspend fun execute(id: String): Result<String>
}
