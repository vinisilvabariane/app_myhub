package com.myhub.feature.finance.state

import com.myhub.core.domain.input.EntryDraft
import com.myhub.core.model.finance.EntryOccurrence
import com.myhub.core.model.finance.EntryType

data class FinanceActions(
    val onMenu: () -> Unit,
    val onSelectionChange: (PeriodSelection) -> Unit,
    val onNewEntry: (EntryType) -> Unit,
    val onEditEntry: (EntryOccurrence) -> Unit,
    val onDraftChange: (EntryDraft) -> Unit,
    val onSaveDraft: () -> Unit,
    val onDismissDraft: () -> Unit,
    val onAskDelete: (EntryOccurrence) -> Unit,
    val onConfirmDelete: () -> Unit,
    val onDismissDelete: () -> Unit,
    val onMessageShown: () -> Unit,
    val onOpenReserves: () -> Unit,
    val onOpenAnalytics: () -> Unit,
)

data class AnalyticsActions(
    val onBack: () -> Unit,
    val onMenu: () -> Unit,
    val onSelectionChange: (PeriodSelection) -> Unit,
    val onHorizonChange: (Horizon) -> Unit,
)
