package com.myhub.core.model.finance

import java.time.LocalDate

/** Um lançamento expandido em uma data concreta (recorrentes geram várias). */
data class EntryOccurrence(
    val entry: Entry,
    val date: LocalDate,
)
