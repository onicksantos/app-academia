#!/bin/sh
# Testa o atualizador (UpdateStore) a conta do descanso (RestClock) e a do lembrete da foto (ReminderDates) fora do celular, com o JUnit que já vem no Gradle. Rodar no Git Bash.
cd "$(dirname "$0")/../android/app/src" || exit 1
LIB=$(cygpath -m "$(ls -d /d/dev/gradle-home/wrapper/dists/gradle-8.2.1-all/*/gradle-8.2.1/lib)")
CP="$LIB/junit-4.13.2.jar;$LIB/hamcrest-core-1.3.jar"
OUT=$(cygpath -m "$(mktemp -d)")
/d/dev/jdk-17/bin/javac -encoding UTF-8 -d "$OUT" -cp "$CP" main/java/br/pessoal/academia/UpdateStore.java main/java/br/pessoal/academia/RestClock.java main/java/br/pessoal/academia/ReminderDates.java test/java/br/pessoal/academia/*.java &&
  /d/dev/jdk-17/bin/java -cp "$OUT;$CP" org.junit.runner.JUnitCore br.pessoal.academia.UpdateStoreTest br.pessoal.academia.RestClockTest br.pessoal.academia.ReminderDatesTest
code=$?
rm -rf "$OUT"
exit $code
