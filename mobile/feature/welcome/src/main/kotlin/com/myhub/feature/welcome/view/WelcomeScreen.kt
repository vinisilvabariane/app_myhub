package com.myhub.feature.welcome.view

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ButtonKind
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

private data class Page(val glyph: GlyphKind, val title: String, val text: String)

private val PAGES = listOf(
    Page(GlyphKind.WALLET, "Suas finanças, num lugar só", "Registre ganhos e despesas, inclusive recorrentes. O saldo livre já desconta os aportes das suas reservas."),
    Page(GlyphKind.SHIELD, "Reservas com meta", "Cada reserva tem histórico de entradas e saídas. A projeção mostra até onde você chega em 5 anos."),
    Page(GlyphKind.CALENDAR, "Agenda, tarefas e notas", "Compromissos com lembrete, um quadro de tarefas e listas marcáveis para o dia a dia."),
    Page(GlyphKind.PHONE, "Tudo fica no aparelho", "Sem conta e sem internet: um banco SQLite local. Exporte um backup em Ajustes antes de trocar de celular."),
)

/** Guia de primeira execução (porte do `AppGuide`). */
@Composable
fun WelcomeScreen(onDone: () -> Unit, modifier: Modifier = Modifier) {
    var index by rememberSaveable { mutableIntStateOf(0) }
    val last = index == PAGES.lastIndex
    Box(modifier.fillMaxSize().background(HubColors.HeroGradient).safeDrawingPadding().padding(24.dp)) {
        Text("My Hub", style = MaterialTheme.typography.titleLarge, color = Color.White, modifier = Modifier.align(Alignment.TopStart))
        AnimatedContent(PAGES[index], transitionSpec = { fadeIn() togetherWith fadeOut() }, label = "guide", modifier = Modifier.align(Alignment.Center)) { page ->
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.fillMaxWidth()) {
                Box(Modifier.size(96.dp).clip(HubShapes.ExtraLarge).background(Color.White.copy(alpha = 0.16f)), contentAlignment = Alignment.Center) {
                    Glyph(page.glyph, tint = Color.White, size = 48.dp)
                }
                Text(page.title, style = MaterialTheme.typography.headlineMedium, color = Color.White, textAlign = TextAlign.Center)
                Text(page.text, style = MaterialTheme.typography.bodyLarge, color = Color.White.copy(alpha = 0.85f), textAlign = TextAlign.Center)
            }
        }
        Column(Modifier.align(Alignment.BottomCenter).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                PAGES.indices.forEach { i ->
                    Box(Modifier.height(8.dp).width(if (i == index) 22.dp else 8.dp).clip(CircleShape).background(Color.White.copy(alpha = if (i == index) 1f else 0.4f)))
                }
            }
            Spacer(Modifier.height(20.dp))
            PillButton(if (last) "Começar" else "Próximo", { if (last) onDone() else index++ }, Modifier.fillMaxWidth(), kind = ButtonKind.SECONDARY)
            if (!last) PillButton("Pular", onDone, Modifier.fillMaxWidth().padding(top = 6.dp), kind = ButtonKind.QUIET)
        }
    }
}
