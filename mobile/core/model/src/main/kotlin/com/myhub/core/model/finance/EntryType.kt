package com.myhub.core.model.finance

enum class EntryType(val label: String) {
    INCOME("Receita"),
    EXPENSE("Despesa"),
    ;

    companion object {
        fun fromLabel(value: String): EntryType? = entries.firstOrNull { it.label == value.trim() }
    }
}

enum class RecurrenceFrequency(val label: String) {
    MONTHLY("Mensal"),
    WEEKLY("Semanal"),
    ;

    companion object {
        fun fromLabel(value: String): RecurrenceFrequency? = entries.firstOrNull { it.label == value.trim() }
    }
}
