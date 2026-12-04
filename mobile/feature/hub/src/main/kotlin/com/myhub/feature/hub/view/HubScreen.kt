package com.myhub.feature.hub.view

import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.GlyphTile
import com.myhub.core.designsystem.component.HeaderButton
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.MessageHost
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SectionTitle
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.feature.hub.component.EventsPanel
import com.myhub.feature.hub.component.MoneyItem
import com.myhub.feature.hub.component.QuickAction
import com.myhub.feature.hub.component.TaskPanel
import com.myhub.feature.hub.state.HubActions
import com.myhub.feature.hub.state.HubUiState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import java.time.LocalDate

@Composable
fun HubScreen(state: HubUiState, actions: HubActions, modifier: Modifier = Modifier) {
    val balance = state.finance?.balance ?: 0.0
    Screen(modifier) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).navigationBarsPadding().padding(bottom = 30.dp)) {
            HeroHeader(
                title = "Visão geral",
                kicker = HubFormat.dayHeader(LocalDate.now()),
                onMenu = actions.onMenu,
                actions = { HeaderButton(GlyphKind.BELL, "Lembretes", actions.onOpenReminders) },
            ) {
                Text("Saldo livre · ${HubFormat.month(state.month)}", style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.85f), modifier = Modifier.padding(top = 18.dp))
                Text(HubFormat.money(balance), style = MaterialTheme.typography.displayLarge, color = Color.White, maxLines = 1, modifier = Modifier.padding(top = 4.dp))
                Text(
                    if (balance >= 0) "Disponível depois dos aportes planejados." else "Suas saídas passaram das entradas.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Color.White.copy(alpha = 0.8f),
                )
            }
            Column(Modifier.padding(horizontal = 18.dp).padding(top = 18.dp)) {
                Row(Modifier.padding(bottom = 18.dp)) {
                    QuickAction(GlyphKind.PLUS, "Lançar", actions.onNewEntry, Modifier.weight(1f), primary = true)
                    QuickAction(GlyphKind.SHIELD, "Reservas", actions.onOpenReserves, Modifier.weight(1f))
                    QuickAction(GlyphKind.CALENDAR, "Agenda", actions.onOpenAgenda, Modifier.weight(1f))
                    QuickAction(GlyphKind.NOTE, "Notas", actions.onOpenNotes, Modifier.weight(1f))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    MoneyItem("Entradas", state.finance?.income ?: 0.0, HubColors.Green, Modifier.weight(1f))
                    MoneyItem("Saídas", state.finance?.expense ?: 0.0, HubColors.Coral, Modifier.weight(1f))
                    MoneyItem("Guardado", state.finance?.saved ?: 0.0, HubColors.Blue, Modifier.weight(1f))
                }
                SectionTitle("Tarefas em foco", action = "ver tarefas", onAction = actions.onOpenTasks)
                TaskPanel(state.tasks, state.focusTasks, actions.onOpenTasks)
                SectionTitle("Próximos compromissos", action = "ver agenda", onAction = actions.onOpenAgenda)
                EventsPanel(state.nextEvents, actions.onOpenAgenda)
                SurfaceCard(Modifier.padding(top = 20.dp), onClick = actions.onOpenSettings) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        GlyphTile(GlyphKind.PHONE, HubColors.Brand, HubColors.Sand)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Seus dados ficam neste aparelho", style = MaterialTheme.typography.titleSmall, color = HubColors.Ink)
                            Text("Exporte um backup em Ajustes antes de trocar de celular.", style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
                        }
                    }
                }
            }
        }
        MessageHost(state.message, actions.onMessageShown)
    }
}
