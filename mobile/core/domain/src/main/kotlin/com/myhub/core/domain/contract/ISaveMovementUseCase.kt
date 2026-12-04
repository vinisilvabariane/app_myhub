package com.myhub.core.domain.contract

import com.myhub.core.domain.input.MovementDraft
import com.myhub.core.model.reserve.Movement

interface ISaveMovementUseCase {
    suspend fun execute(draft: MovementDraft): Result<String>
}
