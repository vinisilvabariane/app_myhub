package com.myhub.core.data.store

import com.myhub.core.data.contract.IDataChanges
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

class DataChanges : IDataChanges {
    private val _version = MutableStateFlow(0L)
    override val version: StateFlow<Long> = _version.asStateFlow()

    override fun notifyChanged() = _version.update { it + 1 }
}
