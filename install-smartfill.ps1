<#
.SYNOPSIS
  Installer SmartFill Extension (Chrome & Microsoft Edge) untuk PC Windows baru.
#>
param(
  [string]$RepoOwner = "kurniawatiarinaaras-cloud",
  [string]$RepoName  = "smartfill-extension",
  [string]$Branch    = "main",
  [string]$Token     = $env:GITHUB_TOKEN
)

$ErrorActionPreference = "Stop"

$InstallDir = Join-Path $env:LOCALAPPDATA "SmartFillExtension"
$RequiredFiles = @(
  "manifest.json",
  "background.js",
  "popup.html",
  "popup.js",
  "content.js",
  "berkas-content.js",
  "berkas-content.css",
  "icon128.png",
  "ig-qr.png"
)

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   SmartFill V2.5 - Extension Installer   " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

$HasLocalFolder = [bool]$PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot "manifest.json"))

New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null

if ($HasLocalFolder) {
  Write-Host "[1/2] Menyalin file SmartFill dari folder lokal..." -ForegroundColor Yellow
  foreach ($f in $RequiredFiles) {
    $src = Join-Path $PSScriptRoot $f
    if (-not (Test-Path $src)) {
      throw "File wajib tidak ditemukan: $src"
    }
    Copy-Item -Path $src -Destination (Join-Path $InstallDir $f) -Force
  }
} else {
  Write-Host "[1/2] Mengunduh SmartFill dari GitHub ($RepoOwner/$RepoName)..." -ForegroundColor Yellow
  $TempDir = Join-Path $env:TEMP ("smartfill_dl_" + [Guid]::NewGuid().ToString("N").Substring(0, 8))
  $ZipPath = "$TempDir.zip"
  New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

  try {
    if ($Token) {
      $ApiUrl = "https://api.github.com/repos/$RepoOwner/$RepoName/zipball/$Branch"
      $Headers = @{
        "User-Agent"    = "SmartFill-Installer"
        "Accept"        = "application/vnd.github+json"
        "Authorization" = "Bearer $Token"
      }
      Invoke-WebRequest -Uri $ApiUrl -Headers $Headers -OutFile $ZipPath -UseBasicParsing
    } else {
      $ArchiveUrl = "https://github.com/$RepoOwner/$RepoName/archive/refs/heads/$Branch.zip"
      Invoke-WebRequest -Uri $ArchiveUrl -Headers @{ "User-Agent" = "SmartFill-Installer" } -OutFile $ZipPath -UseBasicParsing
    }

    Expand-Archive -Path $ZipPath -DestinationPath $TempDir -Force
    $ExtractedRoot = Get-ChildItem -Path $TempDir -Directory | Select-Object -First 1
    if (-not $ExtractedRoot) { throw "Hasil ekstrak ZIP kosong." }

    foreach ($f in $RequiredFiles) {
      $src = Join-Path $ExtractedRoot.FullName $f
      if (-not (Test-Path $src)) {
        throw "File wajib tidak ditemukan di repository: $f"
      }
      Copy-Item -Path $src -Destination (Join-Path $InstallDir $f) -Force
    }
  } finally {
    Remove-Item -Path $ZipPath -Force -ErrorAction SilentlyContinue
    Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue
  }
}

Write-Host "[2/2] Menyalin lokasi folder ke Clipboard:" -ForegroundColor Green
Write-Host "      $InstallDir" -ForegroundColor White
Set-Clipboard -Value $InstallDir

Write-Host ""
Write-Host "Selesai! Semua file SmartFill siap di: $InstallDir" -ForegroundColor Cyan
Write-Host ""
