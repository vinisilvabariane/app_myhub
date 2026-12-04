package com.myhub.feature.tasks.view

import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ChoiceChips
import com.myhub.core.designsystem.component.ConfirmDialog
import com.myhub.core.designsystem.component.EmptyState
import com.myhub.core.designsystem.component.GradientCard
import com.myhub.core.designsystem.component.HeaderButton
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.MessageHost
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SearchField
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.model.task.TaskStatus
import com.myhub.feature.tasks.component.HistoryRow
import com.myhub.feature.tasks.component.KanbanLane
import com.myhub.feature.tasks.component.TaskSheet
import com.myhub.feature.tasks.state.TasksActions
import com.myhub.feature.tasks.state.TasksUiState
import com.myhub.feature.tasks.state.TasksView
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import java.time.LocalDate

@Composable
fun TasksScreen(state: TasksUiState, actions: TasksActions, modifier: Modifier = Modifier) {
    val overview = state.overview
    val summary = overview?.summary
    Screen(modifier) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 40.dp)) {
            item {
                HeroHeader(
                    title = "Tarefas",
                    kicker = HubFormat.dayHeader(LocalDate.now()),
                    onMenu = actions.onMenu,
                    actions = { HeaderButton(GlyphKind.PLUS, "Nova tarefa", actions.onNewTask) },
                )
            }
            item {
                Column(Modifier.padding(horizontal = 18.dp).padding(top = 16.dp)) {
                    GradientCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("EM MOVIMENTO", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.85f))
                                val active = summary?.inProgress ?: 0
                                Text(
                                    if (active == 0) "Pronto para começar" else "$active ${if (active == 1) "tarefa ativa" else "tarefas ativas"}",
                                    style = MaterialTheme.typography.headlineSmall,
                                    color = Color.White,
                                )
                            }
                            MiniStat(summary?.open ?: 0, "abertas", false)
                            MiniStat(summary?.overdue ?: 0, "atrasadas", (summary?.overdue ?: 0) > 0)
                        }
                    }
                    ChoiceChips(
                        TasksView.entries,
                        state.view,
                        { if (it == TasksView.BOARD) "Quadro" else "Histórico" },
                        actions.onViewChange,
                        Modifier.padding(top = 14.dp),
                    )
                    SearchField(state.search, actions.onSearchChange, if (state.view == TasksView.BOARD) "Buscar no quadro" else "Buscar no histórico", Modifier.padding(bottom = 14.dp))
                }
            }
            if (overview != null) {
                if (state.view == TasksView.BOARD) {
                    item {
                        Text("FLUXO DE TRABALHO · deslize →", style = MaterialTheme.typography.labelSmall, color = HubColors.Muted, modifier = Modifier.padding(horizontal = 18.dp, vertical = 4.dp))
                        LazyRow(contentPadding = PaddingValues(horizontal = 18.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            items(overview.columns, key = { it.status }) { column ->
                                KanbanLane(column, actions.onEditTask, actions.onMoveTask, Modifier.width(292.dp))
                            }
                        }
                    }
                } else {
                    if (overview.history.isEmpty()) {
                        item {
                            EmptyState(
                                "Nenhuma tarefa concluída",
                                if (state.search.isNotBlank()) "Nenhuma tarefa corresponde à sua busca." else "Os cartões concluídos aparecem aqui com data e horário.",
                                glyph = GlyphKind.CLOCK,
                            )
                        }
                    }
                    overview.history.forEach { section ->
                        item(key = section.key) {
                            Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 10.dp)) {
                                Text(section.title, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink, modifier = Modifier.weight(1f))
                                Text("${section.tasks.size}", style = MaterialTheme.typography.labelLarge, color = HubColors.Muted)
                            }
                        }
                        items(section.tasks, key = { "${section.key}-${it.id}" }) { task ->
                            HistoryRow(task, { actions.onEditTask(task) }, { actions.onMoveTask(task, TaskStatus.TODO) }, Modifier.padding(horizontal = 18.dp))
                        }
                    }
                }
            }
        }
        MessageHost(state.message, actions.onMessageShown)
    }

    state.draft?.let { TaskSheet(it, state.saving, actions.onDraftChange, actions.onSaveDraft, actions.onDismissDraft, actions.onAskDelete) }
    state.pendingDelete?.let {
        ConfirmDialog("Excluir tarefa?", "“${it.title}” também sairá do histórico.", "Excluir", actions.onConfirmDelete, actions.onDismissDelete)
    }
}

@Composable
private fun MiniStat(value: Int, label: String, alert: Boolean) {
    Column(Modifier.padding(start = 14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text("$value", style = MaterialTheme.typography.headlineSmall, color = if (alert) Color(0xFFFFD1D3) else Color.White)
        Text(label, style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.8f))
    }
}
