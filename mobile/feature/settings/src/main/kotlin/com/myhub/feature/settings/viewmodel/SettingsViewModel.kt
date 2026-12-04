package com.myhub.feature.settings.viewmodel

import com.myhub.core.domain.contract.IExportBackupUseCase
import com.myhub.core.domain.contract.IImportCsvUseCase
import com.myhub.feature.settings.state.SettingsUiState
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import java.time.LocalDate
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class SettingsViewModel(
    private val exportBackup: IExportBackupUseCase,
    private val importCsv: IImportCsvUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(SettingsUiState())
    val state: StateFlow<SettingsUiState> = _state.asStateFlow()

    val backupFileName: String get() = "myhub-backup-${LocalDate.now()}.csv"

    /** Gera o CSV completo e entrega ao [write], que grava no arquivo escolhido. */
    fun export(write: suspend (String) -> Unit) {
        _state.update { it.copy(exporting = true) }
        viewModelScope.launch {
            exportBackup.execute()
                .mapCatching { csv -> write(csv) }
                .onSuccess { _state.update { it.copy(exporting = false, message = "Backup salvo.") } }
                .onFailure { error -> _state.update { it.copy(exporting = false, message = error.message ?: "Não foi possível exportar o backup.") } }
        }
    }

    /** Recebe o texto do arquivo escolhido (ou a falha ao lê-lo). */
    fun import(read: suspend () -> String?) {
        _state.update { it.copy(importing = true) }
        viewModelScope.launch {
            runCatching { read() }
                .mapCatching { text -> text?.let { importCsv.execute(it).getOrThrow() } }
                .onSuccess { message -> _state.update { it.copy(importing = false, message = message ?: it.message) } }
                .onFailure { error -> _state.update { it.copy(importing = false, message = error.message ?: "Não foi possível importar.") } }
        }
    }

    fun messageShown() = _state.update { it.copy(message = null) }
}
