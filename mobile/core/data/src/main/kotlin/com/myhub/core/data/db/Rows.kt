package com.myhub.core.data.db

import android.content.ContentValues
import android.database.Cursor
import com.myhub.core.model.agenda.AgendaCategory
import com.myhub.core.model.agenda.AgendaEvent
import com.myhub.core.model.finance.Entry
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.RecurrenceFrequency
import com.myhub.core.model.note.Note
import com.myhub.core.model.note.NoteItem
import com.myhub.core.model.person.Person
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.MovementType
import com.myhub.core.model.reserve.Reserve
import com.myhub.core.model.task.Recurrence
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskPriority
import com.myhub.core.model.task.TaskStatus
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import org.json.JSONArray
import org.json.JSONObject

/** Conversão linha ↔ modelo. Leitura tolerante: valor desconhecido cai no padrão da coluna. */
internal object Rows {
    private val hhmm = DateTimeFormatter.ofPattern("HH:mm")

    fun entry(c: Cursor) = Entry(
        id = c.string("id"),
        type = EntryType.fromLabel(c.string("type")) ?: EntryType.EXPENSE,
        description = c.string("description"),
        category = c.string("category"),
        value = c.double("value"),
        startDate = parseDateOrNull(c.string("start_date")) ?: LocalDate.now(),
        recurring = c.bool("recurring"),
        endDate = parseDateOrNull(c.stringOrNull("end_date")),
        notes = c.string("notes"),
        recurrenceFrequency = RecurrenceFrequency.fromLabel(c.string("recurrence_frequency")) ?: RecurrenceFrequency.MONTHLY,
        weekdays = decodeWeekdays(c.string("weekdays")),
        createdAt = c.string("created_at"),
        updatedAt = c.string("updated_at"),
    )

    fun values(e: Entry) = ContentValues().apply {
        put("id", e.id)
        put("type", e.type.label)
        put("description", e.description)
        put("category", e.category)
        put("value", e.value)
        put("start_date", e.startDate.toString())
        put("recurring", if (e.recurring) 1 else 0)
        put("end_date", e.endDate?.toString())
        put("notes", e.notes)
        put("recurrence_frequency", e.recurrenceFrequency.label)
        put("weekdays", encodeWeekdays(e.weekdays))
        put("created_at", e.createdAt)
        put("updated_at", e.updatedAt)
    }

    fun reserve(c: Cursor) = Reserve(
        id = c.string("id"),
        name = c.string("name"),
        category = c.string("category"),
        goal = c.double("goal"),
        monthlyContribution = c.double("monthly_contribution"),
        createdAt = c.string("created_at"),
        updatedAt = c.string("updated_at"),
    )

    fun values(r: Reserve) = ContentValues().apply {
        put("id", r.id)
        put("name", r.name)
        put("category", r.category)
        put("goal", r.goal)
        put("monthly_contribution", r.monthlyContribution)
        put("created_at", r.createdAt)
        put("updated_at", r.updatedAt)
    }

    fun movement(c: Cursor) = Movement(
        id = c.string("id"),
        reserveId = c.string("reserve_id"),
        date = parseDateOrNull(c.string("date")) ?: LocalDate.now(),
        type = MovementType.fromLabel(c.string("type")) ?: MovementType.DEPOSIT,
        value = c.double("value"),
        notes = c.string("notes"),
        createdAt = c.string("created_at"),
    )

    fun values(m: Movement) = ContentValues().apply {
        put("id", m.id)
        put("reserve_id", m.reserveId)
        put("date", m.date.toString())
        put("type", m.type.label)
        put("value", m.value)
        put("notes", m.notes)
        put("created_at", m.createdAt)
    }

    fun task(c: Cursor) = Task(
        id = c.string("id"),
        title = c.string("title"),
        description = c.string("description"),
        status = TaskStatus.fromLabel(c.string("status")) ?: TaskStatus.TODO,
        priority = TaskPriority.fromLabel(c.string("priority")) ?: TaskPriority.MEDIUM,
        dueDate = parseDateOrNull(c.stringOrNull("due_date")),
        category = c.string("category"),
        assignee = c.string("assignee"),
        recurrence = Recurrence.fromLabel(c.string("recurrence")) ?: Recurrence.NONE,
        createdAt = c.string("created_at"),
        completedAt = c.stringOrNull("completed_at"),
    )

    fun values(t: Task) = ContentValues().apply {
        put("id", t.id)
        put("title", t.title)
        put("description", t.description)
        put("status", t.status.label)
        put("priority", t.priority.label)
        put("due_date", t.dueDate?.toString())
        put("category", t.category)
        put("assignee", t.assignee)
        put("recurrence", t.recurrence.label)
        put("created_at", t.createdAt)
        put("completed_at", t.completedAt)
    }

    fun agenda(c: Cursor) = AgendaEvent(
        id = c.string("id"),
        title = c.string("title"),
        date = parseDateOrNull(c.string("date")) ?: LocalDate.now(),
        time = parseTimeOrNull(c.string("time")),
        category = AgendaCategory.fromLabel(c.string("category")) ?: AgendaCategory.OTHER,
        notes = c.string("notes"),
        recurrence = Recurrence.fromLabel(c.string("recurrence")) ?: Recurrence.NONE,
        createdAt = c.string("created_at"),
        updatedAt = c.string("updated_at"),
    )

    fun values(a: AgendaEvent) = ContentValues().apply {
        put("id", a.id)
        put("title", a.title)
        put("date", a.date.toString())
        put("time", a.time?.format(hhmm) ?: "")
        put("category", a.category.label)
        put("notes", a.notes)
        put("recurrence", a.recurrence.label)
        put("created_at", a.createdAt)
        put("updated_at", a.updatedAt)
    }

    fun note(c: Cursor) = Note(
        id = c.string("id"),
        title = c.string("title"),
        body = c.string("body"),
        items = parseItems(c.string("items")),
        pinned = c.bool("pinned"),
        createdAt = c.string("created_at"),
        updatedAt = c.string("updated_at"),
    )

    fun values(n: Note) = ContentValues().apply {
        put("id", n.id)
        put("title", n.title)
        put("body", n.body)
        put("items", serializeItems(n.items))
        put("pinned", if (n.pinned) 1 else 0)
        put("created_at", n.createdAt)
        put("updated_at", n.updatedAt)
    }

    fun person(c: Cursor) = Person(
        id = c.string("id"),
        name = c.string("name"),
        color = c.string("color"),
        active = c.bool("active"),
        createdAt = c.string("created_at"),
    )

    fun values(p: Person) = ContentValues().apply {
        put("id", p.id)
        put("name", p.name)
        put("color", p.color)
        put("active", if (p.active) 1 else 0)
        put("created_at", p.createdAt)
    }

    /** JSON tolerante: uma nota corrompida vira nota sem checklist, nunca derruba a tela. */
    fun parseItems(raw: String): List<NoteItem> = runCatching {
        val array = JSONArray(raw.ifBlank { "[]" })
        (0 until array.length()).mapNotNull { index ->
            val item = array.optJSONObject(index) ?: return@mapNotNull null
            val id = item.optString("id")
            if (id.isBlank()) null else NoteItem(id, item.optString("text"), item.optBoolean("done"))
        }
    }.getOrDefault(emptyList())

    fun serializeItems(items: List<NoteItem>): String = JSONArray().apply {
        items.forEach { put(JSONObject().put("id", it.id).put("text", it.text).put("done", it.done)) }
    }.toString()
}
