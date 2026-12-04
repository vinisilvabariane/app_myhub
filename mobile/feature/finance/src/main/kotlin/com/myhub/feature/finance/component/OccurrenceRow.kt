package com.myhub.feature.finance.component

import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.Badge
import com.myhub.core.designsystem.component.GlyphTile
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.model.finance.EntryOccurrence
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.RecurrenceFrequency
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

internal fun recurrenceLabel(occurrence: EntryOccurrence): String? {
    val entry = occurrence.entry
    if (!entry.recurring) return null
    if (entry.recurrenceFrequency == RecurrenceFrequency.MONTHLY) return "mensal"
    return entry.weekdays.sortedBy { it.value % 7 }.joinToString(", ") { HubFormat.weekdayShort(it) }.ifEmpty { "semanal" }
}

@Composable
internal fun OccurrenceRow(occurrence: EntryOccurrence, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val income = occurrence.entry.type == EntryType.INCOME
    val tone = if (income) HubColors.Green else HubColors.Coral
    SurfaceCard(modifier.padding(bottom = 10.dp), onClick = onClick, padding = 14) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            GlyphTile(if (income) GlyphKind.ARROW_UP else GlyphKind.ARROW_DOWN, tone, if (income) HubColors.GreenSoft else HubColors.CoralSoft)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(occurrence.entry.description, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 3.dp)) {
                    Text("${HubFormat.shortDate(occurrence.date)} · ${occurrence.entry.category}", style = MaterialTheme.typography.bodySmall, color = HubColors.Muted, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
                    recurrenceLabel(occurrence)?.let { Badge("↻ $it") }
                }
            }
            Text((if (income) "" else "− ") + HubFormat.money(occurrence.entry.value), style = MaterialTheme.typography.titleMedium, color = tone, modifier = Modifier.padding(start = 8.dp))
        }
    }
}
