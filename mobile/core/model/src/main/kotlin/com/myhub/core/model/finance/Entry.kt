package com.myhub.core.model.finance

import java.time.DayOfWeek
import java.time.LocalDate

/** Aba `Financeiro_Lancamentos`. Valor em reais, sempre arredondado a 2 casas. */
data class Entry(
    val id: String,
    val type: EntryType,
    val description: String,
    val category: String,
    val value: Double,
    val startDate: LocalDate,
    val recurring: Boolean,
    val endDate: LocalDate?,
    val notes: String,
    val recurrenceFrequency: RecurrenceFrequency,
    val weekdays: Set<DayOfWeek>,
    val createdAt: String,
    val updatedAt: String,
)
