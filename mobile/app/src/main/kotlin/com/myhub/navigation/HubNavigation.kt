package com.myhub.navigation

import android.Manifest
import android.content.Context
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.togetherWith
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.core.app.NotificationManagerCompat
import com.myhub.core.designsystem.motion.HubMotion
import com.myhub.core.model.finance.EntryType
import com.myhub.feature.agenda.state.AgendaActions
import com.myhub.feature.agenda.state.RemindersActions
import com.myhub.feature.agenda.view.AgendaScreen
import com.myhub.feature.agenda.view.RemindersScreen
import com.myhub.feature.agenda.viewmodel.AgendaViewModel
import com.myhub.feature.finance.state.AnalyticsActions
import com.myhub.feature.finance.state.FinanceActions
import com.myhub.feature.finance.view.AnalyticsScreen
import com.myhub.feature.finance.view.FinanceScreen
import com.myhub.feature.finance.viewmodel.FinanceViewModel
import com.myhub.feature.hub.state.HubActions
import com.myhub.feature.hub.view.HubScreen
import com.myhub.feature.hub.viewmodel.HubViewModel
import com.myhub.feature.notes.state.NotesActions
import com.myhub.feature.notes.view.NotesScreen
import com.myhub.feature.notes.viewmodel.NotesViewModel
import com.myhub.feature.reserves.state.ReservesActions
import com.myhub.feature.reserves.view.ReservesScreen
import com.myhub.feature.reserves.viewmodel.ReservesViewModel
import com.myhub.feature.settings.state.SettingsActions
import com.myhub.feature.settings.view.SettingsScreen
import com.myhub.feature.settings.viewmodel.SettingsViewModel
import com.myhub.feature.tasks.state.TasksActions
import com.myhub.feature.tasks.view.TasksScreen
import com.myhub.feature.tasks.viewmodel.TasksViewModel
import com.myhub.feature.welcome.view.WelcomeScreen
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class HubViewModels(
    val hub: HubViewModel,
    val finance: FinanceViewModel,
    val reserves: ReservesViewModel,
    val agenda: AgendaViewModel,
    val tasks: TasksViewModel,
    val notes: NotesViewModel,
    val settings: SettingsViewModel,
)

private const val GUIDE_PREFS = "guide"
private const val GUIDE_DONE = "completed"

/**
 * Casca do app: guia na primeira execução, depois drawer + uma pilha simples de telas.
 * Itens do menu voltam para o Início; telas internas (análises, lembretes) empilham.
 */
@Composable
fun HubNavigation(vm: HubViewModels) {
    val context = LocalContext.current
    val prefs = remember(context) { context.getSharedPreferences(GUIDE_PREFS, Context.MODE_PRIVATE) }
    var showGuide by rememberSaveable { mutableStateOf(!prefs.getBoolean(GUIDE_DONE, false)) }

    if (showGuide) {
        WelcomeScreen(onDone = {
            prefs.edit().putBoolean(GUIDE_DONE, true).apply()
            showGuide = false
        })
        return
    }
    Shell(vm, onShowGuide = { showGuide = true })
}

