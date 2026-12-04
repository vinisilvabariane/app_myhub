package com.myhub.feature.finance.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ChoiceChips
import com.myhub.core.designsystem.component.DateField
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import com.myhub.feature.finance.state.PeriodMode
import com.myhub.feature.finance.state.PeriodSelection
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

private data class ModeOption(val mode: PeriodMode, val months: Int, val label: String)

private val OPTIONS = listOf(
    ModeOption(PeriodMode.MONTH, 1, "Mês"),
    ModeOption(PeriodMode.RANGE, 3, "3 meses"),
    ModeOption(PeriodMode.RANGE, 6, "6 meses"),
    ModeOption(PeriodMode.RANGE, 12, "12 meses"),
    ModeOption(PeriodMode.CUSTOM, 0, "Personalizado"),
)

/** Porte do `PeriodPicker`: mês, N meses a partir do mês, ou intervalo livre. */
@Composable
internal fun PeriodPicker(selection: PeriodSelection, onChange: (PeriodSelection) -> Unit, modifier: Modifier = Modifier) {
    SurfaceCard(modifier.padding(bottom = 14.dp), padding = 14) {
        if (selection.mode != PeriodMode.CUSTOM) {
            Row(Modifier.fillMaxWidth().padding(bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                StepButton(GlyphKind.CHEVRON_LEFT, "Mês anterior") { onChange(selection.copy(month = selection.month.minusMonths(1))) }
                Text(
                    HubFormat.month(selection.month) + if (selection.mode == PeriodMode.RANGE) " · ${selection.months} meses" else "",
                    style = MaterialTheme.typography.titleMedium,
                    color = HubColors.Ink,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f),
                )
                StepButton(GlyphKind.CHEVRON_RIGHT, "Próximo mês") { onChange(selection.copy(month = selection.month.plusMonths(1))) }
            }
        }
        ChoiceChips(
            options = OPTIONS,
            selected = null,
            label = { it.label },
            isSelected = { it.mode == selection.mode && (it.mode != PeriodMode.RANGE || it.months == selection.months) },
            onSelect = { option ->
                onChange(
                    when (option.mode) {
                        PeriodMode.MONTH -> selection.copy(mode = PeriodMode.MONTH)
                        PeriodMode.RANGE -> selection.copy(mode = PeriodMode.RANGE, months = option.months)
                        PeriodMode.CUSTOM -> selection.copy(
                            mode = PeriodMode.CUSTOM,
                            start = selection.start ?: selection.month.atDay(1),
                            end = selection.end ?: selection.month.atEndOfMonth(),
                        )
                    },
                )
            },
            modifier = Modifier.padding(bottom = 0.dp),
        )
        if (selection.mode == PeriodMode.CUSTOM) {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                DateField("De", selection.start, { onChange(selection.copy(start = it)) }, Modifier.weight(1f))
                DateField("Até", selection.end, { onChange(selection.copy(end = it)) }, Modifier.weight(1f))
            }
            if (selection.start != null && selection.end != null && selection.end.isBefore(selection.start)) {
                Text("A data final é anterior à inicial; mostrando o mês.", style = MaterialTheme.typography.bodySmall, color = HubColors.Coral)
            }
        }
    }
}

@Composable
private fun StepButton(glyph: GlyphKind, label: String, onClick: () -> Unit) {
    Box(
        Modifier.size(40.dp).clip(HubShapes.Small).background(HubColors.Sand).clickable(role = Role.Button, onClick = onClick).semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) { Glyph(glyph, size = 18.dp) }
}
