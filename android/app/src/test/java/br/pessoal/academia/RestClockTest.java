package br.pessoal.academia;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class RestClockTest {

    @Test
    public void contaAteZeroSemPassar() {
        RestClock c = new RestClock(5000, 90000, 90000);
        assertEquals("1:30", c.label(5000));
        assertEquals("1:30", c.label(5001));
        assertEquals("1:29", c.label(6000));
        assertEquals("0:01", c.label(94999));
        assertEquals("0:00", c.label(95000));
        assertEquals(0, c.left(999999));
    }

    @Test
    public void ajusteSegueARegraDaTela() {
        RestClock c = new RestClock(0, 60000, 60000);
        c.adjust(10000, 15000);
        assertEquals(65000, c.left(10000));
        assertEquals(75000, c.total());
        c.adjust(70000, -15000);
        assertEquals("nunca pula direto para o fim", 1000, c.left(70000));
        assertEquals(60000, c.total());
    }

    @Test
    public void progressoFicaDentroDaBarra() {
        RestClock c = new RestClock(0, 60000, 60000);
        assertEquals(0, c.progress(0, 1000));
        assertEquals(500, c.progress(30000, 1000));
        assertEquals(1000, c.progress(90000, 1000));
        assertEquals(0, new RestClock(0, 90000, 60000).progress(0, 1000));
    }

    @Test
    public void proximoPassoCaiNaTrocaDoNumeroETerminaNaHora() {
        RestClock c = new RestClock(0, 2500, 2500);
        assertEquals(500, c.untilNextLabel(0));
        assertEquals(1000, c.untilNextLabel(500));
        long now = 0;
        int steps = 0;
        while (c.left(now) > 0) {
            now += c.untilNextLabel(now);
            steps++;
        }
        assertEquals(2500, now);
        assertEquals(3, steps);
    }
}
