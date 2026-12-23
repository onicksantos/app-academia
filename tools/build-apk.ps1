# Gera o APK de debug do app. Tudo fica no D: (Java, SDK, cache do Gradle).
# Sem 'Stop': no PowerShell 5.1 qualquer aviso no stderr do Gradle viraria erro. Os passos checam $LASTEXITCODE.
$ErrorActionPreference = 'Continue'
$env:JAVA_HOME = 'D:\dev\jdk-17'
$env:ANDROID_HOME = 'D:\dev\android-sdk'
$env:GRADLE_USER_HOME = 'D:\dev\gradle-home'
$env:npm_config_cache = 'D:\dev\npm-cache'
$env:Path = "D:\dev\jdk-17\bin;$env:Path"

$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
node tools/make-update.mjs
if ($LASTEXITCODE) { throw "make-update falhou ($LASTEXITCODE)" }
node tools/build-www.mjs
if ($LASTEXITCODE) { throw "build-www falhou ($LASTEXITCODE)" }
npx cap sync android
if ($LASTEXITCODE) { throw "cap sync falhou ($LASTEXITCODE)" }

Set-Location (Join-Path $root 'android')
.\gradlew.bat assembleDebug --no-daemon --console=plain
if ($LASTEXITCODE) { throw "gradle falhou ($LASTEXITCODE)" }

$apk = Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
$out = Join-Path $root 'dist\Academia.apk'
New-Item -ItemType Directory -Force (Split-Path $out) | Out-Null
Copy-Item $apk $out -Force
"APK: $out  ($([math]::Round((Get-Item $out).Length / 1MB, 2)) MB)"
