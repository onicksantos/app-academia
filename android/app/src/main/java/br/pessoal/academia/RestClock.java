package br.pessoal.academia;

/** Conta do descanso, sem nada de Android. Os instantes vêm de fora, em milissegundos de um relógio que não volta. */
final class RestClock {

    private static final long MIN_MS = 1000;

    private long end;
    private long total;

    RestClock(long now, long left, long total) {
        this.end = now + Math.max(0, left);
        this.total = Math.max(MIN_MS, total);
    }

    long left(long now) {
        return Math.max(0, end - now);
    }

    long total() {
        return total;
    }

    /** Mesma regra dos botões −15/+15 da tela: nunca pula direto para o fim. */
    void adjust(long now, long delta) {
        end = Math.max(now + MIN_MS, end + delta);
        total = Math.max(MIN_MS, total + delta);
    }

    /** Quanto já passou, de 0 a max. */
    int progress(long now, int max) {
        return (int) Math.min(max, Math.max(0, max - left(now) * max / total));
    }

    /** Arredonda para cima, igual à tela: só mostra 0:00 quando acabou. */
    String label(long now) {
        long s = (left(now) + 999) / 1000;
        return s / 60 + ":" + (s % 60 < 10 ? "0" : "") + s % 60;
    }

    /** Tempo até o número mostrado mudar. */
    long untilNextLabel(long now) {
        long rest = left(now) % 1000;
        return rest == 0 ? 1000 : rest;
    }
}
