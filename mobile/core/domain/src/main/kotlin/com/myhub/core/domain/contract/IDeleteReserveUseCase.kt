package com.myhub.core.domain.contract

interface IDeleteReserveUseCase {
    suspend fun execute(id: String): Result<String>
}
