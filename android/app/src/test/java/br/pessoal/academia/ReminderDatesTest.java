package br.pessoal.academia;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class ReminderDatesTest {

    private static final long DAY = 24L * 60 * 60 * 1000;
    private static final long DUE = 1_800_000_000_000L;

    @Test
    public void waitsForTheDueDate() {
        assertEquals(DUE, ReminderDates.next(DUE, DUE - 15 * DAY));
        assertEquals(DUE, ReminderDates.next(DUE, DUE - 1));
    }

    @Test
    public void repeatsEvery15DaysWhileThereIsNoNewPhoto() {
        assertEquals(DUE + 15 * DAY, ReminderDates.next(DUE, DUE));
        assertEquals(DUE + 15 * DAY, ReminderDates.next(DUE, DUE + 14 * DAY));
        assertEquals(DUE + 30 * DAY, ReminderDates.next(DUE, DUE + 15 * DAY));
        assertEquals(DUE + 105 * DAY, ReminderDates.next(DUE, DUE + 100 * DAY));
    }
}
