package com.myhub.feature.agenda.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ButtonKind
import com.myhub.core.designsystem.component.ChoiceChips
import com.myhub.core.designsystem.component.DateField
import com.myhub.core.designsystem.component.FormSheet
import com.myhub.core.designsystem.component.InputField
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.component.TimeField
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import com.myhub.core.domain.input.AgendaDraft
import com.myhub.core.model.agenda.AgendaCategory
import com.myhub.core.model.agenda.AgendaOccurrence
import com.myhub.core.model.task.Recurrence
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import java.time.YearMonth

private val WEEKDAYS = listOf("D", "S", "T", "Q", "Q", "S", "S")

/** Grade do mês começando no domingo, com um ponto nos dias com compromisso. */
@Composable
internal fun MonthCalendar(
    month: YearMonth,
    selected: LocalDate,
    counts: Map<LocalDate, Int>,
    onSelect: (LocalDate) -> Unit,
    onChangeMonth: (Long) -> Unit,
) {
    val today = LocalDate.now()
    SurfaceCard(padding = 12) {
        Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            NavButton(GlyphKind.CHEVRON_LEFT, "Mês anterior") { onChangeMonth(-1) }
            Text(HubFormat.month(month), style = MaterialTheme.typography.titleMedium, color = HubColors.Ink, textAlign = TextAlign.Center, modifier = Modifier.weight(1f))
            NavButton(GlyphKind.CHEVRON_RIGHT, "Próximo mês") { onChangeMonth(1) }
        }
        Row(Modifier.fillMaxWidth()) {
            WEEKDAYS.forEach { Text(it, style = MaterialTheme.typography.labelSmall, color = HubColors.Muted, textAlign = TextAlign.Center, modifier = Modifier.weight(1f)) }
        }
        val leading = month.atDay(1).dayOfWeek.value % 7
        val cells: List<LocalDate?> = List(leading) { null } + (1..month.lengthOfMonth()).map(month::atDay)
        cells.chunked(7).forEach { week ->
            Row(Modifier.fillMaxWidth().padding(top = 4.dp)) {
                (0 until 7).forEach { index ->
                    val date = week.getOrNull(index)
                    Box(Modifier.weight(1f).aspectRatio(1f), contentAlignment = Alignment.Center) {
                        if (date != null) DayCell(date, date == selected, date == today, counts[date] ?: 0) { onSelect(date) }
                    }
                }
            }
        }
    }
}

@Composable
private fun DayCell(date: LocalDate, selected: Boolean, today: Boolean, count: Int, onClick: () -> Unit) {
    Column(
        Modifier.size(42.dp).clip(HubShapes.Small).clickable(role = Role.Button, onClick = onClick)
            .semantics { contentDescription = "${HubFormat.longDate(date)}${if (count > 0) ", $count compromisso(s)" else ""}" },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Box(
            Modifier.size(32.dp).clip(CircleShape)
                .background(if (selected) HubColors.Brand else Color.Transparent)
                .then(if (today && !selected) Modifier.border(1.5.dp, HubColors.Brand, CircleShape) else Modifier),
            contentAlignment = Alignment.Center,
        ) {
            Text("${date.dayOfMonth}", style = MaterialTheme.typography.labelLarge, color = if (selected) Color.White else if (today) HubColors.Brand else HubColors.Ink)
        }
        Box(Modifier.padding(top = 2.dp).size(5.dp).clip(CircleShape).background(if (count > 0) HubColors.Brand else Color.Transparent))
    }
}

@Composable
private fun NavButton(glyph: GlyphKind, label: String, onClick: () -> Unit) {
    Box(
        Modifier.size(40.dp).clip(HubShapes.Small).background(HubColors.Sand).clickable(role = Role.Button, onClick = onClick).semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) { Glyph(glyph, size = 18.dp) }
}

@Composable
internal fun EventRow(occurrence: AgendaOccurrence, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val event = occurrence.event
    SurfaceCard(modifier.padding(bottom = 10.dp), onClick = onClick, padding = 14) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(HubFormat.time(event.time), style = MaterialTheme.typography.titleSmall, color = HubColors.Brand, modifier = Modifier.width(64.dp))
            Column(Modifier.weight(1f)) {
                Text(event.title, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(
                    event.category.label + if (event.recurrence != Recurrence.NONE) " · ${event.recurrence.label.lowercase()}" else "",
                    style = MaterialTheme.typography.bodySmall,
                    color = HubColors.Muted,
                )
                if (event.notes.isNotBlank()) Text(event.notes, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            Spacer(Modifier.width(8.dp))
            Glyph(GlyphKind.CHEVRON_RIGHT, tint = HubColors.Muted, size = 18.dp)
        }
    }
}

@Composable
internal fun AgendaSheet(draft: AgendaDraft, saving: Boolean, onChange: (AgendaDraft) -> Unit, onSave: () -> Unit, onDismiss: () -> Unit, onDelete: () -> Unit) {
    val isNew = draft.id.isBlank()
    FormSheet(if (isNew) "Novo compromisso" else "Editar compromisso", onDismiss, onSave, if (isNew) "Criar compromisso" else "Salvar alterações", saving) {
        InputField("Compromisso", draft.title, { onChange(draft.copy(title = it)) }, placeholder = "Ex.: Dentista, Reunião", maxLength = 120)
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            DateField("Data", draft.date, { onChange(draft.copy(date = it)) }, Modifier.weight(1f))
            TimeField("Horário", draft.time, { onChange(draft.copy(time = it)) }, Modifier.weight(1f))
        }
        ChoiceChips(AgendaCategory.entries, draft.category, { it.label }, { onChange(draft.copy(category = it)) }, title = "Categoria")
        ChoiceChips(Recurrence.entries, draft.recurrence, { it.label }, { onChange(draft.copy(recurrence = it)) }, title = "Repetição")
        InputField("Observação", draft.notes, { onChange(draft.copy(notes = it)) }, placeholder = "Opcional", multiline = true, maxLength = 500)
        if (!isNew) PillButton("Excluir compromisso", onDelete, Modifier.fillMaxWidth().padding(bottom = 8.dp), kind = ButtonKind.DANGER)
        Spacer(Modifier.height(2.dp))
    }
}