@Composable
private fun Shell(vm: HubViewModels, onShowGuide: () -> Unit) {
    var stackRaw by rememberSaveable { mutableStateOf(AppDestination.HOME.name) }
    val stack = stackRaw.split(',').map(AppDestination::valueOf)
    val current = stack.last()
    val drawer = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val animate = HubMotion.enabled()
    val context = LocalContext.current

    fun setStack(list: List<AppDestination>) { stackRaw = list.joinToString(",") { it.name } }
    val openMenu: () -> Unit = { scope.launch { drawer.open() } }
    val go: (AppDestination) -> Unit = { destination ->
        setStack(if (destination == AppDestination.HOME) listOf(AppDestination.HOME) else listOf(AppDestination.HOME, destination))
        scope.launch { drawer.close() }
    }
    val push: (AppDestination) -> Unit = { destination -> if (current != destination) setStack(stack + destination) }
    val back: () -> Unit = { if (stack.size > 1) setStack(stack.dropLast(1)) }

    // Arquivos: o Android escolhe onde salvar/abrir; o view model só vê o texto.
    val exportLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { uri ->
        if (uri != null) {
            vm.settings.export { csv ->
                withContext(Dispatchers.IO) {
                    context.contentResolver.openOutputStream(uri)?.use { it.write(csv.toByteArray(Charsets.UTF_8)) }
                        ?: error("Não foi possível gravar o arquivo.")
                }
            }
        }
    }
    val importLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            vm.settings.import {
                withContext(Dispatchers.IO) {
                    context.contentResolver.openInputStream(uri)?.use { it.readBytes().toString(Charsets.UTF_8) }
                        ?: error("Não foi possível ler o arquivo.")
                }
            }
        }
    }
    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        vm.agenda.onPermissionResult(granted)
    }
    val enableReminders: () -> Unit = {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            vm.agenda.onPermissionResult(NotificationManagerCompat.from(context).areNotificationsEnabled())
        }
    }

    val reservesState by vm.reserves.state.collectAsState()
    BackHandler(enabled = drawer.isOpen) { scope.launch { drawer.close() } }
    BackHandler(enabled = !drawer.isOpen && current == AppDestination.RESERVES && reservesState.selectedId != null) { vm.reserves.close() }
    BackHandler(enabled = !drawer.isOpen && stack.size > 1 && !(current == AppDestination.RESERVES && reservesState.selectedId != null)) { back() }

    val highlighted = when (current) {
        AppDestination.ANALYTICS -> AppDestination.FINANCE
        AppDestination.REMINDERS -> AppDestination.AGENDA
        else -> current
    }

    ModalNavigationDrawer(drawerState = drawer, drawerContent = { HubDrawer(highlighted, go) }) {
        AnimatedContent(
            targetState = current,
            transitionSpec = {
                if (animate) {
                    (fadeIn(tween(240, delayMillis = 50)) + scaleIn(tween(240, delayMillis = 50), initialScale = 0.98f)) togetherWith fadeOut(tween(110))
                } else {
                    fadeIn(tween(0)) togetherWith fadeOut(tween(0))
                }
            },
            label = "screen",
        ) { destination ->
            when (destination) {
                AppDestination.HOME -> {
                    val state by vm.hub.state.collectAsState()
                    HubScreen(
                        state,
                        HubActions(
                            onMenu = openMenu,
                            onNewEntry = {
                                vm.finance.newEntry(EntryType.EXPENSE)
                                go(AppDestination.FINANCE)
                            },
                            onOpenReserves = { go(AppDestination.RESERVES) },
                            onOpenAgenda = { go(AppDestination.AGENDA) },
                            onOpenNotes = { go(AppDestination.NOTES) },
                            onOpenTasks = { go(AppDestination.TASKS) },
                            onOpenReminders = { push(AppDestination.REMINDERS) },
                            onOpenSettings = { go(AppDestination.SETTINGS) },
                            onMessageShown = vm.hub::messageShown,
                        ),
                    )
                }
                AppDestination.FINANCE -> {
                    val state by vm.finance.state.collectAsState()
                    val f = vm.finance
                    FinanceScreen(
                        state,
                        FinanceActions(
                            onMenu = openMenu,
                            onSelectionChange = f::changeSelection,
                            onNewEntry = f::newEntry,
                            onEditEntry = f::editEntry,
                            onDraftChange = f::changeDraft,
                            onSaveDraft = f::saveDraft,
                            onDismissDraft = f::dismissDraft,
                            onAskDelete = f::askDelete,
                            onConfirmDelete = f::confirmDelete,
                            onDismissDelete = f::dismissDelete,
                            onMessageShown = f::messageShown,
                            onOpenReserves = { push(AppDestination.RESERVES) },
                            onOpenAnalytics = { push(AppDestination.ANALYTICS) },
                        ),
                    )
                }
                AppDestination.ANALYTICS -> {
                    val state by vm.finance.state.collectAsState()
                    AnalyticsScreen(state, AnalyticsActions(back, openMenu, vm.finance::changeSelection, vm.finance::changeHorizon))
                }
                AppDestination.RESERVES -> {
                    val r = vm.reserves
                    ReservesScreen(
                        reservesState,
                        ReservesActions(
                            onMenu = openMenu,
                            onBack = { if (reservesState.selectedId != null) r.close() else if (stack.size > 1) back() else go(AppDestination.HOME) },
                            onOpen = r::open,
                            onNewReserve = r::newReserve,
                            onEditReserve = r::editReserve,
                            onReserveDraftChange = r::changeReserveDraft,
                            onSaveReserve = r::saveReserveDraft,
                            onAskDeleteReserve = r::askDeleteReserve,
                            onNewMovement = r::newMovement,
                            onMovementDraftChange = r::changeMovementDraft,
                            onSaveMovement = r::saveMovementDraft,
                            onAskDeleteMovement = r::askDeleteMovement,
                            onConfirmDelete = r::confirmDelete,
                            onDismissDialogs = r::dismissDialogs,
                            onMessageShown = r::messageShown,
                        ),
                    )
                }
                AppDestination.AGENDA -> {
                    val state by vm.agenda.state.collectAsState()
                    val a = vm.agenda
                    AgendaScreen(
                        state,
                        AgendaActions(
                            onMenu = openMenu,
                            onChangeMonth = a::changeMonth,
                            onSelectDate = a::selectDate,
                            onNewEvent = a::newEvent,
                            onOpenEvent = a::openEvent,
                            onDraftChange = a::changeDraft,
                            onSaveDraft = a::saveDraft,
                            onDismissDraft = a::dismissDraft,
                            onAskDelete = a::askDelete,
                            onConfirmDelete = a::confirmDelete,
                            onDismissDelete = a::dismissDelete,
                            onOpenReminders = { push(AppDestination.REMINDERS) },
                            onMessageShown = a::messageShown,
                        ),
                    )
                }
                AppDestination.REMINDERS -> {
                    val state by vm.agenda.state.collectAsState()
                    RemindersScreen(state, RemindersActions(openMenu, back, enableReminders, vm.agenda::messageShown))
                }
                AppDestination.TASKS -> {
                    val state by vm.tasks.state.collectAsState()
                    val t = vm.tasks
                    TasksScreen(
                        state,
                        TasksActions(
                            onMenu = openMenu,
                            onViewChange = t::changeView,
                            onSearchChange = t::changeSearch,
                            onNewTask = t::newTask,
                            onEditTask = t::editTask,
                            onMoveTask = t::move,
                            onDraftChange = t::changeDraft,
                            onSaveDraft = t::saveDraft,
                            onDismissDraft = t::dismissDraft,
                            onAskDelete = t::askDelete,
                            onConfirmDelete = t::confirmDelete,
                            onDismissDelete = t::dismissDelete,
                            onMessageShown = t::messageShown,
                        ),
                    )
                }
                AppDestination.NOTES -> {
                    val state by vm.notes.state.collectAsState()
                    val n = vm.notes
                    NotesScreen(
                        state,
                        NotesActions(
                            onMenu = openMenu,
                            onNewNote = n::newNote,
                            onOpenNote = n::openNote,
                            onToggleItem = n::toggle,
                            onDraftChange = n::changeDraft,
                            onSaveDraft = n::saveDraft,
                            onDismissDraft = n::dismissDraft,
                            onAskDelete = n::askDelete,
                            onConfirmDelete = n::confirmDelete,
                            onDismissDelete = n::dismissDelete,
                            onMessageShown = n::messageShown,
                        ),
                    )
                }
                AppDestination.SETTINGS -> {
                    val state by vm.settings.state.collectAsState()
                    SettingsScreen(
                        state,
                        SettingsActions(
                            onMenu = openMenu,
                            onExport = { exportLauncher.launch(vm.settings.backupFileName) },
                            onImport = { importLauncher.launch(arrayOf("text/*", "text/csv", "text/comma-separated-values", "application/vnd.ms-excel", "application/octet-stream")) },
                            onShowGuide = onShowGuide,
                            onMessageShown = vm.settings::messageShown,
                        ),
                    )
                }
            }
        }
    }
}
