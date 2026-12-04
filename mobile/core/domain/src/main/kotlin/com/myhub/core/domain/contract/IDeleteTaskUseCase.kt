package com.myhub.core.domain.contract

interface IDeleteTaskUseCase {
    suspend fun execute(id: String): Result<String>
}
