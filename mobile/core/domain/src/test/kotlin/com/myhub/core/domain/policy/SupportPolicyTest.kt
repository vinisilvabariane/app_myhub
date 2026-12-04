package com.myhub.core.domain.policy

import com.myhub.core.model.agenda.AgendaCategory
import com.myhub.core.model.agenda.AgendaEvent
import com.myhub.core.model.task.Recurrence
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskPriority
import com.myhub.core.model.task.TaskStatus
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalTime
import java.time.YearMonth
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SupportPolicyTest {
    @Test
    fun parseMoneyAcceptsSheetFormats() {
        assertEquals(1234.56, Money.parse("1234.56"), 0.0)
        assertEquals(1234.56, Money.parse("1.234,56"), 0.0)
        assertEquals(1234.56, Money.parse("R$ 1.234,56"), 0.0)
        assertEquals(1234.56, Money.parse("1234,56"), 0.0)
        assertTrue(Money.parse("abc").isNaN())
        assertEquals(1.01, Money.round(1.005), 0.0)
    }

    @Test
    fun flexibleDateAcceptsIsoAndBrazilian() {
        assertEquals(LocalDate.parse("2026-08-05"), Csv.parseFlexibleDate("2026-08-05"))
        assertEquals(LocalDate.parse("2026-08-05"), Csv.parseFlexibleDate("5/8/2026"))
        assertEquals(LocalDate.parse("2026-08-05"), Csv.parseFlexibleDate("2026-08-05T12:00:00"))
        assertNull(Csv.parseFlexibleDate("31/02/2026"))
        assertNull(Csv.parseFlexibleDate("lixo"))
    }

    @Test
    fun csvDetectsDelimiterQuotesAndHeaderWithoutAccents() {
        val table = Csv.parse("﻿ID;Descrição;Valor\r\n1;\"Aluguel; casa\";1.500,00\r\n2;\"Diz \"\"oi\"\"\";10\r\n")
        assertEquals(listOf("id", "descricao", "valor"), table.header)
        assertEquals("Aluguel; casa", table.reader(table.rows[0])(arrayOf("Descricao")))
        assertEquals("Diz \"oi\"", table.reader(table.rows[1])(arrayOf("Descrição")))
        val roundTrip = Csv.parse(Csv.write(listOf("Tabela", "Dados"), listOf(listOf("notes", "{\"a\":\"x;y\"}"))))
        assertEquals("{\"a\":\"x;y\"}", roundTrip.reader(roundTrip.rows[0])(arrayOf("Dados")))
    }

    @Test
    fun backupDetectsSheets() {
        assertEquals(BackupPolicy.Sheet.MOVEMENTS, BackupPolicy.detect(Csv.parse("ID,ReservaID,Valor\n1,2,3")))
        assertEquals(BackupPolicy.Sheet.ENTRIES, BackupPolicy.detect(Csv.parse("ID,DataInicio,Valor\n1,2,3")))
        assertEquals(BackupPolicy.Sheet.TASKS, BackupPolicy.detect(Csv.parse("ID,Titulo,Prioridade\n1,2,3")))
    }

    private fun event(date: String, recurrence: Recurrence, time: LocalTime? = null, title: String = "x") =
        AgendaEvent(title, title, LocalDate.parse(date), time, AgendaCategory.PERSONAL, "", recurrence, "a", "a")

    @Test
    fun agendaRecurrences() {
        val aug = YearMonth.of(2026, 8)
        assertEquals(listOf(LocalDate.parse("2026-08-12")), AgendaPolicy.occurrencesForMonth(event("2026-08-12", Recurrence.NONE), aug))
        assertTrue(AgendaPolicy.occurrencesForMonth(event("2026-08-12", Recurrence.NONE), aug.plusMonths(1)).isEmpty())
        val weekly = AgendaPolicy.occurrencesForMonth(event("2026-08-12", Recurrence.WEEKLY), aug)
        assertEquals(3, weekly.size)
        assertTrue(weekly.all { it.dayOfWeek == DayOfWeek.WEDNESDAY })
        assertEquals(LocalDate.parse("2026-09-30"), AgendaPolicy.occurrencesForMonth(event("2026-08-31", Recurrence.MONTHLY), YearMonth.of(2026, 9)).single())
        val byDate = AgendaPolicy.byDate(listOf(event("2026-08-12", Recurrence.NONE, LocalTime.of(10, 0), "b"), event("2026-08-12", Recurrence.NONE, null, "a")), aug)
        assertEquals(listOf("a", "b"), byDate.getValue(LocalDate.parse("2026-08-12")).map { it.event.title })
    }

    private fun task(id: String, status: TaskStatus = TaskStatus.TODO, due: String? = null, completed: String? = null, assignee: String = "Eu", category: String = "Pessoal") =
        Task(id, id, "", status, TaskPriority.MEDIUM, due?.let(LocalDate::parse), category, assignee, Recurrence.NONE, "2026-08-01T12:00:00Z", completed)

    @Test
    fun tasksGroupAndKanban() {
        val today = LocalDate.parse("2026-08-10")
        val tasks = listOf(
            task("late", due = "2026-08-01"),
            task("today", due = "2026-08-10"),
            task("next", due = "2026-08-20"),
            task("none"),
            task("doing", TaskStatus.DOING),
            task("done", TaskStatus.DONE, completed = "2026-08-10T09:00:00Z"),
            task("other", assignee = "Ana", category = "Casa"),
        )
        val overview = TaskPolicy.overview(tasks, "", today, ZoneOffset.UTC)
        assertEquals(listOf("overdue", "today", "upcoming", "unscheduled"), overview.agenda.map { it.key })
        assertEquals(listOf("late"), overview.agenda[0].tasks.map { it.id })
        assertEquals(listOf(4, 1, 1), overview.columns.map { it.tasks.size })
        assertEquals(1, overview.summary.overdue)
        assertEquals("completed-today", overview.history.single().key)
        assertTrue(overview.tasks.none { it.id == "other" })
    }
}
