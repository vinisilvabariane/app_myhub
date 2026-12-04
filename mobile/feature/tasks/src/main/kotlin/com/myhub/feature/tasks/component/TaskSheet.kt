package com.myhub.feature.tasks.component

import com.myhub.core.designsystem.component.ButtonKind
import com.myhub.core.designsystem.component.ChoiceChips
import com.myhub.core.designsystem.component.DateField
import com.myhub.core.designsystem.component.FormSheet
import com.myhub.core.designsystem.component.InputField
import com.myhub.core.designsystem.component.PillButton
import com.myhub.core.domain.input.TaskDraft
import com.myhub.core.model.task.Recurrence
import com.myhub.core.model.task.TaskPriority
import com.myhub.core.model.task.TaskStatus
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
internal fun TaskSheet(
    draft: TaskDraft,
    saving: Boolean,
    onChange: (TaskDraft) -> Unit,
    onSave: () -> Unit,
    onDismiss: () -> Unit,
    onDelete: () -> Unit,
) {
    val isNew = draft.id.isBlank()
    FormSheet(if (isNew) "Nova tarefa" else "Editar tarefa", onDismiss, onSave, if (isNew) "Criar tarefa" else "Salvar alterações", saving) {
        InputField("Título", draft.title, { onChange(draft.copy(title = it)) }, placeholder = "O que precisa ser feito?", maxLength = 140)
        InputField("Detalhes", draft.description, { onChange(draft.copy(description = it)) }, placeholder = "Opcional", multiline = true, maxLength = 1000)
        ChoiceChips(TaskPriority.entries, draft.priority, { it.label }, { onChange(draft.copy(priority = it)) }, title = "Prioridade")
        ChoiceChips(TaskStatus.entries, draft.status, { it.label }, { onChange(draft.copy(status = it)) }, title = "Situação")
        DateField("Prazo", draft.dueDate, { onChange(draft.copy(dueDate = it)) }, clearable = true, emptyText = "Sem prazo")
        ChoiceChips(Recurrence.entries, draft.recurrence, { it.label }, { onChange(draft.copy(recurrence = it)) }, title = "Repetição")
        if (!isNew) {
            PillButton("Excluir tarefa", onDelete, Modifier.fillMaxWidth().padding(bottom = 8.dp), kind = ButtonKind.DANGER)
        }
    }
}
