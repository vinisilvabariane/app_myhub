package com.myhub.core.domain.usecase

import com.myhub.core.data.contract.IEntryStore
import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.domain.contract.IGetFinanceViewUseCase
import com.myhub.core.domain.policy.FinancePolicy
import com.myhub.core.model.finance.FinanceView
import com.myhub.core.model.finance.Period
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class GetFinanceViewUseCase(
    private val entries: IEntryStore, private val reserves: IReserveStore,
    private val io: CoroutineDispatcher = Dispatchers.IO,
) : IGetFinanceViewUseCase {
    override suspend fun execute(period: Period): Result<FinanceView> = withContext(io) {
        runCatching {
            FinancePolicy.view(entries.all(), reserves.reserves(), reserves.movements(), period)
        }
    }
}
