package com.myhub.feature.notes.view

import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ConfirmDialog
import com.myhub.core.designsystem.component.EmptyState
import com.myhub.core.designsystem.component.Fab
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.MessageHost
import com.myhub.core.designsystem.component.Reveal
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.feature.notes.component.NoteCard
import com.myhub.feature.notes.component.NoteSheet
import com.myhub.feature.notes.state.NotesActions
import com.myhub.feature.notes.state.NotesUiState
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun NotesScreen(state: NotesUiState, actions: NotesActions, modifier: Modifier = Modifier) {
    Screen(modifier) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 110.dp)) {
            item { HeroHeader(title = "Notas", kicker = "Suas listas e lembretes", onMenu = actions.onMenu) }
            item { Spacer(Modifier.height(16.dp)) }
            if (state.loaded && state.notes.isEmpty()) {
                item {
                    SurfaceCard(Modifier.padding(horizontal = 18.dp), onClick = actions.onNewNote) {
                        EmptyState("Crie sua primeira nota", "Uma lista de mercado, um lembrete ou tarefas soltas. Toque para começar.", glyph = GlyphKind.NOTE)
                    }
                }
            }
            itemsIndexed(state.notes, key = { _, it -> it.id }) { index, note ->
                Reveal(index, Modifier.padding(horizontal = 18.dp).animateItem()) {
                    NoteCard(note, { actions.onOpenNote(note) }, { itemId -> actions.onToggleItem(note, itemId) })
                }
            }
        }
        Fab("Nova nota", actions.onNewNote)
        MessageHost(state.message, actions.onMessageShown)
    }

    state.draft?.let { NoteSheet(it, state.saving, actions.onDraftChange, actions.onSaveDraft, actions.onDismissDraft, actions.onAskDelete) }
    if (state.pendingDelete) {
        ConfirmDialog("Excluir nota?", "Esta ação não pode ser desfeita.", "Excluir", actions.onConfirmDelete, actions.onDismissDelete)
    }
}
