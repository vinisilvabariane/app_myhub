package com.myhub.feature.reserves.state

import com.myhub.core.domain.input.MovementDraft
import com.myhub.core.domain.input.ReserveDraft
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.ReserveWithBalance

data class ReservesUiState(
    val reserves: List<ReserveWithBalance> = emptyList(),
    val categories: List<String> = emptyList(),
    val saved: Double = 0.0,
    val monthlyContributions: Double = 0.0,
    val loaded: Boolean = false,
    /** Reserva aberta no detalhe. */
    val selectedId: String? = null,
    val reserveDraft: ReserveDraft? = null,
    val movementDraft: MovementDraft? = null,
    val saving: Boolean = false,
    val pendingDeleteReserve: ReserveWithBalance? = null,
    val pendingDeleteMovement: Movement? = null,
    val message: String? = null,
) {
    val selected: ReserveWithBalance? get() = reserves.firstOrNull { it.reserve.id == selectedId }
}

data class ReservesActions(
    val onMenu: () -> Unit,
    val onBack: () -> Unit,
    val onOpen: (ReserveWithBalance) -> Unit,
    val onNewReserve: () -> Unit,
    val onEditReserve: (ReserveWithBalance) -> Unit,
    val onReserveDraftChange: (ReserveDraft) -> Unit,
    val onSaveReserve: () -> Unit,
    val onAskDeleteReserve: (ReserveWithBalance) -> Unit,
    val onNewMovement: () -> Unit,
    val onMovementDraftChange: (MovementDraft) -> Unit,
    val onSaveMovement: () -> Unit,
    val onAskDeleteMovement: (Movement) -> Unit,
    val onConfirmDelete: () -> Unit,
    val onDismissDialogs: () -> Unit,
    val onMessageShown: () -> Unit,
)
