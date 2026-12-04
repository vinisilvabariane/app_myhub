package com.myhub.feature.agenda.view

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.EmptyState
import com.myhub.core.designsystem.component.GlyphTile
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.MessageHost
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SectionTitle
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.domain.usecase.SyncRemindersUseCase
import com.myhub.core.model.task.Recurrence
import com.myhub.feature.agenda.state.AgendaUiState
import com.myhub.feature.agenda.state.RemindersActions
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

/** Porte da tela de notificações: ativa os lembretes e lista os próximos 30 dias. */
@Composable
fun RemindersScreen(state: AgendaUiState, actions: RemindersActions, modifier: Modifier = Modifier) {
    val days = SyncRemindersUseCase.WINDOW_DAYS
    Screen(modifier) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 40.dp)) {
            item { HeroHeader(title = "Lembretes", kicker = "Notificações", onMenu = actions.onMenu, onBack = actions.onBack) }
            item {
                Column(Modifier.padding(horizontal = 18.dp).padding(top = 16.dp)) {
                    SurfaceCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            GlyphTile(GlyphKind.BELL, HubColors.Brand, HubColors.BrandSoft)
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text("Lembretes de compromissos", style = MaterialTheme.typography.titleMedium, color = HubColors.Ink)
                                Text(
                                    if (state.remindersEnabled) {
                                        "Ativados. Você é avisado na hora de cada compromisso (os sem horário avisam às 9h)."
                                    } else {
                                        "Receba um aviso no aparelho na hora de cada compromisso da agenda."
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = HubColors.Muted,
                                )
                            }
                        }
                        if (state.remindersEnabled) {
                            Row(Modifier.padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                                Glyph(GlyphKind.CHECK, tint = HubColors.Green, size = 18.dp)
                                Spacer(Modifier.width(8.dp))
                                Text("Sincronizado com os próximos $days dias", style = MaterialTheme.typography.labelMedium, color = HubColors.Green)
                            }
                        } else {
                            PillButton("Ativar lembretes", actions.onEnable, Modifier.fillMaxWidth().padding(top = 14.dp), glyph = GlyphKind.BELL)
                        }
                    }
                    SectionTitle("Próximos $days dias")
                }
            }
            if (state.loaded && state.upcoming.isEmpty()) {
                item { EmptyState("Nada à vista", "Seus próximos compromissos aparecem aqui para virar lembrete.", glyph = GlyphKind.CALENDAR) }
            }
            items(state.upcoming, key = { it.first.toString() }) { (date, occurrences) ->
                Column(Modifier.padding(horizontal = 18.dp).padding(bottom = 12.dp)) {
                    Text(HubFormat.dayHeader(date), style = MaterialTheme.typography.titleSmall, color = HubColors.Brand, modifier = Modifier.padding(bottom = 6.dp))
                    SurfaceCard(padding = 14) {
                        occurrences.forEach { occurrence ->
                            Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text(HubFormat.time(occurrence.event.time), style = MaterialTheme.typography.labelLarge, color = HubColors.Brand, modifier = Modifier.width(64.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(occurrence.event.title, style = MaterialTheme.typography.titleSmall, color = HubColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(
                                        occurrence.event.category.label + if (occurrence.event.recurrence != Recurrence.NONE) " · ${occurrence.event.recurrence.label.lowercase()}" else "",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = HubColors.Muted,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
        MessageHost(state.message, actions.onMessageShown)
    }
}
