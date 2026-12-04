package com.myhub.feature.settings.view

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ButtonKind
import com.myhub.core.designsystem.component.GlyphTile
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.MessageHost
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SectionTitle
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import com.myhub.feature.settings.state.SettingsActions
import com.myhub.feature.settings.state.SettingsUiState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp

@Composable
fun SettingsScreen(state: SettingsUiState, actions: SettingsActions, modifier: Modifier = Modifier) {
    Screen(modifier) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).navigationBarsPadding().padding(bottom = 30.dp)) {
            HeroHeader(title = "Dados e backup", kicker = "Seu aparelho", onMenu = actions.onMenu)
            Column(Modifier.padding(horizontal = 18.dp).padding(top = 16.dp)) {
                SurfaceCard {
                    Lead(GlyphKind.PHONE, "Armazenamento local", "Sem conta e sem servidor. Seus dados vivem num banco SQLite apenas neste aparelho.")
                }

                SectionTitle("Backup completo")
                SurfaceCard {
                    Lead(GlyphKind.DOWNLOAD, "Exportar tudo em um arquivo", "Gera um único CSV com finanças, reservas, agenda, tarefas e notas — tudo o que está no app.")
                    PillButton(if (state.exporting) "Gerando…" else "Exportar backup completo", actions.onExport, Modifier.fillMaxWidth().padding(top = 14.dp), enabled = !state.exporting, glyph = GlyphKind.DOWNLOAD)
                }

                SectionTitle("Restaurar ou importar")
                SurfaceCard {
                    Lead(GlyphKind.UPLOAD, "Escolher um arquivo CSV", "Reconhece o backup completo (deste app ou do app antigo) e as abas das planilhas: lançamentos, reservas, movimentações, tarefas.")
                    Row(Modifier.padding(top = 12.dp).clip(HubShapes.Medium).background(HubColors.BlueSoft).padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Glyph(GlyphKind.INFO, tint = HubColors.Blue, size = 18.dp)
                        Spacer(Modifier.width(8.dp))
                        Text("Restaurar faz merge pelo ID: reimportar o mesmo arquivo não duplica nada. Importe Reservas antes de Movimentações.", style = MaterialTheme.typography.bodySmall, color = HubColors.Ink)
                    }
                    PillButton(if (state.importing) "Importando…" else "Escolher arquivo CSV", actions.onImport, Modifier.fillMaxWidth().padding(top = 14.dp), kind = ButtonKind.SECONDARY, enabled = !state.importing, glyph = GlyphKind.UPLOAD)
                }

                Row(Modifier.padding(top = 20.dp).fillMaxWidth().clip(HubShapes.Medium).background(HubColors.CoralSoft).padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Glyph(GlyphKind.ALERT, tint = HubColors.Coral, size = 20.dp)
                    Spacer(Modifier.width(10.dp))
                    Text("Desinstalar o app apaga o banco local. Exporte um backup antes de trocar de aparelho.", style = MaterialTheme.typography.bodySmall, color = HubColors.Ink)
                }

                PillButton("Rever o guia do app", actions.onShowGuide, Modifier.fillMaxWidth().padding(top = 16.dp), kind = ButtonKind.QUIET, glyph = GlyphKind.INFO)
            }
        }
        MessageHost(state.message, actions.onMessageShown)
    }
}

@Composable
private fun Lead(glyph: GlyphKind, title: String, text: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        GlyphTile(glyph, HubColors.Brand, HubColors.Sand)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink)
            Text(text, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
        }
    }
}
