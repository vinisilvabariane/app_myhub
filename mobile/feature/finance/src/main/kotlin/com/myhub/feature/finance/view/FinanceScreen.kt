package com.myhub.feature.finance.view

import com.myhub.core.designsystem.art.Glyph
import com.myhub.core.designsystem.art.GlyphKind
import com.myhub.core.designsystem.component.ButtonKind
import com.myhub.core.designsystem.component.ConfirmDialog
import com.myhub.core.designsystem.component.EmptyState
import com.myhub.core.designsystem.component.GlyphTile
import com.myhub.core.designsystem.component.GradientCard
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.MessageHost
import com.myhub.core.designsystem.component.Metric
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.designsystem.component.Reveal
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SectionTitle
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.model.finance.EntryType
import com.myhub.feature.finance.component.EntrySheet
import com.myhub.feature.finance.component.OccurrenceRow
import com.myhub.feature.finance.component.PeriodPicker
import com.myhub.feature.finance.state.FinanceActions
import com.myhub.feature.finance.state.FinanceUiState
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

@Composable
fun FinanceScreen(state: FinanceUiState, actions: FinanceActions, modifier: Modifier = Modifier) {
    val summary = state.view?.summary
    Screen(modifier) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 40.dp)) {
            item { HeroHeader(title = "Finanças", kicker = "Visão do período", onMenu = actions.onMenu) }
            item {
                Column(Modifier.padding(horizontal = 18.dp).padding(top = 16.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(bottom = 14.dp)) {
                        PillButton("Nova despesa", { actions.onNewEntry(EntryType.EXPENSE) }, Modifier.weight(1f), kind = ButtonKind.DANGER, glyph = GlyphKind.ARROW_DOWN)
                        PillButton("Novo ganho", { actions.onNewEntry(EntryType.INCOME) }, Modifier.weight(1f), glyph = GlyphKind.ARROW_UP)
                    }
                    PeriodPicker(state.selection, actions.onSelectionChange)
                    GradientCard {
                        Text("SALDO LIVRE NO PERÍODO", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.85f))
                        Text(HubFormat.money(summary?.balance ?: 0.0), style = MaterialTheme.typography.displayMedium, color = Color.White, maxLines = 1, modifier = Modifier.padding(top = 6.dp))
                        Text("Entradas menos saídas e aportes programados.", style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.82f), modifier = Modifier.padding(top = 6.dp))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(top = 12.dp)) {
                        Metric("entradas", HubFormat.money(summary?.income ?: 0.0), Modifier.weight(1f), HubColors.Green)
                        Metric("saídas", HubFormat.money(summary?.expense ?: 0.0), Modifier.weight(1f), HubColors.Coral)
                    }
                    Metric("aportes", HubFormat.money(summary?.contributions ?: 0.0), Modifier.padding(top = 10.dp), HubColors.Blue, hint = "programados no período")
                    SurfaceCard(Modifier.padding(top = 14.dp), padding = 0) {
                        LinkRow(GlyphKind.SHIELD, HubColors.Blue, "Reservas", "${HubFormat.money(summary?.saved ?: 0.0)} guardados", actions.onOpenReserves)
                        HorizontalDivider(Modifier.padding(start = 66.dp), color = HubColors.Line)
                        LinkRow(GlyphKind.CHART, HubColors.Brand, "Análises e projeção", "Próximos 60 meses", actions.onOpenAnalytics)
                    }
                    SectionTitle("Lançamentos")
                }
            }
            if (state.loaded && state.occurrences.isEmpty()) {
                item {
                    EmptyState(
                        "Sem lançamentos neste período",
                        "Registre uma despesa ou um ganho, ou importe o CSV das suas planilhas em Ajustes.",
                        glyph = GlyphKind.WALLET,
                    )
                }
            }
            itemsIndexed(state.occurrences, key = { _, it -> "${it.entry.id}-${it.date}" }) { index, occurrence ->
                Reveal(index, Modifier.padding(horizontal = 18.dp).animateItem()) {
                    OccurrenceRow(occurrence, onClick = { actions.onEditEntry(occurrence) })
                }
            }
        }
        MessageHost(state.message, actions.onMessageShown)
    }

    state.draft?.let { draft ->
        val categories = state.view?.categories?.let { if (draft.type == EntryType.INCOME) it.income else it.expense }.orEmpty()
        val editing = state.occurrences.firstOrNull { it.entry.id == draft.id }
        EntrySheet(
            draft = draft,
            categories = categories,
            saving = state.saving,
            onChange = actions.onDraftChange,
            onSave = actions.onSaveDraft,
            onDismiss = actions.onDismissDraft,
            onDelete = editing?.let { { actions.onAskDelete(it) } },
        )
    }
    state.pendingDelete?.let { occurrence ->
        ConfirmDialog(
            title = "Excluir lançamento?",
            text = if (occurrence.entry.recurring) {
                "\"${occurrence.entry.description}\" é recorrente. Excluir remove de todos os meses."
            } else {
                "\"${occurrence.entry.description}\" será removido."
            },
            confirmLabel = "Excluir",
            onConfirm = actions.onConfirmDelete,
            onDismiss = actions.onDismissDelete,
        )
    }
}

@Composable
private fun LinkRow(glyph: GlyphKind, tint: Color, title: String, meta: String, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
        GlyphTile(glyph, tint, HubColors.Sand)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = HubColors.Ink)
            Text(meta, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
        }
        Glyph(GlyphKind.CHEVRON_RIGHT, tint = HubColors.Muted, size = 18.dp)
    }
}
