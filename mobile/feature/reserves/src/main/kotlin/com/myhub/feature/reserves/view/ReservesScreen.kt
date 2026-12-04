package com.myhub.feature.reserves.view

import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ConfirmDialog
import com.myhub.core.designsystem.component.EmptyState
import com.myhub.core.designsystem.component.HeaderButton
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.MessageHost
import com.myhub.core.designsystem.component.Metric
import com.myhub.core.designsystem.component.Reveal
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SectionTitle
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.model.reserve.ReserveWithBalance
import com.myhub.feature.reserves.component.MovementRow
import com.myhub.feature.reserves.component.MovementSheet
import com.myhub.feature.reserves.component.ReserveCard
import com.myhub.feature.reserves.component.ReserveSheet
import com.myhub.feature.reserves.state.ReservesActions
import com.myhub.feature.reserves.state.ReservesUiState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt

/** Lista de reservas e, com uma selecionada, o histórico dela. */
@Composable
fun ReservesScreen(state: ReservesUiState, actions: ReservesActions, modifier: Modifier = Modifier) {
    val selected = state.selected
    Screen(modifier) {
        if (selected == null) ReserveList(state, actions) else ReserveDetail(selected, actions)
        MessageHost(state.message, actions.onMessageShown)
    }

    state.reserveDraft?.let {
        ReserveSheet(it, state.categories, state.saving, actions.onReserveDraftChange, actions.onSaveReserve, actions.onDismissDialogs)
    }
    state.movementDraft?.let { draft ->
        selected?.let { ReserveSheetHost(it, draft, state, actions) }
    }
    state.pendingDeleteReserve?.let {
        ConfirmDialog(
            "Excluir reserva?",
            "\"${it.reserve.name}\" e suas ${it.movements.size} movimentação(ões) serão excluídas.",
            "Excluir",
            actions.onConfirmDelete,
            actions.onDismissDialogs,
        )
    }
    state.pendingDeleteMovement?.let {
        ConfirmDialog(
            "Excluir movimentação?",
            "${it.type.label} de ${HubFormat.money(it.value)} em ${HubFormat.longDate(it.date)}.",
            "Excluir",
            actions.onConfirmDelete,
            actions.onDismissDialogs,
        )
    }
}

@Composable
private fun ReserveSheetHost(selected: ReserveWithBalance, draft: com.myhub.core.domain.input.MovementDraft, state: ReservesUiState, actions: ReservesActions) {
    MovementSheet(draft, selected.reserve.name, selected.balance, state.saving, actions.onMovementDraftChange, actions.onSaveMovement, actions.onDismissDialogs)
}

@Composable
private fun ReserveList(state: ReservesUiState, actions: ReservesActions) {
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 40.dp)) {
        item {
            HeroHeader(
                title = "Reservas",
                kicker = "Dinheiro protegido",
                onMenu = actions.onMenu,
                onBack = actions.onBack,
                actions = { HeaderButton(GlyphKind.PLUS, "Nova reserva", actions.onNewReserve) },
            )
        }
        item {
            Column(Modifier.padding(horizontal = 18.dp).padding(top = 16.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Metric("total guardado", HubFormat.money(state.saved), Modifier.weight(1f), HubColors.Blue)
                    Metric("aporte mensal", HubFormat.money(state.monthlyContributions), Modifier.weight(1f), hint = "soma programada")
                }
                Text(
                    "O saldo vem do histórico de movimentações, nunca de um campo editável. O aporte mensal é projeção: entra por inteiro ou não entra.",
                    style = MaterialTheme.typography.bodySmall,
                    color = HubColors.Muted,
                    modifier = Modifier.padding(vertical = 14.dp),
                )
            }
        }
        if (state.loaded && state.reserves.isEmpty()) {
            item {
                EmptyState(
                    "Nenhuma reserva ainda",
                    "Crie uma reserva com meta e aporte mensal para ver a projeção do que você consegue guardar.",
                    glyph = GlyphKind.SHIELD,
                )
            }
        }
        itemsIndexed(state.reserves, key = { _, it -> it.reserve.id }) { index, item ->
            Reveal(index, Modifier.padding(horizontal = 18.dp).animateItem()) {
                ReserveCard(item, { actions.onOpen(item) }, { actions.onEditReserve(item) }, { actions.onAskDeleteReserve(item) })
            }
        }
    }
}

@Composable
private fun ReserveDetail(item: ReserveWithBalance, actions: ReservesActions) {
    val reserve = item.reserve
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 40.dp)) {
        item {
            HeroHeader(
                title = reserve.name,
                kicker = reserve.category,
                onMenu = actions.onMenu,
                onBack = actions.onBack,
                actions = { HeaderButton(GlyphKind.SWAP, "Nova movimentação", actions.onNewMovement) },
            )
        }
        item {
            Column(Modifier.padding(horizontal = 18.dp).padding(top = 16.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Metric("saldo atual", HubFormat.money(item.balance), Modifier.weight(1f), HubColors.Blue)
                    if (reserve.goal > 0) {
                        Metric("meta", HubFormat.money(reserve.goal), Modifier.weight(1f), hint = "${item.progress.roundToInt()}% alcançado")
                    } else {
                        Metric("meta", "—", Modifier.weight(1f), hint = "sem meta")
                    }
                }
                if (reserve.monthlyContribution > 0) {
                    Text(
                        "Aporte programado de ${HubFormat.money(reserve.monthlyContribution)} por mês. É projeção: não cria movimentação aqui e só conta no mês em que o saldo livre cobre o valor inteiro.",
                        style = MaterialTheme.typography.bodySmall,
                        color = HubColors.Muted,
                        modifier = Modifier.padding(top = 14.dp),
                    )
                }
                SectionTitle("Histórico", action = "Mover", onAction = actions.onNewMovement)
            }
        }
        if (item.movements.isEmpty()) {
            item { EmptyState("Sem movimentações", "Use Mover para adicionar ou retirar dinheiro desta reserva.", glyph = GlyphKind.SWAP) }
        }
        itemsIndexed(item.movements, key = { _, it -> it.id }) { index, movement ->
            Reveal(index, Modifier.padding(horizontal = 18.dp).animateItem()) {
                MovementRow(movement, onDelete = { actions.onAskDeleteMovement(movement) })
            }
        }
    }
}
