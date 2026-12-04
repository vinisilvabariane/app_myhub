package com.myhub.core.domain.policy

import java.text.Normalizer
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.ResolverStyle

/**
 * Leitura e escrita dos CSV das planilhas e do backup completo.
 *
 * O separador é detectado no cabeçalho (`,` do Sheets ou `;` do Excel pt-BR). Cabeçalhos
 * são comparados sem acento e sem caixa: `Descricao`, `Descrição` e `DESCRICAO` são iguais.
 */
object Csv {
    private const val BOM = '﻿'

    data class Table(val header: List<String>, val rows: List<List<String>>) {
        fun reader(row: List<String>): (Array<out String>) -> String = { names ->
            names.firstNotNullOfOrNull { name ->
                header.indexOf(normalizeHeader(name)).takeIf { it >= 0 }?.let { row.getOrNull(it) }
            }.orEmpty()
        }

        fun has(vararg names: String): Boolean = names.all { normalizeHeader(it) in header }
    }

    fun normalizeHeader(value: String): String =
        Normalizer.normalize(value, Normalizer.Form.NFD)
            .replace(Regex("\\p{M}"), "")
            .lowercase()
            .replace(Regex("[^a-z0-9]"), "")

    /** Divide respeitando aspas, inclusive quebras de linha dentro de células aspadas. */
    private fun records(text: String): List<String> {
        val out = mutableListOf<String>()
        val current = StringBuilder()
        var quoted = false
        var index = 0
        while (index < text.length) {
            val char = text[index]
            when {
                char == '"' -> { quoted = !quoted; current.append(char) }
                (char == '\n' || char == '\r') && !quoted -> {
                    if (char == '\r' && text.getOrNull(index + 1) == '\n') index++
                    out += current.toString()
                    current.clear()
                }
                else -> current.append(char)
            }
            index++
        }
        if (current.isNotEmpty()) out += current.toString()
        return out
    }

    private fun splitRow(row: String, delimiter: Char): List<String> {
        val out = mutableListOf<String>()
        val value = StringBuilder()
        var quoted = false
        var index = 0
        while (index < row.length) {
            val char = row[index]
            when {
                char == '"' && quoted && row.getOrNull(index + 1) == '"' -> { value.append('"'); index++ }
                char == '"' -> quoted = !quoted
                char == delimiter && !quoted -> { out += value.toString().trim(); value.clear() }
                else -> value.append(char)
            }
            index++
        }
        out += value.toString().trim()
        return out
    }

    fun parse(text: String): Table {
        val lines = records(text.removePrefix(BOM.toString()).trim()).filter { it.isNotBlank() }
        if (lines.size < 2) return Table(emptyList(), emptyList())
        val delimiter = if (lines[0].contains(';')) ';' else ','
        return Table(
            header = splitRow(lines[0], delimiter).map(::normalizeHeader),
            rows = lines.drop(1).map { splitRow(it, delimiter) },
        )
    }

    private fun cell(value: Any?): String {
        val text = value?.toString().orEmpty()
        return if (text.any { it == ';' || it == '"' || it == ',' || it == '\n' }) "\"${text.replace("\"", "\"\"")}\"" else text
    }

    /** BOM na frente para o Excel pt-BR abrir os acentos corretamente. */
    fun write(header: List<String>, rows: List<List<Any?>>): String =
        BOM + (listOf(header) + rows).joinToString("\r\n") { row -> row.joinToString(";") { cell(it) } }

    /** STRICT: `31/02/2026` é inválido, não "28/02" (o resolver padrão ajusta em silêncio). */
    private val brazilian = DateTimeFormatter.ofPattern("d/M/uuuu").withResolverStyle(ResolverStyle.STRICT)

    /** Aceita `AAAA-MM-DD`, `dd/MM/aaaa` (valor exibido pelo Sheets) e ISO com hora. */
    fun parseFlexibleDate(raw: String?): LocalDate? {
        val text = raw?.trim().orEmpty()
        if (text.isEmpty()) return null
        runCatching { return LocalDate.parse(text.take(10)) }
        Regex("^(\\d{1,2})/(\\d{1,2})/(\\d{4})").find(text)?.let { match ->
            return runCatching { LocalDate.parse(match.value, brazilian) }.getOrNull()
        }
        return null
    }

    /** Porte de `toBoolean_`. */
    fun toBoolean(raw: String?): Boolean = raw?.trim()?.lowercase() in setOf("true", "sim", "1")
}
