package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IDataChanges
import com.myhub.core.domain.contract.IObserveChangesUseCase
import kotlinx.coroutines.flow.StateFlow

class ObserveChangesUseCase(private val changes: IDataChanges) : IObserveChangesUseCase {
    override fun execute(): StateFlow<Long> = changes.version
}
