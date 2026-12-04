package com.myhub.feature.notes.viewmodel

import com.myhub.core.domain.contract.IDeleteNoteUseCase
import com.myhub.core.domain.contract.IListNotesUseCase
import com.myhub.core.domain.contract.IObserveChangesUseCase
import com.myhub.core.domain.contract.ISaveNoteUseCase
import com.myhub.core.domain.contract.IToggleNoteItemUseCase
import com.myhub.core.domain.input.NoteDraft
import com.myhub.core.model.note.Note
import com.myhub.feature.notes.state.NotesUiState
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class NotesViewModel(
    private val listNotes: IListNotesUseCase,
    private val saveNote: ISaveNoteUseCase,
    private val toggleItem: IToggleNoteItemUseCase,
    private val deleteNote: IDeleteNoteUseCase,
    observeChanges: IObserveChangesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(NotesUiState())
    val state: StateFlow<NotesUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch { observeChanges.execute().collect { refresh() } }
    }

    fun refresh() {
        viewModelScope.launch {
            listNotes.execute()
                .onSuccess { notes -> _state.update { it.copy(notes = notes, loaded = true) } }
                .onFailure { error -> _state.update { it.copy(loaded = true, message = error.message) } }
        }
    }

    fun newNote() = _state.update { it.copy(draft = NoteDraft()) }

    fun openNote(note: Note) = _state.update { it.copy(draft = NoteDraft(note.id, note.title, note.body, note.items, note.pinned)) }

    fun toggle(note: Note, itemId: String) {
        viewModelScope.launch {
            toggleItem.execute(note.id, itemId).onFailure { error -> _state.update { it.copy(message = error.message) } }
        }
    }

    fun changeDraft(draft: NoteDraft) = _state.update { it.copy(draft = draft) }

    fun dismissDraft() = _state.update { it.copy(draft = null) }

    fun saveDraft() {
        val draft = _state.value.draft ?: return
        _state.update { it.copy(saving = true) }
        viewModelScope.launch {
            saveNote.execute(draft)
                .onSuccess { message -> _state.update { it.copy(saving = false, draft = null, message = message) } }
                .onFailure { error -> _state.update { it.copy(saving = false, message = error.message) } }
        }
    }

    fun askDelete() = _state.update { it.copy(pendingDelete = true) }

    fun dismissDelete() = _state.update { it.copy(pendingDelete = false) }

    fun confirmDelete() {
        val id = _state.value.draft?.id?.takeIf { it.isNotBlank() } ?: return
        _state.update { it.copy(pendingDelete = false, draft = null) }
        viewModelScope.launch {
            deleteNote.execute(id)
                .onSuccess { message -> _state.update { it.copy(message = message) } }
                .onFailure { error -> _state.update { it.copy(message = error.message) } }
        }
    }

    fun messageShown() = _state.update { it.copy(message = null) }
}
