package br.pessoal.academia;

/** Conta do lembrete da foto, sem nada de Android. Instantes em milissegundos. */
final class ReminderDates {

    static final long EVERY_MS = 15L * 24 * 60 * 60 * 1000;

    private ReminderDates() {}

    /** Próximo aviso depois de agora: o primeiro vencimento ou, se já passou, de 15 em 15 dias a partir dele. */
    static long next(long due, long now) {
        return due > now ? due : due + ((now - due) / EVERY_MS + 1) * EVERY_MS;
    }
}
