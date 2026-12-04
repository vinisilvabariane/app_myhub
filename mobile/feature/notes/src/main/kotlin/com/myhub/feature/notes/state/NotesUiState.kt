package com.myhub.feature.notes.state

import com.myhub.core.domain.input.NoteDraft
import com.myhub.core.model.note.Note

data class NotesUiState(
    val notes: List<Note> = emptyList(),
    val loaded: Boolean = false,
    val draft: NoteDraft? = null,
    val saving: Boolean = false,
    val pendingDelete: Boolean = false,
    val message: String? = null,
)

data class NotesActions(
    val onMenu: () -> Unit,
    val onNewNote: () -> Unit,
    val onOpenNote: (Note) -> Unit,
    val onToggleItem: (Note, String) -> Unit,
    val onDraftChange: (NoteDraft) -> Unit,
    val onSaveDraft: () -> Unit,
    val onDismissDraft: () -> Unit,
    val onAskDelete: () -> Unit,
    val onConfirmDelete: () -> Unit,
    val onDismissDelete: () -> Unit,
    val onMessageShown: () -> Unit,
)
