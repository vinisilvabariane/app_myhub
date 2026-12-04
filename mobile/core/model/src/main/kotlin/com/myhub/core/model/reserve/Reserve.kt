package com.myhub.core.model.reserve

import java.time.LocalDate

/** Aba `Financeiro_Reservas`. O saldo nunca é campo: vem do histórico de movimentações. */
data class Reserve(
    val id: String,
    val name: String,
    val category: String,
    val goal: Double,
    val monthlyContribution: Double,
    val createdAt: String,
    val updatedAt: String,
)

/** Aba `Financeiro_Movimentacoes`. */
data class Movement(
    val id: String,
    val reserveId: String,
    val date: LocalDate,
    val type: MovementType,
    val value: Double,
    val notes: String,
    val createdAt: String,
)

enum class MovementType(val label: String) {
    DEPOSIT("Entrada"),
    WITHDRAW("Saída"),
    ;

    companion object {
        fun fromLabel(value: String): MovementType? = entries.firstOrNull { it.label == value.trim() }
    }
}

data class ReserveWithBalance(
    val reserve: Reserve,
    val balance: Double,
    /** 0–100. Zero quando a reserva não tem meta. */
    val progress: Double,
    /** Mais recentes primeiro. */
    val movements: List<Movement>,
)
