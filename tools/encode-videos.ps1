# Corta cada vídeo do wger no trecho de execução (tools/video_segments.json) e grava em videos/<id>.mp4 (480p, sem áudio).
# Os originais ficam em D:\app-academia-media\wger (baixados de https://wger.de, CC BY-SA 4.0, autor Goulart).
param([string]$Src = 'D:\app-academia-media\wger')
$ErrorActionPreference = 'Continue'
$root = Split-Path $PSScriptRoot -Parent
$out = Join-Path $root 'videos'
New-Item -ItemType Directory -Force $out | Out-Null
$segs = Get-Content (Join-Path $PSScriptRoot 'video_segments.json') -Raw | ConvertFrom-Json
$fail = 0
foreach ($p in $segs.PSObject.Properties) {
  $id = $p.Name; $s = $p.Value[0]; $e = $p.Value[1]
  $f = Get-ChildItem (Join-Path $Src "$id.*") | Select-Object -First 1
  if (-not $f) { "FALTA original: $id"; $fail++; continue }
  & C:\ffmpeg\bin\ffmpeg.exe -v error -y -ss $s -to $e -i $f.FullName -an `
    -vf "scale='if(gt(iw,ih),-2,480)':'if(gt(iw,ih),480,-2)',fps=30" `
    -c:v libx264 -profile:v main -pix_fmt yuv420p -preset slow -crf 31 -movflags +faststart (Join-Path $out "$id.mp4")
  if ($LASTEXITCODE) { "ERRO ffmpeg: $id"; $fail++ }
}
$files = Get-ChildItem $out -Filter *.mp4
"videos=$($files.Count) total=$([math]::Round(($files | Measure-Object Length -Sum).Sum / 1MB, 1)) MB falhas=$fail"
