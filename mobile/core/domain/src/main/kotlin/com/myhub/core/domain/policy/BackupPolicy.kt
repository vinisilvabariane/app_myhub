package com.myhub.core.domain.policy

import com.myhub.core.data.contract.BackupRecord
import com.myhub.core.data.contract.IBackupStore
import com.myhub.core.data.contract.IEntryStore
import com.myhub.core.data.contract.IPersonStore
import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.data.contract.ITaskStore
import com.myhub.core.domain.error.BackupErrors
import com.myhub.core.model.finance.Entry
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.RecurrenceFrequency
import com.myhub.core.model.person.Person
import com.myhub.core.model.reserve.Movement
import com.myhub.core.model.reserve.MovementType
import com.myhub.core.model.reserve.Reserve
import com.myhub.core.model.task.Recurrence
import com.myhub.core.model.task.Task
import com.myhub.core.model.task.TaskPriority
import com.myhub.core.model.task.TaskStatus
import java.time.DayOfWeek
import java.util.UUID

/**
 * Backup e importação por CSV.
 *
 * - **Backup completo**: colunas `Tabela;Dados`, uma linha por registro com o JSON inteiro.
 *   Mesmo formato do app legado, então os arquivos são intercambiáveis.
 * - **Abas da planilha**: CSV exportado do Google Sheets (Lançamentos, Reservas,
 *   Movimentações, Tarefas, Pessoas). A aba é reconhecida pelo cabeçalho.
 *
 * Tudo é upsert pelo `ID`: reimportar o mesmo arquivo não duplica nada. Linhas inválidas
 * são contadas como ignoradas em vez de derrubar o lote.
 */
object BackupPolicy {
    enum class Sheet(val label: String) {
        ENTRIES("Lançamentos"),
        LEGACY_ENTRIES("Lançamentos (formato antigo)"),
        RESERVES("Reservas"),
        MOVEMENTS("Movimentações de reserva"),
        TASKS("Tarefas"),
        PEOPLE("Pessoas da casa"),
    }

    fun export(records: List<BackupRecord>): String = Csv.write(listOf("Tabela", "Dados"), records.map { listOf(it.table, it.json) })

    fun detect(table: Csv.Table): Sheet? = when {
        table.has("ReservaID") -> Sheet.MOVEMENTS
        table.has("Meta") || table.has("AporteMensal") -> Sheet.RESERVES
        table.has("Cor", "Ativo") -> Sheet.PEOPLE
        table.has("Prioridade") || table.has("Titulo") -> Sheet.TASKS
        table.has("DataInicio") -> Sheet.ENTRIES
        table.has("Data") && table.has("Valor") -> Sheet.LEGACY_ENTRIES
        else -> null
    }

