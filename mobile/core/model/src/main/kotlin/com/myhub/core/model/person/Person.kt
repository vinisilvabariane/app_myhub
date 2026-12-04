package com.myhub.core.model.person

/** Aba `Pessoas`. Só "Eu" é criada pelo app; o resto vem de backups antigos. */
data class Person(
    val id: String,
    val name: String,
    val color: String,
    val active: Boolean,
    val createdAt: String,
)
