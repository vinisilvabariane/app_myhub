package com.myhub.core.designsystem.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.motion.HubMotion
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

private val CardShadow = Color(0xFF6C4CE0)

/** Cartão branco elevado — a superfície padrão do app. */
@Composable
fun SurfaceCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    padding: Int = 16,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(
        modifier
            .fillMaxWidth()
            .shadow(6.dp, HubShapes.Large, ambientColor = CardShadow.copy(alpha = 0.08f), spotColor = CardShadow.copy(alpha = 0.14f))
            .clip(HubShapes.Large)
            .background(HubColors.Card)
            .then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier)
            .padding(padding.dp),
        content = content,
    )
}

/** Cartão em gradiente violeta para o número principal da tela. */
@Composable
fun GradientCard(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    Column(
        modifier
            .fillMaxWidth()
            .shadow(10.dp, HubShapes.ExtraLarge, spotColor = CardShadow.copy(alpha = 0.35f))
            .clip(HubShapes.ExtraLarge)
            .background(HubColors.BrandGradient)
            .padding(20.dp),
        content = content,
    )
}

@Composable
fun Metric(label: String, value: String, modifier: Modifier = Modifier, color: Color = HubColors.Ink, hint: String? = null) {
    SurfaceCard(modifier, padding = 14) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = HubColors.Muted)
        Text(value, style = MaterialTheme.typography.titleMedium, color = color, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 4.dp))
        if (hint != null) Text(hint, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
    }
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier, action: String? = null, onAction: (() -> Unit)? = null) {
    Row(modifier.fillMaxWidth().padding(top = 18.dp, bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(text, style = MaterialTheme.typography.headlineSmall, color = HubColors.Ink, modifier = Modifier.weight(1f))
        if (action != null && onAction != null) {
            Text(action, style = MaterialTheme.typography.labelMedium, color = HubColors.Brand, modifier = Modifier.clip(HubShapes.Small).clickable(onClick = onAction).padding(6.dp))
        }
    }
}

@Composable
fun EmptyState(title: String, text: String, modifier: Modifier = Modifier, glyph: GlyphKind = GlyphKind.INFO) {
    Column(modifier.fillMaxWidth().padding(vertical = 28.dp, horizontal = 20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.size(52.dp).clip(HubShapes.Medium).background(HubColors.BrandSoft), contentAlignment = Alignment.Center) {
            Glyph(glyph, tint = HubColors.Brand)
        }
        Text(title, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink, textAlign = TextAlign.Center)
        Text(text, style = MaterialTheme.typography.bodyMedium, color = HubColors.Muted, textAlign = TextAlign.Center)
    }
}

@Composable
fun Badge(text: String, modifier: Modifier = Modifier, background: Color = HubColors.Sand, color: Color = HubColors.Ink) {
    Text(
        text,
        style = MaterialTheme.typography.labelSmall,
        color = color,
        maxLines = 1,
        modifier = modifier.clip(RoundedCornerShape(999.dp)).background(background).padding(horizontal = 9.dp, vertical = 3.dp),
    )
}

/** Ícone dentro de um quadrado arredondado colorido (linhas de lista). */
@Composable
fun GlyphTile(glyph: GlyphKind, tint: Color, background: Color, modifier: Modifier = Modifier, size: Int = 40) {
    Box(modifier.size(size.dp).clip(HubShapes.Small).background(background), contentAlignment = Alignment.Center) {
        Glyph(glyph, tint = tint, size = (size * 0.48f).dp)
    }
}

@Composable
fun ProgressTrack(progress: Float, modifier: Modifier = Modifier, color: Color = HubColors.Brand) {
    Box(modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(999.dp)).background(HubColors.Sand)) {
        Box(Modifier.fillMaxHeight().fillMaxWidth(progress.coerceIn(0.02f, 1f)).clip(RoundedCornerShape(999.dp)).background(color))
    }
}

/** Entrada escalonada dos itens de lista. Desliga com "remover animações". */
@Composable
fun Reveal(index: Int, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val animate = HubMotion.enabled()
    var played by rememberSaveable { mutableStateOf(!animate) }
    val progress = remember { Animatable(if (played) 1f else 0f) }
    LaunchedEffect(Unit) {
        if (played) return@LaunchedEffect
        delay(index.coerceAtMost(10) * HubMotion.STAGGER_MS.toLong())
        progress.animateTo(1f, HubMotion.fade())
        played = true
    }
    Box(modifier.graphicsLayer { alpha = progress.value; translationY = (1f - progress.value) * 18.dp.toPx() }) { content() }
}

/** Mostra a mensagem do caso de uso (sucesso ou erro) e avisa quando já foi exibida. */
@Composable
fun BoxScope.MessageHost(message: String?, onShown: () -> Unit) {
    val host = remember { SnackbarHostState() }
    LaunchedEffect(message) {
        if (message != null) {
            host.showSnackbar(message)
            onShown()
        }
    }
    SnackbarHost(host, Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(16.dp)) { data ->
        Snackbar(data, containerColor = HubColors.Ink, contentColor = Color.White, shape = HubShapes.Medium)
    }
}

/** Fundo padrão das telas. */
@Composable
fun Screen(modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    Box(modifier.fillMaxSize().background(HubColors.Paper), content = content)
}
