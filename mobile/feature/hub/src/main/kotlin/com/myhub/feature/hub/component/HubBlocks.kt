package com.myhub.feature.hub.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import com.myhub.core.model.agenda.AgendaOccurrence
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskSummary
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

@Composable
internal fun QuickAction(glyph: GlyphKind, label: String, onClick: () -> Unit, modifier: Modifier = Modifier, primary: Boolean = false) {
    Column(modifier.clip(HubShapes.Medium).clickable(role = Role.Button, onClick = onClick).padding(vertical = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            Modifier.size(56.dp).shadow(if (primary) 10.dp else 4.dp, HubShapes.Large, spotColor = HubColors.BrandDeep.copy(alpha = 0.4f))
                .clip(HubShapes.Large)
                .then(if (primary) Modifier.background(HubColors.BrandGradient) else Modifier.background(HubColors.Card)),
            contentAlignment = Alignment.Center,
        ) { Glyph(glyph, tint = if (primary) Color.White else HubColors.Brand) }
        Text(label, style = MaterialTheme.typography.labelMedium, color = HubColors.Ink, modifier = Modifier.padding(top = 8.dp))
    }
}

@Composable
internal fun MoneyItem(label: String, value: Double, color: Color, modifier: Modifier = Modifier) {
    SurfaceCard(modifier, padding = 12) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = HubColors.Muted)
        Text(HubFormat.money(value), style = MaterialTheme.typography.titleSmall, color = color, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
internal fun TaskPanel(summary: TaskSummary?, focus: List<Task>, onClick: () -> Unit) {
    SurfaceCard(onClick = onClick) {
        Row {
            Column(Modifier.width(80.dp)) {
                Text("${summary?.dueToday ?: 0}", style = MaterialTheme.typography.displaySmall, color = HubColors.Ink)
                Text("para hoje", style = MaterialTheme.typography.labelSmall, color = HubColors.Muted)
                if ((summary?.overdue ?: 0) > 0) Text("${summary?.overdue} atrasada(s)", style = MaterialTheme.typography.labelSmall, color = HubColors.Coral, modifier = Modifier.padding(top = 6.dp))
            }
            VerticalDivider(Modifier.padding(horizontal = 14.dp), color = HubColors.Line)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (focus.isEmpty()) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Glyph(GlyphKind.TASKS, tint = HubColors.Green)
                        Spacer(Modifier.width(10.dp))
                        Text("Tudo em dia. Aproveite o espaço.", style = MaterialTheme.typography.bodyMedium, color = HubColors.Muted)
                    }
                }
                focus.forEach { task ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(8.dp).clip(CircleShape).background(HubColors.Brand))
                        Spacer(Modifier.width(9.dp))
                        Text(task.title, style = MaterialTheme.typography.bodyMedium, color = HubColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                        Text(HubFormat.relativeDate(task.dueDate), style = MaterialTheme.typography.labelSmall, color = HubColors.Muted)
                    }
                }
            }
        }
    }
}

@Composable
internal fun EventsPanel(events: List<AgendaOccurrence>, onClick: () -> Unit) {
    SurfaceCard(onClick = onClick) {
        if (events.isEmpty()) {
            Text("Nenhum compromisso nos próximos 7 dias.", style = MaterialTheme.typography.bodyMedium, color = HubColors.Muted)
        }
        events.forEachIndexed { index, occurrence ->
            Row(Modifier.fillMaxWidth().padding(top = if (index == 0) 0.dp else 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.width(72.dp)) {
                    Text(HubFormat.relativeDate(occurrence.date), style = MaterialTheme.typography.labelMedium, color = HubColors.Brand)
                    Text(HubFormat.time(occurrence.event.time), style = MaterialTheme.typography.labelSmall, color = HubColors.Muted)
                }
                Text(occurrence.event.title, style = MaterialTheme.typography.bodyMedium, color = HubColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}
