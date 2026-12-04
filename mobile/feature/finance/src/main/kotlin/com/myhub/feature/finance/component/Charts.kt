package com.myhub.feature.finance.component

import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.model.finance.CategoryTotal
import com.myhub.core.model.finance.ProjectionMonth
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.myhub.core.designsystem.component.ProgressTrack
import kotlin.math.abs

/** Barras horizontais por categoria, a maior primeiro. */
@Composable
internal fun RankedBars(items: List<CategoryTotal>, color: Color, emptyText: String) {
    if (items.isEmpty()) {
        Text(emptyText, style = MaterialTheme.typography.bodyMedium, color = HubColors.Muted)
        return
    }
    val max = items.maxOf { it.value }.takeIf { it > 0 } ?: 1.0
    Column {
        items.take(8).forEach { item ->
            Row(Modifier.fillMaxWidth().padding(top = 10.dp)) {
                Text(item.category, style = MaterialTheme.typography.bodyMedium, color = HubColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                Text(HubFormat.money(item.value), style = MaterialTheme.typography.labelLarge, color = HubColors.Ink)
            }
            ProgressTrack((item.value / max).toFloat(), Modifier.padding(top = 6.dp), color = color)
        }
    }
}

/**
 * Colunas com sinal sobre uma linha zero: o acumulado mês a mês. Abaixo da linha é
 * acumulado negativo.
 */
@Composable
internal fun SignedColumns(points: List<ProjectionMonth>) {
    if (points.isEmpty()) return
    val maxAbs = points.maxOf { abs(it.accumulated) }.takeIf { it > 0 } ?: 1.0
    val positive = HubColors.Brand
    val negative = HubColors.Coral
    val axis = HubColors.LineStrong
    val last = points.last()
    Canvas(
        Modifier.fillMaxWidth().height(160.dp).padding(top = 12.dp).semantics {
            contentDescription = "Acumulado chega a ${HubFormat.money(last.accumulated)} em ${HubFormat.month(last.month)}"
        },
    ) {
        val hasNegative = points.any { it.accumulated < 0 }
        val hasPositive = points.any { it.accumulated > 0 }
        val zeroY = when {
            hasNegative && hasPositive -> size.height / 2
            hasNegative -> 0f
            else -> size.height
        }
        val span = if (hasNegative && hasPositive) size.height / 2 else size.height
        val slot = size.width / points.size
        val barWidth = (slot * 0.62f).coerceAtLeast(2f)
        points.forEachIndexed { index, point ->
            val h = (abs(point.accumulated) / maxAbs * span).toFloat()
            val x = index * slot + (slot - barWidth) / 2
            val top = if (point.accumulated >= 0) zeroY - h else zeroY
            drawRoundRect(if (point.accumulated >= 0) positive else negative, Offset(x, top), Size(barWidth, h), CornerRadius(barWidth / 3))
        }
        drawLine(axis, Offset(0f, zeroY), Offset(size.width, zeroY), strokeWidth = 2f)
    }
    Row(Modifier.fillMaxWidth().padding(top = 6.dp)) {
        Text(HubFormat.month(points.first().month), style = MaterialTheme.typography.labelSmall, color = HubColors.Muted, modifier = Modifier.weight(1f))
        Text(HubFormat.month(last.month), style = MaterialTheme.typography.labelSmall, color = HubColors.Muted)
    }
}
