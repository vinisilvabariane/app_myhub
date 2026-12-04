package com.myhub.core.domain.error

/** Mensagens mostradas direto na tela. Mesmas do app legado e do Apps Script. */
object FinanceErrors {
    const val DESCRIPTION_REQUIRED = "Informe uma descrição."
    const val VALUE_POSITIVE = "Informe um valor maior que zero."
    const val DATE_REQUIRED = "Informe uma data válida."
    const val END_BEFORE_START = "A data final não pode ser anterior à data inicial."
    const val WEEKDAY_REQUIRED = "Selecione ao menos um dia da semana."
    const val ENTRY_NOT_FOUND = "Lançamento não encontrado."
    const val RESERVE_NAME_REQUIRED = "Informe o nome da reserva."
    const val GOAL_NEGATIVE = "A meta não pode ser negativa."
    const val INITIAL_NEGATIVE = "O saldo inicial não pode ser negativo."
    const val CONTRIBUTION_NEGATIVE = "O aporte mensal não pode ser negativo."
    const val RESERVE_NOT_FOUND = "Reserva não encontrada."
    const val MOVEMENT_NOT_FOUND = "Movimentação não encontrada."
    const val WITHDRAW_OVER_BALANCE = "A retirada não pode ser maior que o saldo atual da reserva."
}

object TaskErrors {
    const val TITLE_REQUIRED = "Dê um nome para a tarefa."
    const val NOT_FOUND = "Tarefa não encontrada."
}

object AgendaErrors {
    const val TITLE_REQUIRED = "Informe o compromisso."
    const val DATE_REQUIRED = "Escolha uma data válida."
    const val NOT_FOUND = "Compromisso não encontrado."
}

object NoteErrors {
    const val EMPTY = "Escreva algo ou adicione um item à lista."
    const val NOT_FOUND = "Nota não encontrada."
}

object BackupErrors {
    const val EMPTY_FILE = "O arquivo está vazio ou não tem cabeçalho."
    const val UNKNOWN_SHEET =
        "Não reconheci esse CSV. Exporte uma aba das planilhas (Lançamentos, Reservas, Movimentações, Tarefas ou Pessoas) ou um backup completo."
}
