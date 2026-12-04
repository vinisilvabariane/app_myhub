package com.myhub.core.data.store

import android.content.ContentValues
import android.database.Cursor
import com.myhub.core.data.contract.BackupRecord
import com.myhub.core.data.contract.IBackupStore
import com.myhub.core.data.contract.IDataChanges
import com.myhub.core.data.db.MyHubDatabase
import com.myhub.core.data.db.Tables
import com.myhub.core.data.db.inTransaction
import com.myhub.core.data.db.upsert
import org.json.JSONObject

/**
 * Backup completo: uma linha por registro, com a tabela e a linha inteira em JSON.
 *
 * Usa as mesmas chaves do backup do app legado (camelCase do Drizzle: `startDate`,
 * `reserveId`, `agendaEvents`…), então um arquivo exportado lá restaura aqui e vice-versa.
 */
class SqliteBackupStore(private val database: MyHubDatabase, private val changes: IDataChanges) : IBackupStore {

    private val tableByKey = linkedMapOf(
        "entries" to Tables.ENTRIES,
        "reserves" to Tables.RESERVES,
        "movements" to Tables.MOVEMENTS,
        "tasks" to Tables.TASKS,
        "people" to Tables.PEOPLE,
        "agendaEvents" to Tables.AGENDA,
        "notes" to Tables.NOTES,
    )

    /** Colunas INTEGER usadas como booleano: no JSON elas são `true`/`false`. */
    private val booleanColumns = setOf("recurring", "pinned", "active")

    override val tables: List<String> = tableByKey.keys.toList()

    override fun export(): List<BackupRecord> {
        val db = database.readableDatabase
        return tableByKey.flatMap { (key, table) ->
            db.query(table, null, null, null, null, null, null).use { cursor ->
                buildList { while (cursor.moveToNext()) add(BackupRecord(key, rowToJson(cursor).toString())) }
            }
        }
    }

    override fun restore(records: List<BackupRecord>): Int {
        val byTable = records.groupBy { it.table }
        val count = database.writableDatabase.inTransaction {
            var imported = 0
            for ((key, table) in tableByKey) {
                val columns = columnsOf(table)
                for (record in byTable[key].orEmpty()) {
                    val values = runCatching { jsonToValues(JSONObject(record.json), columns) }.getOrNull() ?: continue
                    // Movimentação sem a reserva correspondente quebraria a chave estrangeira:
                    // a linha é ignorada em vez de derrubar a restauração inteira.
                    val ok = runCatching { upsert(table, values) }.isSuccess
                    if (ok) imported++
                }
            }
            imported
        }
        if (count > 0) changes.notifyChanged()
        return count
    }

    private fun columnsOf(table: String): Set<String> =
        database.readableDatabase.rawQuery("PRAGMA table_info($table)", null).use { cursor ->
            buildSet { while (cursor.moveToNext()) add(cursor.getString(cursor.getColumnIndexOrThrow("name"))) }
        }

    private fun rowToJson(cursor: Cursor): JSONObject {
        val json = JSONObject()
        for (index in 0 until cursor.columnCount) {
            val column = cursor.getColumnName(index)
            val key = column.toCamelCase()
            when {
                cursor.isNull(index) -> json.put(key, JSONObject.NULL)
                column in booleanColumns -> json.put(key, cursor.getInt(index) != 0)
                cursor.getType(index) == Cursor.FIELD_TYPE_FLOAT -> json.put(key, cursor.getDouble(index))
                cursor.getType(index) == Cursor.FIELD_TYPE_INTEGER -> json.put(key, cursor.getLong(index))
                else -> json.put(key, cursor.getString(index))
            }
        }
        return json
    }

    /** Ignora chaves desconhecidas e linhas sem `id`; o resto vira upsert. */
    private fun jsonToValues(json: JSONObject, columns: Set<String>): ContentValues? {
        if (json.optString("id").isBlank()) return null
        val values = ContentValues()
        for (key in json.keys()) {
            val column = key.toSnakeCase()
            if (column !in columns) continue
            when (val value = json.get(key)) {
                JSONObject.NULL -> values.putNull(column)
                is Boolean -> values.put(column, if (value) 1 else 0)
                is Int -> values.put(column, value)
                is Long -> values.put(column, value)
                is Number -> values.put(column, value.toDouble())
                else -> values.put(column, value.toString())
            }
        }
        return values
    }

    private fun String.toCamelCase(): String =
        split('_').mapIndexed { i, part -> if (i == 0) part else part.replaceFirstChar(Char::uppercaseChar) }.joinToString("")

    private fun String.toSnakeCase(): String = buildString {
        this@toSnakeCase.forEach { char -> if (char.isUpperCase()) append('_').append(char.lowercaseChar()) else append(char) }
    }
}
