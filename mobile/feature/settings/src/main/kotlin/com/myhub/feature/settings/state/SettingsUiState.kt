package com.myhub.feature.settings.state

data class SettingsUiState(
    val exporting: Boolean = false,
    val importing: Boolean = false,
    val message: String? = null,
)

/**
 * Escolher onde salvar e qual arquivo abrir é coisa do Android (Storage Access
 * Framework); o app resolve isso e devolve o texto para o view model.
 */
data class SettingsActions(
    val onMenu: () -> Unit,
    val onExport: () -> Unit,
    val onImport: () -> Unit,
    val onShowGuide: () -> Unit,
    val onMessageShown: () -> Unit,
)
