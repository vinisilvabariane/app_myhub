package com.myhub.core.domain.contract

import kotlinx.coroutines.flow.StateFlow

/** Versão do banco: muda a cada escrita. As telas recarregam quando ela muda. */
interface IObserveChangesUseCase {
    fun execute(): StateFlow<Long>
}
