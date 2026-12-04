package com.myhub.feature.finance.component

import com.myhub.core.designsystem.component.ButtonKind
import com.myhub.core.designsystem.component.ChoiceChips
import com.myhub.core.designsystem.component.DateField
import com.myhub.core.designsystem.component.FormSheet
import com.myhub.core.designsystem.component.InputField
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.designsystem.component.ToggleRow
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.domain.input.EntryDraft
import com.myhub.core.model.finance.EntryType
import com.myhub.core.model.finance.RecurrenceFrequency
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.time.DayOfWeek

/** Week começando no domingo, como a planilha (0 = domingo). */
private val WEEK = listOf(DayOfWeek.SUNDAY) + DayOfWeek.entries.filter { it != DayOfWeek.SUNDAY }

@Composable
internal fun EntrySheet(
    draft: EntryDraft,
    categories: List<String>,
    saving: Boolean,
    onChange: (EntryDraft) -> Unit,
    onSave: () -> Unit,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)?,
) {
    val isNew = draft.id.isBlank()
    val noun = if (draft.type == EntryType.INCOME) "ganho" else "despesa"
    FormSheet(
        title = if (isNew) "Nova $noun" else "Editar $noun",
        onDismiss = onDismiss,
        onSave = onSave,
        saving = saving,
        saveLabel = if (isNew) "Salvar $noun" else "Salvar alterações",
    ) {
        ChoiceChips(
            options = EntryType.entries,
            selected = draft.type,
            label = { if (it == EntryType.INCOME) "Ganho" else "Despesa" },
            onSelect = { onChange(draft.copy(type = it)) },
            title = "Tipo",
        )
        InputField("Descrição", draft.description, { onChange(draft.copy(description = it)) }, placeholder = "Ex.: Aluguel, Salário", maxLength = 120)
        InputField("Valor (R$)", draft.value, { onChange(draft.copy(value = it)) }, placeholder = "0,00", keyboardType = KeyboardType.Decimal)
        ChoiceChips(
            options = categories,
            selected = draft.category,
            label = { it },
            onSelect = { onChange(draft.copy(category = it)) },
            title = "Categoria",
        )
        InputField("Outra categoria", draft.category, { onChange(draft.copy(category = it)) }, placeholder = "Digite para criar uma nova", maxLength = 60)
        DateField(if (draft.recurring) "Data inicial" else "Data", draft.startDate, { onChange(draft.copy(startDate = it)) })
        ToggleRow("Repetir", draft.recurring, { onChange(draft.copy(recurring = it)) }, hint = "Mensal ou em dias da semana, até a data final")
        if (draft.recurring) {
            ChoiceChips(
                options = RecurrenceFrequency.entries,
                selected = draft.frequency,
                label = { it.label },
                onSelect = { onChange(draft.copy(frequency = it)) },
                title = "Frequência",
            )
            if (draft.frequency == RecurrenceFrequency.WEEKLY) {
                ChoiceChips(
                    options = WEEK,
                    selected = null,
                    label = { HubFormat.weekdayShort(it) },
                    isSelected = { it in draft.weekdays },
                    onSelect = { day -> onChange(draft.copy(weekdays = if (day in draft.weekdays) draft.weekdays - day else draft.weekdays + day)) },
                    title = "Dias da semana",
                )
            }
            DateField("Data final (opcional)", draft.endDate, { onChange(draft.copy(endDate = it)) }, clearable = true, emptyText = "Sem fim")
        }
        InputField("Observação", draft.notes, { onChange(draft.copy(notes = it)) }, placeholder = "Opcional", multiline = true, maxLength = 500)
        if (onDelete != null) {
            PillButton("Excluir lançamento", onDelete, Modifier.fillMaxWidth().padding(bottom = 8.dp), kind = ButtonKind.DANGER)
        }
    }
}
