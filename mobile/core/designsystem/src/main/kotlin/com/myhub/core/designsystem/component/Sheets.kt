package com.myhub.core.designsystem.component

import com.myhub.core.designsystem.theme.HubColors
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/**
 * Formulário em folha inferior: título, campos roláveis e botão de salvar fixo no fim.
 * O lugar de criar/editar qualquer registro, como os `*Sheet` do app legado.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FormSheet(
    title: String,
    onDismiss: () -> Unit,
    onSave: () -> Unit,
    saveLabel: String = "Salvar",
    saving: Boolean = false,
    content: @Composable ColumnScope.() -> Unit,
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = HubColors.Card,
    ) {
        Column(
            Modifier
                .fillMaxWidth()
                .imePadding()
                .navigationBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 20.dp),
        ) {
            Text(title, style = MaterialTheme.typography.headlineSmall, color = HubColors.Ink, modifier = Modifier.padding(bottom = 16.dp))
            content()
            PillButton(if (saving) "Salvando…" else saveLabel, onClick = onSave, enabled = !saving, modifier = Modifier.fillMaxWidth().padding(top = 6.dp))
        }
    }
}

@Composable
fun ConfirmDialog(
    title: String,
    text: String,
    confirmLabel: String,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
    destructive: Boolean = true,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = HubColors.Card,
        title = { Text(title, style = MaterialTheme.typography.titleLarge, color = HubColors.Ink) },
        text = { Text(text, style = MaterialTheme.typography.bodyMedium, color = HubColors.Muted) },
        confirmButton = { TextButton(onClick = onConfirm) { Text(confirmLabel, color = if (destructive) HubColors.Coral else HubColors.Brand) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancelar", color = HubColors.Ink) } },
    )
}
