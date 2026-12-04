package com.myhub.core.data.db

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import java.time.Instant
import java.util.UUID

/**
 * Banco SQLite local, sem servidor. As tabelas e colunas são as mesmas do app legado
 * (React Native + Drizzle), então o backup CSV de um abre no outro.
 *
 * Valores monetários em REAL, datas-somente em `YYYY-MM-DD`, carimbos em ISO-8601.
 */
class MyHubDatabase(context: Context) : SQLiteOpenHelper(context.applicationContext, NAME, null, VERSION) {

    override fun onConfigure(db: SQLiteDatabase) {
        db.setForeignKeyConstraintsEnabled(true)
        db.enableWriteAheadLogging()
    }

    override fun onCreate(db: SQLiteDatabase) {
        SCHEMA.forEach(db::execSQL)
        seedSelf(db)
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        // Versão 1 é a primeira. Novas versões entram aqui como migrações incrementais,
        // nunca apagando tabelas: os dados só existem neste aparelho.
    }

    /** Substitui o seed de `getPeopleSheet_`: a dona do aparelho é "Eu". */
    private fun seedSelf(db: SQLiteDatabase) {
        db.insert(
            Tables.PEOPLE,
            null,
            ContentValues().apply {
                put("id", UUID.randomUUID().toString())
                put("name", SELF_NAME)
                put("color", "#7857F2")
                put("active", 1)
                put("created_at", Instant.now().toString())
            },
        )
    }

    companion object {
        const val NAME = "myhub.db"
        const val VERSION = 1
        const val SELF_NAME = "Eu"

        private val SCHEMA = listOf(
            """
            CREATE TABLE ${Tables.ENTRIES} (
                id TEXT PRIMARY KEY NOT NULL,
                type TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL DEFAULT 'Sem categoria',
                value REAL NOT NULL,
                start_date TEXT NOT NULL,
                recurring INTEGER NOT NULL DEFAULT 0,
                end_date TEXT,
                notes TEXT NOT NULL DEFAULT '',
                recurrence_frequency TEXT NOT NULL DEFAULT 'Mensal',
                weekdays TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """,
            "CREATE INDEX entries_start_date_idx ON ${Tables.ENTRIES}(start_date)",
            "CREATE INDEX entries_type_idx ON ${Tables.ENTRIES}(type)",
            """
            CREATE TABLE ${Tables.RESERVES} (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT NOT NULL,
                category TEXT NOT NULL DEFAULT 'Outros',
                goal REAL NOT NULL DEFAULT 0,
                monthly_contribution REAL NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE ${Tables.MOVEMENTS} (
                id TEXT PRIMARY KEY NOT NULL,
                reserve_id TEXT NOT NULL REFERENCES ${Tables.RESERVES}(id) ON DELETE CASCADE,
                date TEXT NOT NULL,
                type TEXT NOT NULL,
                value REAL NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            )
            """,
            "CREATE INDEX movements_reserve_idx ON ${Tables.MOVEMENTS}(reserve_id)",
            """
            CREATE TABLE ${Tables.TASKS} (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'Pendente',
                priority TEXT NOT NULL DEFAULT 'Média',
                due_date TEXT,
                category TEXT NOT NULL DEFAULT 'Pessoal',
                assignee TEXT NOT NULL DEFAULT '',
                recurrence TEXT NOT NULL DEFAULT 'Não repete',
                created_at TEXT NOT NULL,
                completed_at TEXT
            )
            """,
            "CREATE INDEX tasks_status_idx ON ${Tables.TASKS}(status)",
            "CREATE INDEX tasks_due_date_idx ON ${Tables.TASKS}(due_date)",
            """
            CREATE TABLE ${Tables.AGENDA} (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                date TEXT NOT NULL,
                time TEXT NOT NULL DEFAULT '',
                category TEXT NOT NULL DEFAULT 'Pessoal',
                notes TEXT NOT NULL DEFAULT '',
                recurrence TEXT NOT NULL DEFAULT 'Não repete',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """,
            "CREATE INDEX agenda_events_date_idx ON ${Tables.AGENDA}(date)",
            """
            CREATE TABLE ${Tables.NOTES} (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL DEFAULT '',
                body TEXT NOT NULL DEFAULT '',
                items TEXT NOT NULL DEFAULT '[]',
                pinned INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """,
            "CREATE INDEX notes_updated_idx ON ${Tables.NOTES}(updated_at)",
            """
            CREATE TABLE ${Tables.PEOPLE} (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT NOT NULL,
                color TEXT NOT NULL DEFAULT '#52796f',
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            )
            """,
        )
    }
}

object Tables {
    const val ENTRIES = "entries"
    const val RESERVES = "reserves"
    const val MOVEMENTS = "movements"
    const val TASKS = "tasks"
    const val AGENDA = "agenda_events"
    const val NOTES = "notes"
    const val PEOPLE = "people"
}
