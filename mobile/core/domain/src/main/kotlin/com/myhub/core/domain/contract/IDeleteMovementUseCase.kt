package com.myhub.core.domain.contract

interface IDeleteMovementUseCase {
    suspend fun execute(id: String): Result<String>
}
