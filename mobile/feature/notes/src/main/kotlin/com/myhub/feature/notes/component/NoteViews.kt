package com.myhub.feature.notes.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ButtonKind
import com.myhub.core.designsystem.component.FieldLabel
import com.myhub.core.designsystem.component.FormSheet
import com.myhub.core.designsystem.component.InputField
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.component.ToggleRow
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import com.myhub.core.domain.input.NoteDraft
import com.myhub.core.model.note.Note
import com.myhub.core.model.note.NoteItem
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import java.util.UUID

private const val PREVIEW_ITEMS = 6

@Composable
private fun CheckBox(checked: Boolean) {
    Box(
        Modifier.size(22.dp).clip(RoundedCornerShape(7.dp))
            .background(if (checked) HubColors.Brand else HubColors.Sand)
            .border(1.5.dp, if (checked) HubColors.Brand else HubColors.LineStrong, RoundedCornerShape(7.dp)),
        contentAlignment = Alignment.Center,
    ) {
        if (checked) Glyph(GlyphKind.CHECK, tint = Color.White, size = 14.dp)
    }
}

/** Cartão da nota. Marcar um item acontece direto aqui, sem abrir a nota. */
@Composable
internal fun NoteCard(note: Note, onOpen: () -> Unit, onToggle: (String) -> Unit, modifier: Modifier = Modifier) {
    val done = note.items.count { it.done }
    SurfaceCard(modifier.padding(bottom = 12.dp), onClick = onOpen) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(note.title.ifBlank { if (note.items.isNotEmpty()) "Lista" else "Nota" }, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
            if (note.pinned) Glyph(GlyphKind.PIN, tint = HubColors.Brand, size = 16.dp)
        }
        if (note.body.isNotBlank()) {
            Text(note.body, style = MaterialTheme.typography.bodyMedium, color = HubColors.Muted, maxLines = if (note.items.isEmpty()) 6 else 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
        }
        note.items.take(PREVIEW_ITEMS).forEach { item ->
            Row(
                Modifier.fillMaxWidth().padding(top = 8.dp).toggleable(value = item.done, role = Role.Checkbox) { onToggle(item.id) },
                verticalAlignment = Alignment.CenterVertically,
            ) {
                CheckBox(item.done)
                Spacer(Modifier.width(10.dp))
                Text(
                    item.text,
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (item.done) HubColors.Muted else HubColors.Ink,
                    textDecoration = if (item.done) TextDecoration.LineThrough else null,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        if (note.items.size > PREVIEW_ITEMS) {
            Text("+${note.items.size - PREVIEW_ITEMS} item(ns)", style = MaterialTheme.typography.bodySmall, color = HubColors.Muted, modifier = Modifier.padding(top = 6.dp))
        }
        if (note.items.isNotEmpty()) {
            Text("$done/${note.items.size} concluído${if (done == 1) "" else "s"}", style = MaterialTheme.typography.labelSmall, color = HubColors.Brand, modifier = Modifier.padding(top = 10.dp))
        }
    }
}

@Composable
internal fun NoteSheet(draft: NoteDraft, saving: Boolean, onChange: (NoteDraft) -> Unit, onSave: () -> Unit, onDismiss: () -> Unit, onDelete: () -> Unit) {
    val isNew = draft.id.isBlank()
    fun setItem(id: String, transform: (NoteItem) -> NoteItem) = onChange(draft.copy(items = draft.items.map { if (it.id == id) transform(it) else it }))

    FormSheet(if (isNew) "Nova nota" else "Editar nota", onDismiss, onSave, if (isNew) "Guardar nota" else "Salvar alterações", saving) {
        InputField("Título (opcional)", draft.title, { onChange(draft.copy(title = it)) }, placeholder = "Ex.: Mercado, Farmácia, Ideias", maxLength = 120)
        InputField("Anotação (opcional)", draft.body, { onChange(draft.copy(body = it)) }, placeholder = "Um texto livre, se quiser", multiline = true)
        FieldLabel("Lista de itens")
        draft.items.forEach { item ->
            Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.toggleable(value = item.done, role = Role.Checkbox) { setItem(item.id) { it.copy(done = !it.done) } }) { CheckBox(item.done) }
                Spacer(Modifier.width(10.dp))
                BasicTextField(
                    value = item.text,
                    onValueChange = { text -> setItem(item.id) { it.copy(text = text.take(200)) } },
                    singleLine = true,
                    textStyle = MaterialTheme.typography.bodyLarge.copy(color = HubColors.Ink, textDecoration = if (item.done) TextDecoration.LineThrough else null),
                    cursorBrush = SolidColor(HubColors.Brand),
                    modifier = Modifier.weight(1f),
                    decorationBox = { inner ->
                        Box(Modifier.fillMaxWidth().heightIn(min = 44.dp).clip(HubShapes.Medium).background(HubColors.Sand).padding(horizontal = 12.dp, vertical = 11.dp)) {
                            if (item.text.isEmpty()) Text("Item da lista", style = MaterialTheme.typography.bodyLarge, color = HubColors.Muted)
                            inner()
                        }
                    },
                )
                Box(
                    Modifier.padding(start = 6.dp).clip(HubShapes.Small).clickable(role = Role.Button) { onChange(draft.copy(items = draft.items.filterNot { it.id == item.id })) }
                        .padding(6.dp).semantics { contentDescription = "Remover item" },
                ) { Glyph(GlyphKind.CLOSE, tint = HubColors.Muted, size = 18.dp) }
            }
        }
        PillButton(
            "Adicionar item",
            { onChange(draft.copy(items = draft.items + NoteItem(UUID.randomUUID().toString(), "", false))) },
            Modifier.fillMaxWidth().padding(bottom = 14.dp),
            kind = ButtonKind.SECONDARY,
            glyph = GlyphKind.PLUS,
        )
        ToggleRow("Fixar no topo", draft.pinned, { onChange(draft.copy(pinned = it)) })
        if (!isNew) PillButton("Excluir nota", onDelete, Modifier.fillMaxWidth().padding(bottom = 8.dp), kind = ButtonKind.DANGER)
    }
}
