package com.myhub.core.domain.policy

import kotlin.math.floor

/** Porte de `roundMoney_` e `parseMoney_`: valores em reais, 2 casas depois de cada operação. */
object Money {
    /** Igual ao JS `Math.round((n + Number.EPSILON) * 100) / 100` (meio arredonda para cima). */
    fun round(value: Double): Double = if (value.isFinite()) floor((value + EPSILON) * 100.0 + 0.5) / 100.0 else Double.NaN

    private const val EPSILON = 2.220446049250313E-16

    fun sum(values: Iterable<Double>): Double = round(values.sum())

    /** Aceita `1234.56`, `1.234,56`, `R$ 1.234,56` e `1234,56`. Inválido vira `NaN`. */
    fun parse(raw: String?): Double {
        var text = raw.orEmpty().replace(Regex("\\s"), "").replace(Regex("R\\$", RegexOption.IGNORE_CASE), "")
        if (text.isEmpty()) return Double.NaN
        if (text.contains(',')) text = text.replace(".", "").replace(',', '.')
        return text.toDoubleOrNull()?.let(::round) ?: Double.NaN
    }

    /** Campo opcional: vazio é zero. */
    fun parseOptional(raw: String?): Double = if (raw.isNullOrBlank()) 0.0 else parse(raw)
}
