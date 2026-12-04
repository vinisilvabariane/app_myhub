package com.myhub.di

import android.content.Context
import com.myhub.core.data.contract.IAgendaStore
import com.myhub.core.data.contract.IBackupStore
import com.myhub.core.data.contract.IDataChanges
import com.myhub.core.data.contract.IEntryStore
import com.myhub.core.data.contract.INoteStore
import com.myhub.core.data.contract.IPersonStore
import com.myhub.core.data.contract.IReserveStore
import com.myhub.core.data.contract.ITaskStore
import com.myhub.core.data.db.MyHubDatabase
import com.myhub.core.data.store.DataChanges
import com.myhub.core.data.store.SqliteAgendaStore
import com.myhub.core.data.store.SqliteBackupStore
import com.myhub.core.data.store.SqliteEntryStore
import com.myhub.core.data.store.SqliteNoteStore
import com.myhub.core.data.store.SqlitePersonStore
import com.myhub.core.data.store.SqliteReserveStore
import com.myhub.core.data.store.SqliteTaskStore
import com.myhub.core.domain.contract.IDeleteAgendaEventUseCase
import com.myhub.core.domain.contract.IDeleteEntryUseCase
import com.myhub.core.domain.contract.IDeleteMovementUseCase
import com.myhub.core.domain.contract.IDeleteNoteUseCase
import com.myhub.core.domain.contract.IDeleteReserveUseCase
import com.myhub.core.domain.contract.IDeleteTaskUseCase
import com.myhub.core.domain.contract.IExportBackupUseCase
import com.myhub.core.domain.contract.IGetFinanceViewUseCase
import com.myhub.core.domain.contract.IGetTasksOverviewUseCase
import com.myhub.core.domain.contract.IImportCsvUseCase
import com.myhub.core.domain.contract.IListAgendaEventsUseCase
import com.myhub.core.domain.contract.IListNotesUseCase
import com.myhub.core.domain.contract.IObserveChangesUseCase
import com.myhub.core.domain.contract.IReminderScheduler
import com.myhub.core.domain.contract.ISaveAgendaEventUseCase
import com.myhub.core.domain.contract.ISaveEntryUseCase
import com.myhub.core.domain.contract.ISaveMovementUseCase
import com.myhub.core.domain.contract.ISaveNoteUseCase
import com.myhub.core.domain.contract.ISaveReserveUseCase
import com.myhub.core.domain.contract.ISaveTaskUseCase
import com.myhub.core.domain.contract.ISetTaskStatusUseCase
import com.myhub.core.domain.contract.ISyncRemindersUseCase
import com.myhub.core.domain.contract.IToggleNoteItemUseCase
import com.myhub.core.domain.usecase.DeleteAgendaEventUseCase
import com.myhub.core.domain.usecase.DeleteEntryUseCase
import com.myhub.core.domain.usecase.DeleteMovementUseCase
import com.myhub.core.domain.usecase.DeleteNoteUseCase
import com.myhub.core.domain.usecase.DeleteReserveUseCase
import com.myhub.core.domain.usecase.DeleteTaskUseCase
import com.myhub.core.domain.usecase.ExportBackupUseCase
import com.myhub.core.domain.usecase.GetFinanceViewUseCase
import com.myhub.core.domain.usecase.GetTasksOverviewUseCase
import com.myhub.core.domain.usecase.ImportCsvUseCase
import com.myhub.core.domain.usecase.ListAgendaEventsUseCase
import com.myhub.core.domain.usecase.ListNotesUseCase
import com.myhub.core.domain.usecase.ObserveChangesUseCase
import com.myhub.core.domain.usecase.SaveAgendaEventUseCase
import com.myhub.core.domain.usecase.SaveEntryUseCase
import com.myhub.core.domain.usecase.SaveMovementUseCase
import com.myhub.core.domain.usecase.SaveNoteUseCase
import com.myhub.core.domain.usecase.SaveReserveUseCase
import com.myhub.core.domain.usecase.SaveTaskUseCase
import com.myhub.core.domain.usecase.SetTaskStatusUseCase
import com.myhub.core.domain.usecase.SyncRemindersUseCase
import com.myhub.core.domain.usecase.ToggleNoteItemUseCase
import com.myhub.reminder.AlarmReminderScheduler
import java.time.Clock

/** Composição manual, como no template: banco SQLite → stores → casos de uso. */
class AppContainer(context: Context) {
    private val clock: Clock = Clock.systemDefaultZone()
    private val database = MyHubDatabase(context)
    private val changes: IDataChanges = DataChanges()

    private val entries: IEntryStore = SqliteEntryStore(database, changes)
    private val reserves: IReserveStore = SqliteReserveStore(database, changes)
    private val tasks: ITaskStore = SqliteTaskStore(database, changes)
    private val agenda: IAgendaStore = SqliteAgendaStore(database, changes)
    private val notes: INoteStore = SqliteNoteStore(database, changes)
    private val people: IPersonStore = SqlitePersonStore(database, changes)
    private val backup: IBackupStore = SqliteBackupStore(database, changes)
    private val reminders: IReminderScheduler = AlarmReminderScheduler(context)

    val observeChanges: IObserveChangesUseCase = ObserveChangesUseCase(changes)

    val getFinanceView: IGetFinanceViewUseCase = GetFinanceViewUseCase(entries, reserves)
    val saveEntry: ISaveEntryUseCase = SaveEntryUseCase(entries, clock)
    val deleteEntry: IDeleteEntryUseCase = DeleteEntryUseCase(entries)
    val saveReserve: ISaveReserveUseCase = SaveReserveUseCase(reserves, clock)
    val deleteReserve: IDeleteReserveUseCase = DeleteReserveUseCase(reserves)
    val saveMovement: ISaveMovementUseCase = SaveMovementUseCase(reserves, clock)
    val deleteMovement: IDeleteMovementUseCase = DeleteMovementUseCase(reserves)

    val getTasksOverview: IGetTasksOverviewUseCase = GetTasksOverviewUseCase(tasks, clock)
    val saveTask: ISaveTaskUseCase = SaveTaskUseCase(tasks, clock)
    val setTaskStatus: ISetTaskStatusUseCase = SetTaskStatusUseCase(tasks, clock)
    val deleteTask: IDeleteTaskUseCase = DeleteTaskUseCase(tasks)

    val listAgendaEvents: IListAgendaEventsUseCase = ListAgendaEventsUseCase(agenda)
    val saveAgendaEvent: ISaveAgendaEventUseCase = SaveAgendaEventUseCase(agenda, clock)
    val deleteAgendaEvent: IDeleteAgendaEventUseCase = DeleteAgendaEventUseCase(agenda)
    val syncReminders: ISyncRemindersUseCase = SyncRemindersUseCase(agenda, reminders)

    val listNotes: IListNotesUseCase = ListNotesUseCase(notes)
    val saveNote: ISaveNoteUseCase = SaveNoteUseCase(notes, clock)
    val toggleNoteItem: IToggleNoteItemUseCase = ToggleNoteItemUseCase(notes, clock)
    val deleteNote: IDeleteNoteUseCase = DeleteNoteUseCase(notes)

    val exportBackup: IExportBackupUseCase = ExportBackupUseCase(backup)
    val importCsv: IImportCsvUseCase = ImportCsvUseCase(backup, entries, reserves, tasks, people, clock)
}
