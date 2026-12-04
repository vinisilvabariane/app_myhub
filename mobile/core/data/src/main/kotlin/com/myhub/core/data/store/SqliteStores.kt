package com.myhub.core.data.store

import com.myhub.core.data.contract.IAgendaStore
import com.myhub.core.data.contract.IDataChanges
import com.myhub.core.data.contract.IEntryStore
import com.myhub.core.data.contract.INoteStore
import com.myhub.core.data.contract.IPersonStore
import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.data.contract.ITaskStore
import com.myhub.core.data.db.MyHubDatabase
import com.myhub.core.data.db.Rows
import com.myhub.core.data.db.Tables
import com.myhub.core.data.db.inTransaction
import com.myhub.core.data.db.mapAll
import com.myhub.core.data.db.upsert
import com.myhub.core.model.agenda.AgendaEvent
import com.myhub.core.model.finance.Entry
import com.myhub.core.model.note.Note
import com.myhub.core.model.person.Person
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.Reserve
import com.myhub.core.model.task.Task

/** Chamadas síncronas: os casos de uso já rodam em `Dispatchers.IO`. */

class SqliteEntryStore(private val database: MyHubDatabase, private val changes: IDataChanges) : IEntryStore {
    override fun all(): List<Entry> =
        database.readableDatabase.query(Tables.ENTRIES, null, null, null, null, null, "start_date ASC").mapAll(Rows::entry)

    override fun find(id: String): Entry? =
        database.readableDatabase.query(Tables.ENTRIES, null, "id = ?", arrayOf(id), null, null, null).mapAll(Rows::entry).firstOrNull()

    override fun upsert(entry: Entry) {
        database.writableDatabase.upsert(Tables.ENTRIES, Rows.values(entry))
        changes.notifyChanged()
    }

    override fun delete(id: String): Boolean =
        (database.writableDatabase.delete(Tables.ENTRIES, "id = ?", arrayOf(id)) > 0).also { if (it) changes.notifyChanged() }
}

class SqliteReserveStore(private val database: MyHubDatabase, private val changes: IDataChanges) : IReserveStore {
    override fun reserves(): List<Reserve> =
        database.readableDatabase.query(Tables.RESERVES, null, null, null, null, null, "name COLLATE NOCASE ASC").mapAll(Rows::reserve)

    override fun findReserve(id: String): Reserve? =
        database.readableDatabase.query(Tables.RESERVES, null, "id = ?", arrayOf(id), null, null, null).mapAll(Rows::reserve).firstOrNull()

    override fun movements(): List<Movement> =
        database.readableDatabase.query(Tables.MOVEMENTS, null, null, null, null, null, "date DESC, created_at DESC").mapAll(Rows::movement)

    override fun movementsOf(reserveId: String): List<Movement> =
        database.readableDatabase.query(Tables.MOVEMENTS, null, "reserve_id = ?", arrayOf(reserveId), null, null, "date DESC, created_at DESC")
            .mapAll(Rows::movement)

    override fun findMovement(id: String): Movement? =
        database.readableDatabase.query(Tables.MOVEMENTS, null, "id = ?", arrayOf(id), null, null, null).mapAll(Rows::movement).firstOrNull()

    override fun upsertReserve(reserve: Reserve, initial: Movement?) {
        database.writableDatabase.inTransaction {
            upsert(Tables.RESERVES, Rows.values(reserve))
            if (initial != null) upsert(Tables.MOVEMENTS, Rows.values(initial))
        }
        changes.notifyChanged()
    }

    override fun deleteReserve(id: String): Boolean {
        val deleted = database.writableDatabase.inTransaction {
            delete(Tables.MOVEMENTS, "reserve_id = ?", arrayOf(id))
            delete(Tables.RESERVES, "id = ?", arrayOf(id)) > 0
        }
        if (deleted) changes.notifyChanged()
        return deleted
    }

    override fun upsertMovement(movement: Movement) {
        database.writableDatabase.upsert(Tables.MOVEMENTS, Rows.values(movement))
        changes.notifyChanged()
    }

    override fun deleteMovement(id: String): Boolean =
        (database.writableDatabase.delete(Tables.MOVEMENTS, "id = ?", arrayOf(id)) > 0).also { if (it) changes.notifyChanged() }
}

class SqliteTaskStore(private val database: MyHubDatabase, private val changes: IDataChanges) : ITaskStore {
    override fun all(): List<Task> =
        database.readableDatabase.query(Tables.TASKS, null, null, null, null, null, null).mapAll(Rows::task)

    override fun find(id: String): Task? =
        database.readableDatabase.query(Tables.TASKS, null, "id = ?", arrayOf(id), null, null, null).mapAll(Rows::task).firstOrNull()

    override fun upsert(task: Task) {
        database.writableDatabase.upsert(Tables.TASKS, Rows.values(task))
        changes.notifyChanged()
    }

    override fun delete(id: String): Boolean =
        (database.writableDatabase.delete(Tables.TASKS, "id = ?", arrayOf(id)) > 0).also { if (it) changes.notifyChanged() }
}

class SqliteAgendaStore(private val database: MyHubDatabase, private val changes: IDataChanges) : IAgendaStore {
    override fun all(): List<AgendaEvent> =
        database.readableDatabase.query(Tables.AGENDA, null, null, null, null, null, "date ASC, time ASC").mapAll(Rows::agenda)

    override fun find(id: String): AgendaEvent? =
        database.readableDatabase.query(Tables.AGENDA, null, "id = ?", arrayOf(id), null, null, null).mapAll(Rows::agenda).firstOrNull()

    override fun upsert(event: AgendaEvent) {
        database.writableDatabase.upsert(Tables.AGENDA, Rows.values(event))
        changes.notifyChanged()
    }

    override fun delete(id: String): Boolean =
        (database.writableDatabase.delete(Tables.AGENDA, "id = ?", arrayOf(id)) > 0).also { if (it) changes.notifyChanged() }
}

class SqliteNoteStore(private val database: MyHubDatabase, private val changes: IDataChanges) : INoteStore {
    override fun all(): List<Note> =
        database.readableDatabase.query(Tables.NOTES, null, null, null, null, null, "pinned DESC, updated_at DESC").mapAll(Rows::note)

    override fun find(id: String): Note? =
        database.readableDatabase.query(Tables.NOTES, null, "id = ?", arrayOf(id), null, null, null).mapAll(Rows::note).firstOrNull()

    override fun upsert(note: Note) {
        database.writableDatabase.upsert(Tables.NOTES, Rows.values(note))
        changes.notifyChanged()
    }

    override fun delete(id: String): Boolean =
        (database.writableDatabase.delete(Tables.NOTES, "id = ?", arrayOf(id)) > 0).also { if (it) changes.notifyChanged() }
}

class SqlitePersonStore(private val database: MyHubDatabase, private val changes: IDataChanges) : IPersonStore {
    override fun all(): List<Person> =
        database.readableDatabase.query(Tables.PEOPLE, null, null, null, null, null, "name ASC").mapAll(Rows::person)

    override fun upsert(person: Person) {
        database.writableDatabase.upsert(Tables.PEOPLE, Rows.values(person))
        changes.notifyChanged()
    }
}
