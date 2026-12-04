package com.myhub.core.domain.contract

import com.myhub.core.model.finance.FinanceView
import com.myhub.core.model.finance.Period

interface IGetFinanceViewUseCase {
    suspend fun execute(period: Period): Result<FinanceView>
}
