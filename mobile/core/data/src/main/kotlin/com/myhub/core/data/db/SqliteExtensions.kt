package com.myhub.core.data.db

import android.content.ContentValues
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalTime

/**
 * Upsert por `id` compatível com o SQLite do API 26 (3.18), que não tem
 * `ON CONFLICT DO UPDATE`. `REPLACE` não serve: apagaria a linha e dispararia o
 * `ON DELETE CASCADE` das movimentações de uma reserva.
 */
internal fun SQLiteDatabase.upsert(table: String, values: ContentValues) {
    val id = values.getAsString("id")
    val updated = update(table, values, "id = ?", arrayOf(id))
    if (updated == 0) insertOrThrow(table, null, values)
}

internal inline fun <T> SQLiteDatabase.inTransaction(block: SQLiteDatabase.() -> T): T {
    beginTransaction()
    try {
        val result = block()
        setTransactionSuccessful()
        return result
    } finally {
        endTransaction()
    }
}

internal inline fun <T> Cursor.mapAll(row: Cursor.() -> T): List<T> = use {
    buildList { while (moveToNext()) add(row()) }
}

internal fun Cursor.string(column: String): String = getString(getColumnIndexOrThrow(column)) ?: ""

internal fun Cursor.stringOrNull(column: String): String? {
    val index = getColumnIndexOrThrow(column)
    return if (isNull(index)) null else getString(index)?.takeIf { it.isNotBlank() }
}

internal fun Cursor.double(column: String): Double = getDouble(getColumnIndexOrThrow(column))

internal fun Cursor.bool(column: String): Boolean = getInt(getColumnIndexOrThrow(column)) != 0

/** Datas inválidas viram `null` em vez de derrubar a leitura da tabela inteira. */
internal fun parseDateOrNull(value: String?): LocalDate? =
    value?.trim()?.takeIf { it.length >= 10 }?.let { runCatching { LocalDate.parse(it.substring(0, 10)) }.getOrNull() }

internal fun parseTimeOrNull(value: String?): LocalTime? =
    value?.trim()?.takeIf { it.isNotEmpty() }?.let { runCatching { LocalTime.parse(it) }.getOrNull() }

/** Mesmo formato da coluna `DiasSemana` da planilha: CSV de 0–6, 0 = domingo. */
fun encodeWeekdays(days: Set<DayOfWeek>): String = days.map { it.value % 7 }.sorted().joinToString(",")

fun decodeWeekdays(value: String): Set<DayOfWeek> = value.split(',')
    .mapNotNull { it.trim().toIntOrNull() }
    .filter { it in 0..6 }
    .map { if (it == 0) DayOfWeek.SUNDAY else DayOfWeek.of(it) }
    .toSortedSet()
