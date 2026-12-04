package com.myhub.feature.agenda.view

import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ConfirmDialog
import com.myhub.core.designsystem.component.EmptyState
import com.myhub.core.designsystem.component.Fab
import com.myhub.core.designsystem.component.HeaderButton
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.MessageHost
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SectionTitle
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.feature.agenda.component.AgendaSheet
import com.myhub.feature.agenda.component.EventRow
import com.myhub.feature.agenda.component.MonthCalendar
import com.myhub.feature.agenda.state.AgendaActions
import com.myhub.feature.agenda.state.AgendaUiState
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import java.time.LocalDate

@Composable
fun AgendaScreen(state: AgendaUiState, actions: AgendaActions, modifier: Modifier = Modifier) {
    val selectedEvents = state.byDate[state.selectedDate].orEmpty()
    Screen(modifier) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 110.dp)) {
            item {
                HeroHeader(
                    title = "Agenda",
                    kicker = "Organize seu tempo",
                    onMenu = actions.onMenu,
                    actions = { HeaderButton(GlyphKind.BELL, "Lembretes", actions.onOpenReminders) },
                )
            }
            item {
                Column(Modifier.padding(horizontal = 18.dp).padding(top = 16.dp)) {
                    MonthCalendar(state.month, state.selectedDate, state.byDate.mapValues { it.value.size }, actions.onSelectDate, actions.onChangeMonth)
                    SectionTitle(
                        if (state.selectedDate == LocalDate.now()) "Hoje · ${HubFormat.longDate(state.selectedDate)}" else HubFormat.dayHeader(state.selectedDate),
                        action = "Adicionar",
                        onAction = actions.onNewEvent,
                    )
                }
            }
            if (state.loaded && selectedEvents.isEmpty()) {
                item { EmptyState("Dia livre", "Nenhum compromisso para esta data.", glyph = GlyphKind.CALENDAR) }
            }
            items(selectedEvents, key = { "${it.event.id}-${it.date}" }) { occurrence ->
                EventRow(occurrence, { actions.onOpenEvent(occurrence.event) }, Modifier.padding(horizontal = 18.dp))
            }
        }
        Fab("Novo compromisso", actions.onNewEvent)
        MessageHost(state.message, actions.onMessageShown)
    }

    state.draft?.let { AgendaSheet(it, state.saving, actions.onDraftChange, actions.onSaveDraft, actions.onDismissDraft, actions.onAskDelete) }
    if (state.pendingDelete) {
        ConfirmDialog("Excluir compromisso?", "Ocorrências futuras também somem da agenda.", "Excluir", actions.onConfirmDelete, actions.onDismissDelete)
    }
}
