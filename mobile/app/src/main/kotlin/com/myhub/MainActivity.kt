package com.myhub

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.myhub.core.designsystem.theme.HubTheme
import com.myhub.feature.agenda.viewmodel.AgendaViewModel
import com.myhub.feature.finance.viewmodel.FinanceViewModel
import com.myhub.feature.hub.viewmodel.HubViewModel
import com.myhub.feature.notes.viewmodel.NotesViewModel
import com.myhub.feature.reserves.viewmodel.ReservesViewModel
import com.myhub.feature.settings.viewmodel.SettingsViewModel
import com.myhub.feature.tasks.viewmodel.TasksViewModel
import com.myhub.navigation.HubNavigation
import com.myhub.navigation.HubViewModels

class MainActivity : ComponentActivity() {
    private val c by lazy { (application as MyHubApplication).container }

    private val hub: HubViewModel by viewModels {
        viewModelFactory { initializer { HubViewModel(c.getFinanceView, c.getTasksOverview, c.listAgendaEvents, c.observeChanges) } }
    }
    private val finance: FinanceViewModel by viewModels {
        viewModelFactory { initializer { FinanceViewModel(c.getFinanceView, c.saveEntry, c.deleteEntry, c.observeChanges) } }
    }
    private val reserves: ReservesViewModel by viewModels {
        viewModelFactory {
            initializer { ReservesViewModel(c.getFinanceView, c.saveReserve, c.deleteReserve, c.saveMovement, c.deleteMovement, c.observeChanges) }
        }
    }
    private val agenda: AgendaViewModel by viewModels {
        viewModelFactory {
            initializer { AgendaViewModel(c.listAgendaEvents, c.saveAgendaEvent, c.deleteAgendaEvent, c.syncReminders, c.observeChanges) }
        }
    }
    private val tasks: TasksViewModel by viewModels {
        viewModelFactory { initializer { TasksViewModel(c.getTasksOverview, c.saveTask, c.setTaskStatus, c.deleteTask, c.observeChanges) } }
    }
    private val notes: NotesViewModel by viewModels {
        viewModelFactory { initializer { NotesViewModel(c.listNotes, c.saveNote, c.toggleNoteItem, c.deleteNote, c.observeChanges) } }
    }
    private val settings: SettingsViewModel by viewModels {
        viewModelFactory { initializer { SettingsViewModel(c.exportBackup, c.importCsv) } }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Topo em gradiente violeta (ícones claros) e rodapé lavanda (ícones escuros).
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
        )
        val viewModels = HubViewModels(hub, finance, reserves, agenda, tasks, notes, settings)
        setContent {
            HubTheme { HubNavigation(viewModels) }
        }
    }
}
