package com.myhub.core.designsystem.component

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.motion.HubMotion
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

enum class ButtonKind { PRIMARY, SECONDARY, DANGER, QUIET }

@Composable
fun PillButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    kind: ButtonKind = ButtonKind.PRIMARY,
    glyph: GlyphKind? = null,
    enabled: Boolean = true,
    small: Boolean = false,
) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.96f else 1f, HubMotion.press, label = "pill-press")
    val alpha by animateFloatAsState(if (enabled) 1f else 0.45f, HubMotion.settle, label = "pill-enabled")
    val shape = HubShapes.Medium
    val (surface, content) = when (kind) {
        ButtonKind.PRIMARY -> Modifier.background(HubColors.BrandGradient, shape) to Color.White
        ButtonKind.SECONDARY -> Modifier.background(HubColors.Sand, shape) to HubColors.Brand
        ButtonKind.DANGER -> Modifier.background(HubColors.CoralSoft, shape) to HubColors.Coral
        ButtonKind.QUIET -> Modifier to HubColors.Muted
    }
    Row(
        modifier
            .graphicsLayer { scaleX = scale; scaleY = scale; this.alpha = alpha }
            .clip(shape)
            .then(surface)
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .heightIn(min = if (small) 38.dp else 52.dp)
            .padding(horizontal = if (small) 14.dp else 22.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (glyph != null) Glyph(glyph, tint = content, size = if (small) 16.dp else 18.dp)
        Text(text, style = if (small) MaterialTheme.typography.labelMedium else MaterialTheme.typography.labelLarge, color = content)
    }
}

/** Botão flutuante de criação, no canto inferior direito. */
@Composable
fun BoxScope.Fab(label: String, onClick: () -> Unit) {
    Box(
        Modifier
            .align(Alignment.BottomEnd)
            .navigationBarsPadding()
            .padding(20.dp)
            .size(58.dp)
            .shadow(12.dp, RoundedCornerShape(20.dp), spotColor = HubColors.BrandDeep)
            .clip(RoundedCornerShape(20.dp))
            .background(HubColors.BrandGradient)
            .clickable(role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Glyph(GlyphKind.PLUS, tint = Color.White, size = 26.dp)
    }
}

/** Ação de texto pequena em linha (editar, excluir, reabrir). */
@Composable
fun TextAction(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, color: Color = HubColors.Brand) {
    Text(
        text,
        style = MaterialTheme.typography.labelMedium,
        color = color,
        modifier = modifier.clip(HubShapes.Small).clickable(role = Role.Button, onClick = onClick).padding(horizontal = 8.dp, vertical = 6.dp),
    )
}
