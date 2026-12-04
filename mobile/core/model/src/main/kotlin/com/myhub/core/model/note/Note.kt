package com.myhub.core.model.note

/** Nota livre e/ou checklist. Os itens são persistidos como JSON na coluna `items`. */
data class Note(
    val id: String,
    val title: String,
    val body: String,
    val items: List<NoteItem>,
    val pinned: Boolean,
    val createdAt: String,
    val updatedAt: String,
)

data class NoteItem(val id: String, val text: String, val done: Boolean)
