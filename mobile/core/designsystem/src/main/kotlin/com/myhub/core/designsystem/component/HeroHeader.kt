package com.myhub.core.designsystem.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.theme.HubColors
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

/**
 * Faixa de topo em gradiente violeta com cantos inferiores arredondados. Mostra menu (ou
 * voltar), um rótulo pequeno, o título e um slot de conteúdo (ex.: saldo).
 */
@Composable
fun HeroHeader(
    title: String,
    kicker: String,
    onMenu: () -> Unit,
    modifier: Modifier = Modifier,
    onBack: (() -> Unit)? = null,
    actions: @Composable RowScope.() -> Unit = {},
    content: @Composable ColumnScope.() -> Unit = {},
) {
    Column(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(bottomStart = 28.dp, bottomEnd = 28.dp))
            .background(HubColors.HeroGradient)
            .statusBarsPadding()
            .padding(start = 12.dp, end = 12.dp, top = 6.dp, bottom = 22.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (onBack != null) {
                HeaderButton(GlyphKind.BACK, "Voltar", onBack)
            } else {
                HeaderButton(GlyphKind.MENU, "Abrir menu", onMenu)
            }
            Spacer(Modifier.weight(1f))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), content = actions)
        }
        Column(Modifier.padding(horizontal = 8.dp)) {
            Text(kicker.uppercase(), style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.8f), modifier = Modifier.padding(top = 6.dp))
            Text(title, style = MaterialTheme.typography.displaySmall, color = Color.White, modifier = Modifier.padding(top = 2.dp))
            content()
        }
    }
}

/** Botão redondo translúcido usado sobre o gradiente. */
@Composable
fun HeaderButton(glyph: GlyphKind, label: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Box(
        modifier
            .size(44.dp)
            .clip(CircleShape)
            .background(Color.White.copy(alpha = 0.16f))
            .clickable(role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Glyph(glyph, tint = Color.White)
    }
}

@Composable
fun HeaderSpacer() = Spacer(Modifier.width(44.dp))
