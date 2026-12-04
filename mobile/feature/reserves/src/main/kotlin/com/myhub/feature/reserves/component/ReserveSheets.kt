package com.myhub.feature.reserves.component

import com.myhub.core.designsystem.component.ChoiceChips
import com.myhub.core.designsystem.component.DateField
import com.myhub.core.designsystem.component.FormSheet
import com.myhub.core.designsystem.component.InputField
import com.myhub.core.designsystem.format.HubFormat
import com.myhub.core.designsystem.theme.HubColors
import com.myhub.core.domain.input.MovementDraft
import com.myhub.core.domain.input.ReserveDraft
import com.myhub.core.model.reserve.MovementType
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp

@Composable
internal fun ReserveSheet(
    draft: ReserveDraft,
    categories: List<String>,
    saving: Boolean,
    onChange: (ReserveDraft) -> Unit,
    onSave: () -> Unit,
    onDismiss: () -> Unit,
) {
    val isNew = draft.id.isBlank()
    FormSheet(if (isNew) "Nova reserva" else "Editar reserva", onDismiss, onSave, if (isNew) "Criar reserva" else "Salvar alterações", saving) {
        InputField("Nome", draft.name, { onChange(draft.copy(name = it)) }, placeholder = "Ex.: Emergência, Viagem", maxLength = 80)
        ChoiceChips(categories, draft.category, { it }, { onChange(draft.copy(category = it)) }, title = "Categoria")
        InputField("Meta (R$, opcional)", draft.goal, { onChange(draft.copy(goal = it)) }, placeholder = "0,00", keyboardType = KeyboardType.Decimal)
        InputField("Aporte mensal (R$, opcional)", draft.monthlyContribution, { onChange(draft.copy(monthlyContribution = it)) }, placeholder = "0,00", keyboardType = KeyboardType.Decimal)
        Text(
            "O aporte é projeção: entra por inteiro no mês em que o saldo livre cobre o valor, ou não entra.",
            style = MaterialTheme.typography.bodySmall,
            color = HubColors.Muted,
            modifier = Modifier.padding(bottom = 14.dp),
        )
        if (isNew) {
            InputField("Saldo inicial (R$, opcional)", draft.initialBalance, { onChange(draft.copy(initialBalance = it)) }, placeholder = "0,00", keyboardType = KeyboardType.Decimal)
            DateField("Data do saldo inicial", draft.initialDate, { onChange(draft.copy(initialDate = it)) })
        }
    }
}

@Composable
internal fun MovementSheet(
    draft: MovementDraft,
    reserveName: String,
    balance: Double,
    saving: Boolean,
    onChange: (MovementDraft) -> Unit,
    onSave: () -> Unit,
    onDismiss: () -> Unit,
) {
    FormSheet("Mover dinheiro", onDismiss, onSave, "Registrar", saving) {
        Text("$reserveName · saldo ${HubFormat.money(balance)}", style = MaterialTheme.typography.bodyMedium, color = HubColors.Muted, modifier = Modifier.padding(bottom = 14.dp))
        ChoiceChips(
            MovementType.entries,
            draft.type,
            { if (it == MovementType.DEPOSIT) "Adicionar" else "Retirar" },
            { onChange(draft.copy(type = it)) },
            title = "Tipo",
        )
        InputField("Valor (R$)", draft.value, { onChange(draft.copy(value = it)) }, placeholder = "0,00", keyboardType = KeyboardType.Decimal)
        DateField("Data", draft.date, { onChange(draft.copy(date = it)) })
        InputField("Observação", draft.notes, { onChange(draft.copy(notes = it)) }, placeholder = "Opcional", maxLength = 200)
    }
}
