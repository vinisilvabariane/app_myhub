package com.myhub.core.designsystem.format

import java.text.NumberFormat
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.YearMonth
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle
import java.util.Locale

/** Formatação pt-BR usada em todas as telas. */
object HubFormat {
    val ptBr: Locale = Locale.forLanguageTag("pt-BR")
    private val currency = NumberFormat.getCurrencyInstance(ptBr)
    private val shortDate = DateTimeFormatter.ofPattern("dd 'de' MMM", ptBr)
    private val longDate = DateTimeFormatter.ofPattern("dd/MM/yyyy", ptBr)
    private val monthLabel = DateTimeFormatter.ofPattern("MMMM 'de' yyyy", ptBr)
    private val dayHeader = DateTimeFormatter.ofPattern("EEEE, d 'de' MMMM", ptBr)
    private val dateTime = DateTimeFormatter.ofPattern("dd 'de' MMM, HH:mm", ptBr)
    private val hhmm = DateTimeFormatter.ofPattern("HH:mm")

    /** `R$ 1.234,56`. O NBSP do formatador vira espaço comum para não quebrar a medida do texto. */
    fun money(value: Double): String = currency.format(if (value.isFinite()) value else 0.0).replace(' ', ' ')

    /** Valor para pré-preencher um campo de edição: `1234,56`. */
    fun moneyInput(value: Double): String = if (value == 0.0) "" else String.format(ptBr, "%.2f", value)

    fun shortDate(date: LocalDate?): String = date?.format(shortDate)?.replace(".", "") ?: "sem prazo"

    fun longDate(date: LocalDate?): String = date?.format(longDate) ?: "—"

    fun month(month: YearMonth): String = month.atDay(1).format(monthLabel).replaceFirstChar { it.titlecase(ptBr) }

    fun dayHeader(date: LocalDate): String = date.format(dayHeader).replaceFirstChar { it.titlecase(ptBr) }

    fun time(time: LocalTime?): String = time?.format(hhmm) ?: "Dia todo"

    fun weekdayShort(day: DayOfWeek): String = day.getDisplayName(TextStyle.SHORT, ptBr).removeSuffix(".").lowercase(ptBr)

    fun relativeDate(date: LocalDate?, today: LocalDate = LocalDate.now()): String = when (date) {
        null -> "Sem data"
        today -> "Hoje"
        today.plusDays(1) -> "Amanhã"
        today.minusDays(1) -> "Ontem"
        else -> shortDate(date)
    }

    /** Carimbo ISO (`2026-08-05T14:03:00Z`) ou só a data. */
    fun dateTime(iso: String?, zone: ZoneId = ZoneId.systemDefault()): String {
        if (iso.isNullOrBlank()) return "Data não registrada"
        return runCatching { Instant.parse(iso).atZone(zone).format(dateTime).replace(".", "") }
            .getOrElse { runCatching { longDate(LocalDate.parse(iso.take(10))) }.getOrDefault(iso) }
    }
}
