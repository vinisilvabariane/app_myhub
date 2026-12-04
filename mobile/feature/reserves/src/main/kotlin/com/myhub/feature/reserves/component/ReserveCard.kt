package com.myhub.feature.reserves.component

import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.GlyphTile
import com.myhub.core.designsystem.component.ProgressTrack
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.component.TextAction
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.MovementType
import com.myhub.core.model.reserve.ReserveWithBalance
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt

@Composable
internal fun ReserveCard(item: ReserveWithBalance, onOpen: () -> Unit, onEdit: () -> Unit, onDelete: () -> Unit, modifier: Modifier = Modifier) {
    val reserve = item.reserve
    SurfaceCard(modifier.padding(bottom = 12.dp), onClick = onOpen) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(reserve.name, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink)
                Text(
                    reserve.category + if (reserve.monthlyContribution > 0) " · ${HubFormat.money(reserve.monthlyContribution)}/mês" else "",
                    style = MaterialTheme.typography.bodySmall,
                    color = HubColors.Muted,
                )
            }
            Text(HubFormat.money(item.balance), style = MaterialTheme.typography.titleLarge, color = HubColors.Blue)
        }
        if (reserve.goal > 0) {
            ProgressTrack((item.progress / 100).toFloat(), Modifier.padding(top = 12.dp), color = HubColors.Blue)
            Text("${item.progress.roundToInt()}% de ${HubFormat.money(reserve.goal)}", style = MaterialTheme.typography.bodySmall, color = HubColors.Muted, modifier = Modifier.padding(top = 6.dp))
        } else {
            Text("Sem meta definida", style = MaterialTheme.typography.bodySmall, color = HubColors.Muted, modifier = Modifier.padding(top = 8.dp))
        }
        HorizontalDivider(Modifier.padding(top = 12.dp, bottom = 4.dp), color = HubColors.Line)
        Row(verticalAlignment = Alignment.CenterVertically) {
            val count = item.movements.size
            Text("$count ${if (count == 1) "movimentação" else "movimentações"}", style = MaterialTheme.typography.bodySmall, color = HubColors.Muted, modifier = Modifier.weight(1f))
            TextAction("editar", onEdit)
            TextAction("excluir", onDelete, color = HubColors.Coral)
        }
    }
}

@Composable
internal fun MovementRow(movement: Movement, onDelete: () -> Unit, modifier: Modifier = Modifier) {
    val inflow = movement.type == MovementType.DEPOSIT
    val tone = if (inflow) HubColors.Green else HubColors.Coral
    SurfaceCard(modifier.padding(bottom = 10.dp), padding = 14) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            GlyphTile(if (inflow) GlyphKind.ARROW_DOWN else GlyphKind.ARROW_UP, tone, if (inflow) HubColors.GreenSoft else HubColors.CoralSoft)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(movement.notes.ifBlank { movement.type.label }, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink)
                Text(HubFormat.longDate(movement.date), style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
            }
            Column(horizontalAlignment = Alignment.End) {
                Text((if (inflow) "+ " else "− ") + HubFormat.money(movement.value), style = MaterialTheme.typography.titleMedium, color = tone)
                TextAction("excluir", onDelete, color = HubColors.Muted)
            }
        }
    }
}
