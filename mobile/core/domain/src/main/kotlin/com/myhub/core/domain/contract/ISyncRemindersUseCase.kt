package com.myhub.core.domain.contract

interface ISyncRemindersUseCase {
    /** Reagenda os lembretes. `null` quando as notificações não estão permitidas. */
    suspend fun execute(): Result<Int?>

    fun enabled(): Boolean
}
