package com.myhub.navigation

import com.myhub.core.designsystem.art.GlyphKind

/** Telas do app. As com [inDrawer] aparecem no menu; as outras são abertas de dentro. */
enum class AppDestination(val label: String, val glyph: GlyphKind, val inDrawer: Boolean = true) {
    HOME("Início", GlyphKind.HOME),
    FINANCE("Finanças", GlyphKind.WALLET),
    RESERVES("Reservas", GlyphKind.SHIELD),
    ANALYTICS("Análises", GlyphKind.CHART, inDrawer = false),
    AGENDA("Agenda", GlyphKind.CALENDAR),
    REMINDERS("Lembretes", GlyphKind.BELL, inDrawer = false),
    TASKS("Tarefas", GlyphKind.TASKS),
    NOTES("Notas", GlyphKind.NOTE),
    SETTINGS("Ajustes", GlyphKind.GEAR),
}
