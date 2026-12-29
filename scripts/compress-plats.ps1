# Compresse et redimensionne les photos JPG de public/images/plats/ (max 960 px, qualite 78)
# Compatible Windows PowerShell 5.1 sans aucun logiciel externe.

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$platsDir = Resolve-Path (Join-Path $PSScriptRoot '..\public\images\plats')
$maxDim = 960
$jpegQuality = [long]78
$skipThresholdBytes = 180 * 1024

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' } |
  Select-Object -First 1

if (-not $jpegCodec) {
  throw 'Codec JPEG introuvable dans System.Drawing.'
}

$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
  [System.Drawing.Imaging.Encoder]::Quality,
  $jpegQuality
)

$files = Get-ChildItem -Path $platsDir -File |
  Where-Object { $_.Extension -match '^\.(jpg|jpeg)$' -and $_.Name -notlike '*.tmp.jpg' } |
  Sort-Object Name

$beforeTotal = [long]0
$afterTotal = [long]0
$compressedCount = 0

foreach ($file in $files) {
  $before = $file.Length
  $beforeTotal += $before
  $tmpPath = "$($file.FullName).tmp.jpg"
  $img = $null
  $bmp = $null
  $g = $null

  try {
    $img = [System.Drawing.Image]::FromFile($file.FullName)
    $origW = $img.Width
    $origH = $img.Height

    if ($origW -le $maxDim -and $origH -le $maxDim -and $before -le $skipThresholdBytes) {
      $afterTotal += $before
      Write-Host ("  [ok]   {0} ({1} Ko - deja legere)" -f $file.Name, [math]::Round($before / 1KB))
      continue
    }

    $scale = [math]::Min(1.0, [math]::Min($maxDim / [double]$origW, $maxDim / [double]$origH))
    $newW = [math]::Max(1, [int][math]::Round($origW * $scale))
    $newH = [math]::Max(1, [int][math]::Round($origH * $scale))

    $bmp = New-Object System.Drawing.Bitmap($newW, $newH, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.DrawImage($img, 0, 0, $newW, $newH)

    $bmp.Save($tmpPath, $jpegCodec, $encoderParams)
  } finally {
    if ($g) { $g.Dispose() }
    if ($bmp) { $bmp.Dispose() }
    if ($img) { $img.Dispose() }
  }

  if (Test-Path $tmpPath) {
    $after = (Get-Item $tmpPath).Length
    if ($after -lt $before) {
      Move-Item -Force -Path $tmpPath -Destination $file.FullName
      $afterTotal += $after
      $compressedCount++
      Write-Host ("  [opt]  {0} : {1} Ko -> {2} Ko ({3}x{4})" -f $file.Name, [math]::Round($before / 1KB), [math]::Round($after / 1KB), $newW, $newH)
    } else {
      Remove-Item -Force -Path $tmpPath
      $afterTotal += $before
      Write-Host ("  [keep] {0} ({1} Ko)" -f $file.Name, [math]::Round($before / 1KB))
    }
  } else {
    $afterTotal += $before
  }
}

$beforeMb = [math]::Round($beforeTotal / 1MB, 2)
$afterMb = [math]::Round($afterTotal / 1MB, 2)
$savedPct = if ($beforeTotal -gt 0) { [math]::Round((1 - ($afterTotal / $beforeTotal)) * 100, 1) } else { 0 }

Write-Host ""
Write-Host ("Termine : {0} image(s) optimisee(s) | Avant : {1} Mo -> Apres : {2} Mo (-{3} %)" -f $compressedCount, $beforeMb, $afterMb, $savedPct)
