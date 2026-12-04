package com.myhub.core.domain.contract

interface IDeleteNoteUseCase {
    suspend fun execute(id: String): Result<String>
}
