package com.myhub.feature.finance.view

import com.myhub.core.designsystem.component.ChoiceChips
import com.myhub.core.designsystem.component.GradientCard
import com.myhub.core.designsystem.component.HeroHeader
import com.myhub.core.designsystem.component.Screen
import com.myhub.core.designsystem.component.SectionTitle
import com.myhub.core.designsystem.component.SurfaceCard
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.Period
import com.myhub.feature.finance.component.PeriodPicker
import com.myhub.feature.finance.component.RankedBars
import com.myhub.feature.finance.component.SignedColumns
import com.myhub.feature.finance.state.AnalyticsActions
import com.myhub.feature.finance.state.FinanceUiState
import com.myhub.feature.finance.state.Horizon
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import java.time.YearMonth

@Composable
fun AnalyticsScreen(state: FinanceUiState, actions: AnalyticsActions, modifier: Modifier = Modifier) {
    val view = state.view
    Screen(modifier) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).navigationBarsPadding().padding(bottom = 30.dp)) {
            HeroHeader(title = "Análises", kicker = "Projeção", onMenu = actions.onMenu, onBack = actions.onBack)
            Column(Modifier.padding(horizontal = 18.dp).padding(top = 16.dp)) {
                PeriodPicker(state.selection, actions.onSelectionChange)
                ChoiceChips(Horizon.entries, state.horizon, { it.label }, actions.onHorizonChange, title = "Horizonte")
                if (view == null) return@Column

                val window = view.analytics.projection.take(state.horizon.months)
                val last = window.lastOrNull()
                if (last != null) {
                    GradientCard {
                        Text("ACUMULADO EM ${state.horizon.label.uppercase()}", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.85f))
                        Text(HubFormat.money(last.accumulated), style = MaterialTheme.typography.displayMedium, color = Color.White, maxLines = 1, modifier = Modifier.padding(top = 6.dp))
                        HorizontalDivider(Modifier.padding(vertical = 10.dp), color = Color.White.copy(alpha = 0.25f))
                        Text("Reservas chegam a ${HubFormat.money(last.reserveBalance)} em ${HubFormat.month(last.month)}.", style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.85f))
                    }
                }

                val baseline = view.analytics.recurringBaseline
                val leftover = baseline.net - baseline.contributions
                SectionTitle("Todo mês (recorrente)")
                SurfaceCard {
                    Note("A base fixa da sua projeção — o que entra e sai de forma recorrente em um mês típico.")
                    BaselineRow("Entradas fixas", baseline.income, HubColors.Green)
                    BaselineRow("Saídas fixas", -baseline.expense, HubColors.Coral)
                    BaselineRow("Aportes programados", -baseline.contributions, HubColors.Blue)
                    HorizontalDivider(Modifier.padding(vertical = 8.dp), color = HubColors.Line)
                    BaselineRow("Sobra típica no mês", leftover, if (leftover >= 0) HubColors.Ink else HubColors.Coral, strong = true)
                }

                SectionTitle("Saldo acumulado")
                SurfaceCard {
                    Note("O que sobra somado mês a mês, já descontados os aportes. Abaixo da linha significa acumulado negativo.")
                    SignedColumns(window)
                }

                SectionTitle("Pontuais no horizonte")
                val limit = view.period.month.plusMonths(state.horizon.months.toLong())
                val groups = view.analytics.oneOffs.filter { YearMonth.from(it.date) < limit }.groupBy { YearMonth.from(it.date) }
                if (groups.isEmpty()) {
                    SurfaceCard { Note("Nada pontual à vista em ${state.horizon.label}. Sua projeção é só o recorrente acima.") }
                }
                groups.forEach { (month, items) ->
                    SurfaceCard(Modifier.padding(bottom = 10.dp)) {
                        Text(HubFormat.month(month), style = MaterialTheme.typography.titleSmall, color = HubColors.Brand)
                        items.forEach { item ->
                            val income = item.entry.type == EntryType.INCOME
                            Row(Modifier.fillMaxWidth().padding(top = 8.dp)) {
                                Column(Modifier.weight(1f)) {
                                    Text(item.entry.description, style = MaterialTheme.typography.bodyMedium, color = HubColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text("${HubFormat.shortDate(item.date)} · ${item.entry.category}", style = MaterialTheme.typography.bodySmall, color = HubColors.Muted)
                                }
                                Text((if (income) "" else "− ") + HubFormat.money(item.entry.value), style = MaterialTheme.typography.labelLarge, color = if (income) HubColors.Green else HubColors.Coral)
                            }
                        }
                    }
                }

                SectionTitle("Saídas por categoria")
                SurfaceCard {
                    Note("No período selecionado (${periodLabel(view.period)}).")
                    RankedBars(view.analytics.expenseByCategory, HubColors.Coral, "Nenhuma saída no período selecionado.")
                }
                SectionTitle("Entradas por categoria")
                SurfaceCard { RankedBars(view.analytics.incomeByCategory, HubColors.Green, "Nenhuma entrada no período selecionado.") }
            }
        }
    }
}

private fun periodLabel(period: Period): String = when (period) {
    is Period.Month -> HubFormat.month(period.month)
    is Period.Range -> "${HubFormat.month(period.month)} + ${period.months - 1} meses"
    is Period.Custom -> "${HubFormat.longDate(period.start)} a ${HubFormat.longDate(period.end)}"
}

@Composable
private fun Note(text: String) {
    Text(text, style = MaterialTheme.typography.bodySmall, color = HubColors.Muted, modifier = Modifier.padding(bottom = 6.dp))
}

@Composable
private fun BaselineRow(label: String, value: Double, color: Color, strong: Boolean = false) {
    Row(Modifier.fillMaxWidth().padding(vertical = 5.dp)) {
        Text(label, style = if (strong) MaterialTheme.typography.titleSmall else MaterialTheme.typography.bodyMedium, color = HubColors.Ink, modifier = Modifier.weight(1f))
        Text((if (value < 0) "− " else "") + HubFormat.money(kotlin.math.abs(value)), style = if (strong) MaterialTheme.typography.titleMedium else MaterialTheme.typography.labelLarge, color = color)
    }
}
