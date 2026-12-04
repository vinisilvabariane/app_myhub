package com.myhub.core.data.contract

import com.myhub.core.model.agenda.AgendaEvent
import com.myhub.core.model.finance.Entry
import com.myhub.core.model.note.Note
import com.myhub.core.model.person.Person
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.Reserve
import com.myhub.core.model.task.Task
import kotlinx.coroutines.flow.StateFlow

/**
 * Sinal de "algo mudou no banco". Toda escrita incrementa a versão; as telas observam
 * e recarregam — o papel que o `useLiveQuery` fazia no app legado.
 */
interface IDataChanges {
    val version: StateFlow<Long>
    fun notifyChanged()
}

interface IEntryStore {
    fun all(): List<Entry>
    fun find(id: String): Entry?
    fun upsert(entry: Entry)
    fun delete(id: String): Boolean
}

interface IReserveStore {
    fun reserves(): List<Reserve>
    fun findReserve(id: String): Reserve?
    fun movements(): List<Movement>
    fun movementsOf(reserveId: String): List<Movement>
    fun findMovement(id: String): Movement?

    /** Reserva e saldo inicial entram juntos, na mesma transação. */
    fun upsertReserve(reserve: Reserve, initial: Movement? = null)

    /** Apaga a reserva e todas as suas movimentações. */
    fun deleteReserve(id: String): Boolean
    fun upsertMovement(movement: Movement)
    fun deleteMovement(id: String): Boolean
}

interface ITaskStore {
    fun all(): List<Task>
    fun find(id: String): Task?
    fun upsert(task: Task)
    fun delete(id: String): Boolean
}

interface IAgendaStore {
    fun all(): List<AgendaEvent>
    fun find(id: String): AgendaEvent?
    fun upsert(event: AgendaEvent)
    fun delete(id: String): Boolean
}

interface INoteStore {
    /** Fixadas primeiro, depois as mais recentes. */
    fun all(): List<Note>
    fun find(id: String): Note?
    fun upsert(note: Note)
    fun delete(id: String): Boolean
}

interface IPersonStore {
    fun all(): List<Person>
    fun upsert(person: Person)
}

/** Um registro do backup completo: a tabela e a linha inteira em JSON (chaves camelCase). */
data class BackupRecord(val table: String, val json: String)

interface IBackupStore {
    /** Ordem segura para restaurar: reservas antes de movimentações. */
    val tables: List<String>
    fun export(): List<BackupRecord>

    /** Upsert por ID em uma única transação. Devolve quantos registros entraram. */
    fun restore(records: List<BackupRecord>): Int
}
