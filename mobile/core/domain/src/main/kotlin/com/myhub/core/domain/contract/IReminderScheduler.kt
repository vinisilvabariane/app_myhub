package com.myhub.core.domain.contract

import com.myhub.core.model.agenda.AgendaEvent

/**
 * Lembretes locais da Agenda (sem servidor). A implementação vive no app, porque depende
 * do Android (AlarmManager + notificações).
 */
interface IReminderScheduler {
    /** O sistema permite mostrar notificações deste app. */
    fun canNotify(): Boolean

    /** Cancela tudo e reagenda as ocorrências dos próximos [days] dias. Devolve quantas. */
    fun reschedule(events: List<AgendaEvent>, days: Int): Int
}