    /** Ponto único: reconhece o backup completo e cai na importação de aba da planilha. */
    fun import(
        text: String,
        now: String,
        backup: IBackupStore,
        entries: IEntryStore,
        reserves: IReserveStore,
        tasks: ITaskStore,
        people: IPersonStore,
    ): String {
        val table = Csv.parse(text)
        require(table.header.isNotEmpty()) { BackupErrors.EMPTY_FILE }

        if (table.has("Tabela", "Dados")) {
            val known = backup.tables.toSet()
            val records = table.rows.mapNotNull { row ->
                val get = table.reader(row)
                val key = get(arrayOf("Tabela"))
                val json = get(arrayOf("Dados"))
                if (key in known && json.isNotBlank()) BackupRecord(key, json) else null
            }
            val imported = backup.restore(records)
            val skipped = table.rows.size - imported
            val tables = records.map { it.table }.distinct().size
            return "Backup restaurado: $imported registro(s) em $tables módulo(s)" + (if (skipped > 0) ", $skipped ignorado(s)." else ".")
        }

        val sheet = requireNotNull(detect(table)) { BackupErrors.UNKNOWN_SHEET }
        var imported = 0
        var skipped = 0
        val knownReserves by lazy { reserves.reserves().map { it.id }.toSet() }

        for (row in table.rows) {
            val get = table.reader(row)
            fun f(vararg names: String) = get(names)
            val ok = when (sheet) {
                Sheet.ENTRIES, Sheet.LEGACY_ENTRIES -> {
                    val legacy = sheet == Sheet.LEGACY_ENTRIES
                    val start = Csv.parseFlexibleDate(if (legacy) f("Data") else f("DataInicio"))
                    val description = f("Descricao")
                    val value = Money.parse(f("Valor"))
                    if (start == null || description.isEmpty() || !(value > 0)) false else {
                        val recurring = !legacy && Csv.toBoolean(f("Recorrente"))
                        val weekly = recurring && f("FrequenciaRecorrencia") == RecurrenceFrequency.WEEKLY.label
                        entries.upsert(
                            Entry(
                                id = f("ID").ifEmpty { UUID.randomUUID().toString() },
                                type = if (f("Tipo") == EntryType.INCOME.label) EntryType.INCOME else EntryType.EXPENSE,
                                description = description,
                                category = f("Categoria").ifEmpty { "Sem categoria" },
                                value = value,
                                startDate = start,
                                recurring = recurring,
                                endDate = if (recurring) Csv.parseFlexibleDate(f("DataFim")) else null,
                                notes = f("Observacao"),
                                recurrenceFrequency = if (weekly) RecurrenceFrequency.WEEKLY else RecurrenceFrequency.MONTHLY,
                                weekdays = if (weekly) weekdays(f("DiasSemana")) else emptySet(),
                                createdAt = Csv.parseFlexibleDate(f("CriadoEm"))?.toString() ?: now,
                                updatedAt = now,
                            ),
                        )
                        true
                    }
                }
                Sheet.RESERVES -> {
                    val name = f("Nome")
                    if (name.isEmpty()) false else {
                        reserves.upsertReserve(
                            Reserve(
                                id = f("ID").ifEmpty { UUID.randomUUID().toString() },
                                name = name,
                                category = f("Categoria").ifEmpty { "Outros" },
                                goal = Money.parse(f("Meta")).takeIf { it > 0 } ?: 0.0,
                                monthlyContribution = Money.parse(f("AporteMensal")).takeIf { it > 0 } ?: 0.0,
                                createdAt = Csv.parseFlexibleDate(f("CriadoEm"))?.toString() ?: now,
                                updatedAt = now,
                            ),
                        )
                        true
                    }
                }
                Sheet.MOVEMENTS -> {
                    // Sem a reserva a linha viraria saldo órfão: importe as Reservas primeiro.
                    val reserveId = f("ReservaID")
                    val date = Csv.parseFlexibleDate(f("Data"))
                    val value = Money.parse(f("Valor"))
                    if (reserveId !in knownReserves || date == null || !(value > 0)) false else {
                        reserves.upsertMovement(
                            Movement(
                                id = f("ID").ifEmpty { UUID.randomUUID().toString() },
                                reserveId = reserveId,
                                date = date,
                                type = if (f("Tipo") == MovementType.WITHDRAW.label) MovementType.WITHDRAW else MovementType.DEPOSIT,
                                value = value,
                                notes = f("Observacao"),
                                createdAt = Csv.parseFlexibleDate(f("CriadoEm"))?.toString() ?: now,
                            ),
                        )
                        true
                    }
                }
                Sheet.TASKS -> {
                    val title = f("Titulo", "Título")
                    if (title.isEmpty()) false else {
                        val category = f("Categoria").takeIf { it == "Pessoal" || it == "Casa" } ?: TaskPolicy.PERSONAL
                        val status = TaskStatus.fromLabel(f("Status")) ?: TaskStatus.TODO
                        val completed = Csv.parseFlexibleDate(f("ConcluidoEm", "Concluído em"))?.toString()
                        tasks.upsert(
                            Task(
                                id = f("ID").ifEmpty { UUID.randomUUID().toString() },
                                title = title,
                                description = f("Descricao", "Descrição"),
                                status = status,
                                priority = TaskPriority.fromLabel(f("Prioridade")) ?: TaskPriority.MEDIUM,
                                dueDate = Csv.parseFlexibleDate(f("Prazo")),
                                category = category,
                                // Mesma regra do servidor: tarefa pessoal é sempre sua.
                                assignee = if (category == TaskPolicy.PERSONAL) TaskPolicy.SELF else f("Responsavel", "Responsável"),
                                recurrence = Recurrence.fromLabel(f("Repeticao", "Repetição")) ?: Recurrence.NONE,
                                createdAt = Csv.parseFlexibleDate(f("CriadoEm", "Criado em"))?.toString() ?: now,
                                completedAt = if (status == TaskStatus.DONE) completed ?: now else null,
                            ),
                        )
                        true
                    }
                }
                Sheet.PEOPLE -> {
                    val name = f("Nome")
                    if (name.isEmpty()) false else {
                        people.upsert(
                            Person(
                                id = f("ID").ifEmpty { UUID.randomUUID().toString() },
                                name = name,
                                color = f("Cor").ifEmpty { "#52796f" },
                                active = f("Ativo").let { it.isEmpty() || it != "Não" },
                                createdAt = Csv.parseFlexibleDate(f("CriadoEm", "Criado em"))?.toString() ?: now,
                            ),
                        )
                        true
                    }
                }
            }
            if (ok) imported++ else skipped++
        }

        return "${sheet.label}: $imported importada(s)" + (if (skipped > 0) " · $skipped ignorada(s)." else ".")
    }

    private fun weekdays(raw: String): Set<DayOfWeek> = raw.split(',')
        .mapNotNull { it.trim().toIntOrNull() }
        .filter { it in 0..6 }
        .map { if (it == 0) DayOfWeek.SUNDAY else DayOfWeek.of(it) }
        .toSet()
}
