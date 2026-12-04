package com.myhub.core.domain.contract

import com.myhub.core.domain.input.ReserveDraft
import com.myhub.core.model.reserve.Reserve

interface ISaveReserveUseCase {
    suspend fun execute(draft: ReserveDraft): Result<String>
}
