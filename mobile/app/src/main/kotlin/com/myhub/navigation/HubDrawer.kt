package com.myhub.navigation

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.designsystem.theme.HubShapes
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.myhub.core.designsystem.art.GlyphKind

@Composable
fun HubDrawer(current: AppDestination, onSelect: (AppDestination) -> Unit) {
    val colors = NavigationDrawerItemDefaults.colors(
        selectedContainerColor = HubColors.BrandSoft,
        selectedTextColor = HubColors.WarmInk,
        unselectedContainerColor = HubColors.Card,
        unselectedTextColor = HubColors.Ink,
    )
    ModalDrawerSheet(drawerContainerColor = HubColors.Card, modifier = Modifier.width(300.dp)) {
        Column(Modifier.fillMaxHeight().statusBarsPadding().padding(20.dp)) {
            Box(Modifier.size(56.dp).clip(HubShapes.Large).background(HubColors.BrandGradient), contentAlignment = Alignment.Center) {
                Glyph(GlyphKind.HOME, tint = Color.White, size = 28.dp)
            }
            Text("My Hub", style = MaterialTheme.typography.headlineSmall, color = HubColors.Ink, modifier = Modifier.padding(top = 12.dp))
            Text("Finanças, agenda, tarefas e notas", style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
            HorizontalDivider(Modifier.padding(vertical = 20.dp), color = HubColors.Line)
            AppDestination.entries.filter { it.inDrawer }.forEach { destination ->
                val selected = destination == current
                NavigationDrawerItem(
                    label = { Text(destination.label, style = MaterialTheme.typography.labelLarge) },
                    icon = { Glyph(destination.glyph, tint = if (selected) HubColors.Brand else HubColors.Muted, size = 20.dp) },
                    selected = selected,
                    onClick = { onSelect(destination) },
                    colors = colors,
                    modifier = Modifier.padding(vertical = 2.dp),
                )
            }
            Spacer(Modifier.weight(1f))
            Text("Dados salvos só neste aparelho (SQLite).", style = MaterialTheme.typography.labelSmall, color = HubColors.Muted)
            Spacer(Modifier.height(8.dp))
        }
    }
}
