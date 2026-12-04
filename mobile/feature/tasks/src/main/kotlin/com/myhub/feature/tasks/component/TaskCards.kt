package com.myhub.feature.tasks.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.Badge
import com.myhub.core.designsystem.component.ButtonKind
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.component.TextAction
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import com.myhub.core.domain.policy.TaskPolicy
import com.myhub.core.model.task.KanbanColumn
import com.myhub.core.model.task.Recurrence
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskPriority
import com.myhub.core.model.task.TaskStatus
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import java.time.LocalDate

internal fun priorityTone(priority: TaskPriority): Pair<Color, Color> = when (priority) {
    TaskPriority.HIGH -> HubColors.CoralSoft to HubColors.Coral
    TaskPriority.MEDIUM -> HubColors.Warm to HubColors.WarmInk
    TaskPriority.LOW -> HubColors.GreenSoft to HubColors.Green
}

private fun laneTone(status: TaskStatus): Pair<Color, Color> = when (status) {
    TaskStatus.TODO -> HubColors.Muted to HubColors.Sand
    TaskStatus.DOING -> HubColors.Brand to HubColors.Warm
    TaskStatus.DONE -> HubColors.Green to HubColors.GreenSoft
}

@Composable
internal fun KanbanLane(column: KanbanColumn, onEdit: (Task) -> Unit, onMove: (Task, TaskStatus) -> Unit, modifier: Modifier = Modifier) {
    val (dot, surface) = laneTone(column.status)
    val visible = if (column.status == TaskStatus.DONE) column.tasks.take(TaskPolicy.DONE_COLUMN_PREVIEW) else column.tasks
    Column(modifier.clip(HubShapes.Large).background(surface).padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(10.dp).clip(CircleShape).background(dot))
            Spacer(Modifier.width(8.dp))
            Column(Modifier.weight(1f)) {
                Text(column.title, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink)
                Text(column.hint, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
            }
            Badge("${column.tasks.size}", background = HubColors.Card)
        }
        if (visible.isEmpty()) {
            val (title, text) = when (column.status) {
                TaskStatus.TODO -> "Nada na fila" to "Crie uma tarefa ou devolva um cartão para cá."
                TaskStatus.DOING -> "Nenhum foco ativo" to "Use “Começar” em um cartão."
                TaskStatus.DONE -> "Nada concluído" to "O que você concluir aparece aqui."
            }
            Column(Modifier.fillMaxWidth().border(1.dp, HubColors.LineStrong, HubShapes.Medium).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(title, style = MaterialTheme.typography.titleSmall, color = HubColors.Ink)
                Text(text, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
            }
        }
        visible.forEach { task -> KanbanCard(task, { onEdit(task) }, { onMove(task, it) }) }
        if (column.tasks.size > visible.size) {
            Text("+ ${column.tasks.size - visible.size} no histórico", style = MaterialTheme.typography.labelMedium, color = HubColors.Muted)
        }
    }
}

@Composable
private fun KanbanCard(task: Task, onEdit: () -> Unit, onMove: (TaskStatus) -> Unit) {
    val today = LocalDate.now()
    val overdue = TaskPolicy.isOverdue(task, today)
    val done = task.status == TaskStatus.DONE
    val (badgeBg, badgeFg) = priorityTone(task.priority)
    SurfaceCard(padding = 14, modifier = if (overdue) Modifier.border(1.5.dp, HubColors.Coral.copy(alpha = 0.5f), HubShapes.Large) else Modifier) {
        Column(Modifier.clickable(role = Role.Button, onClick = onEdit)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Badge(task.priority.label, background = badgeBg, color = badgeFg)
                Spacer(Modifier.weight(1f))
                Text(
                    if (done) HubFormat.dateTime(task.completedAt) else HubFormat.relativeDate(task.dueDate, today),
                    style = MaterialTheme.typography.labelSmall,
                    color = if (overdue) HubColors.Coral else HubColors.Muted,
                )
            }
            Text(
                task.title,
                style = MaterialTheme.typography.titleMedium,
                color = if (done) HubColors.Muted else HubColors.Ink,
                textDecoration = if (done) TextDecoration.LineThrough else null,
                modifier = Modifier.padding(top = 8.dp),
            )
            if (task.description.isNotBlank()) {
                Text(task.description, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted, maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
            if (task.recurrence != Recurrence.NONE) {
                Text("↻ ${task.recurrence.label.lowercase()}", style = MaterialTheme.typography.labelSmall, color = HubColors.Brand, modifier = Modifier.padding(top = 4.dp))
            }
        }
        Row(Modifier.padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            when (task.status) {
                TaskStatus.TODO -> PillButton("Começar", { onMove(TaskStatus.DOING) }, small = true, glyph = GlyphKind.PLAY)
                TaskStatus.DOING -> {
                    PillButton("Voltar", { onMove(TaskStatus.TODO) }, small = true, kind = ButtonKind.SECONDARY, glyph = GlyphKind.BACK)
                    PillButton("Concluir", { onMove(TaskStatus.DONE) }, small = true, glyph = GlyphKind.CHECK)
                }
                TaskStatus.DONE -> PillButton("Reabrir", { onMove(TaskStatus.DOING) }, small = true, kind = ButtonKind.SECONDARY, glyph = GlyphKind.UNDO)
            }
        }
    }
}

@Composable
internal fun HistoryRow(task: Task, onEdit: () -> Unit, onReopen: () -> Unit, modifier: Modifier = Modifier) {
    SurfaceCard(modifier.padding(bottom = 10.dp), padding = 12) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(28.dp).clip(CircleShape).background(HubColors.Green), contentAlignment = Alignment.Center) {
                Glyph(GlyphKind.CHECK, tint = Color.White, size = 16.dp)
            }
            Column(Modifier.weight(1f).clickable(onClick = onEdit).padding(horizontal = 12.dp)) {
                Text(task.title, style = MaterialTheme.typography.titleSmall, color = HubColors.Ink)
                Text(HubFormat.dateTime(task.completedAt), style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
            }
            TextAction("reabrir", onReopen)
        }
    }
}
