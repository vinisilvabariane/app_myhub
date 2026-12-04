package com.myhub.core.domain.contract

interface IDeleteAgendaEventUseCase {
    suspend fun execute(id: String): Result<String>
}
