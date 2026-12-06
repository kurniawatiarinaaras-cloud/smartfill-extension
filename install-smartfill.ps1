<#
.SYNOPSIS
  Installer SmartFill Extension (Chrome & Microsoft Edge) untuk PC Windows baru.
#>
param(
  [string]$RepoOwner = "kurniawatiarinaaras-cloud",
  [string]$RepoName  = "smartfill-extension",
  [string]$Branch    = "main",
  [string]$Token     = $env:GITHUB_TOKEN,
  [ValidateSet("Auto", "Chrome", "Edge")]
  [string]$Browser   = "Auto"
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

$ScriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
$LocalManifest = Join-Path $ScriptDir "manifest.json"

New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null

if (Test-Path $LocalManifest) {
  Write-Host "[1/3] Menyalin file SmartFill dari folder lokal..." -ForegroundColor Yellow
  foreach ($f in $RequiredFiles) {
    $src = Join-Path $ScriptDir $f
    if (-not (Test-Path $src)) {
      throw "File wajib tidak ditemukan: $src"
    }
    Copy-Item -Path $src -Destination (Join-Path $InstallDir $f) -Force
  }
} else {
  Write-Host "[1/3] Mengunduh SmartFill dari GitHub ($RepoOwner/$RepoName)..." -ForegroundColor Yellow
  $TempDir = Join-Path $env:TEMP ("smartfill_dl_" + [Guid]::NewGuid().ToString("N").Substring(0, 8))
  $ZipPath = "$TempDir.zip"
  New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

  try {
    $ApiUrl = "https://api.github.com/repos/$RepoOwner/$RepoName/zipball/$Branch"
    $Headers = @{
      "User-Agent" = "SmartFill-Installer"
      "Accept"     = "application/vnd.github+json"
    }
    if ($Token) {
      $Headers["Authorization"] = "Bearer $Token"
    }

    try {
      Invoke-WebRequest -Uri $ApiUrl -Headers $Headers -OutFile $ZipPath -UseBasicParsing
    } catch {
      Write-Host ""
      Write-Host "Gagal mengunduh tanpa token (kemungkinan repository masih Private)." -ForegroundColor Red
      $PromptToken = Read-Host "Masukkan GitHub Personal Access Token (Read-only Contents) atau tekan Enter untuk batal"
      if (-not $PromptToken) { throw }
      $Headers["Authorization"] = "Bearer $($PromptToken.Trim())"
      Invoke-WebRequest -Uri $ApiUrl -Headers $Headers -OutFile $ZipPath -UseBasicParsing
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

Write-Host "[2/3] Menyalin lokasi folder ke Clipboard:" -ForegroundColor Green
Write-Host "      $InstallDir" -ForegroundColor White
Set-Clipboard -Value $InstallDir

# Cari executable Google Chrome & Microsoft Edge
$ChromeExe = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

$EdgeExe = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

$TargetBrowser = $Browser
if ($TargetBrowser -eq "Auto") {
  if ($ChromeExe -and $EdgeExe) {
    Write-Host ""
    Write-Host "Pilih browser tujuan:" -ForegroundColor Cyan
    Write-Host "  [1] Google Chrome"
    Write-Host "  [2] Microsoft Edge"
    $Choice = Read-Host "Masukkan pilihan (1/2, default 1)"
    $TargetBrowser = if ($Choice -eq "2") { "Edge" } else { "Chrome" }
  } elseif ($ChromeExe) {
    $TargetBrowser = "Chrome"
  } elseif ($EdgeExe) {
    $TargetBrowser = "Edge"
  }
}

Write-Host "[3/3] Membuka halaman ekstensi browser..." -ForegroundColor Yellow
if ($TargetBrowser -eq "Edge" -and $EdgeExe) {
  Start-Process -FilePath $EdgeExe -ArgumentList "edge://extensions"
} elseif ($ChromeExe) {
  Start-Process -FilePath $ChromeExe -ArgumentList "chrome://extensions"
} else {
  Write-Host "Chrome/Edge tidak ditemukan otomatis. Buka chrome://extensions atau edge://extensions secara manual." -ForegroundColor Red
}

Write-Host ""
Write-Host "LANGKAH TERAKHIR (3 DETIK):" -ForegroundColor Cyan
Write-Host "  1. Aktifkan 'Developer mode' / 'Mode pengembang' (di kanan atas / kiri bawah)"
Write-Host "  2. Klik 'Load unpacked' / 'Muat yang dibuka'"
Write-Host "  3. Tekan Ctrl+V (path sudah otomatis disalin) lalu tekan Enter"
Write-Host ""
