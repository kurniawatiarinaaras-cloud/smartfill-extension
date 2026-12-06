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

$HasLocalFolder = [bool]$PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot "manifest.json"))

New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null

if ($HasLocalFolder) {
  Write-Host "[1/3] Menyalin file SmartFill dari folder lokal..." -ForegroundColor Yellow
  foreach ($f in $RequiredFiles) {
    $src = Join-Path $PSScriptRoot $f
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

Write-Host "[3/4] Membuka halaman ekstensi browser..." -ForegroundColor Yellow
$TargetProcName = if ($TargetBrowser -eq "Edge") { "msedge" } else { "chrome" }
if ($TargetBrowser -eq "Edge" -and $EdgeExe) {
  Start-Process -FilePath $EdgeExe -ArgumentList "edge://extensions"
} elseif ($ChromeExe) {
  Start-Process -FilePath $ChromeExe -ArgumentList "chrome://extensions"
} else {
  Write-Host "Chrome/Edge tidak ditemukan otomatis. Buka chrome://extensions atau edge://extensions secara manual." -ForegroundColor Red
  exit 1
}

function Invoke-BrowserExtensionAutoLoad {
  param(
    [string]$ProcessName,
    [string]$ExtensionPath
  )

  Add-Type -AssemblyName UIAutomationClient
  Add-Type -AssemblyName UIAutomationTypes
  Add-Type -AssemblyName System.Windows.Forms

  if (-not ("SmartFill.Win32" -as [type])) {
    Add-Type -Namespace "SmartFill" -Name "Win32" -MemberDefinition @"
      [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
      [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
"@
  }

  $loadPattern = '^(load\s*unpacked|muat\s*(yang\s*dibuka|ekstensi.*))$'
  $devPattern  = '^(developer\s*mode|mode\s*pengembang)$'

  function Find-ElementByPattern {
    param(
      [System.Windows.Automation.AutomationElement]$Root,
      [string]$NameRegex,
      [System.Windows.Automation.ControlType[]]$ControlTypes = @()
    )
    if (-not $Root) { return $null }
    try {
      $all = $Root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
      foreach ($el in $all) {
        try {
          if ($ControlTypes.Count -gt 0 -and ($ControlTypes -notcontains $el.Current.ControlType)) {
            continue
          }
          $name = $el.Current.Name
          if ($name -and $name -match $NameRegex) {
            return $el
          }
        } catch {}
      }
    } catch {}
    return $null
  }

  function Invoke-AutomationClick {
    param([System.Windows.Automation.AutomationElement]$El)
    $tp = $null
    if ($El.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern, [ref]$tp)) {
      $tp.Toggle()
      return $true
    }
    $ip = $null
    if ($El.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$ip)) {
      $ip.Invoke()
      return $true
    }
    $El.SetFocus()
    Start-Sleep -Milliseconds 100
    [System.Windows.Forms.SendKeys]::SendWait(" ")
    return $true
  }

  # 1. Tunggu jendela browser & aktifkan UI Automation tree
  $winEl = $null
  $deadline = (Get-Date).AddSeconds(8)
  while ((Get-Date) -lt $deadline) {
    $procs = Get-Process -Name $ProcessName -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero }
    $targetProc = ($procs | Where-Object { $_.MainWindowTitle -match 'extensions|ekstensi' } | Select-Object -First 1)
    if (-not $targetProc) { $targetProc = $procs | Select-Object -First 1 }

    if ($targetProc) {
      [SmartFill.Win32]::ShowWindow($targetProc.MainWindowHandle, 9) | Out-Null
      [SmartFill.Win32]::SetForegroundWindow($targetProc.MainWindowHandle) | Out-Null
      try {
        $winEl = [System.Windows.Automation.AutomationElement]::FromHandle($targetProc.MainWindowHandle)
        if ($winEl) {
          $probe = Find-ElementByPattern -Root $winEl -NameRegex "$devPattern|$loadPattern"
          if ($probe) { break }
        }
      } catch {}
    }
    Start-Sleep -Milliseconds 350
  }

  if (-not $winEl) { return $false }

  # 2. Pastikan Developer mode / Mode pengembang aktif
  $loadBtn = Find-ElementByPattern -Root $winEl -NameRegex $loadPattern -ControlTypes @([System.Windows.Automation.ControlType]::Button)
  if (-not $loadBtn -or -not $loadBtn.Current.IsEnabled) {
    $devEl = Find-ElementByPattern -Root $winEl -NameRegex $devPattern
    if ($devEl) {
      $tp = $null
      if ($devEl.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern, [ref]$tp)) {
        if ($tp.Current.ToggleState -eq [System.Windows.Automation.ToggleState]::Off) {
          Write-Host "      Mengaktifkan Developer mode..." -ForegroundColor Gray
          $tp.Toggle()
          Start-Sleep -Milliseconds 500
        }
      } elseif (-not $loadBtn) {
        Write-Host "      Mengaktifkan Developer mode..." -ForegroundColor Gray
        Invoke-AutomationClick -El $devEl | Out-Null
        Start-Sleep -Milliseconds 500
      }
    }
  }

  # 3. Cari & klik tombol Load unpacked / Muat yang dibuka
  $loadBtn = $null
  $btnDeadline = (Get-Date).AddSeconds(4)
  while ((Get-Date) -lt $btnDeadline) {
    $cand = Find-ElementByPattern -Root $winEl -NameRegex $loadPattern -ControlTypes @([System.Windows.Automation.ControlType]::Button)
    if ($cand -and $cand.Current.IsEnabled) {
      $loadBtn = $cand
      break
    }
    Start-Sleep -Milliseconds 250
  }

  if (-not $loadBtn) { return $false }

  Write-Host "      Mengklik Load unpacked..." -ForegroundColor Gray
  Invoke-AutomationClick -El $loadBtn | Out-Null

  # 4. Tunggu dialog Select Folder (#32770) milik browser, paste Ctrl+V -> Enter
  $dialogEl = $null
  $dlgDeadline = (Get-Date).AddSeconds(6)
  while ((Get-Date) -lt $dlgDeadline) {
    $procIds = @(Get-Process -Name $ProcessName -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id)
    $children = [System.Windows.Automation.AutomationElement]::RootElement.FindAll(
      [System.Windows.Automation.TreeScope]::Children,
      [System.Windows.Automation.Condition]::TrueCondition
    )
    foreach ($child in $children) {
      try {
        if ($child.Current.ClassName -eq "#32770" -and ($procIds -contains $child.Current.ProcessId)) {
          $dialogEl = $child
          break
        }
      } catch {}
    }
    if ($dialogEl) { break }

    # Cek juga sebagai descendant langsung dari jendela browser
    $descDialogs = $winEl.FindAll(
      [System.Windows.Automation.TreeScope]::Children,
      (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ClassNameProperty, "#32770"))
    )
    if ($descDialogs.Count -gt 0) {
      $dialogEl = $descDialogs[0]
      break
    }
    Start-Sleep -Milliseconds 250
  }

  if (-not $dialogEl) { return $false }

  $dlgHwnd = [IntPtr]$dialogEl.Current.NativeWindowHandle
  if ($dlgHwnd -ne [IntPtr]::Zero) {
    [SmartFill.Win32]::SetForegroundWindow($dlgHwnd) | Out-Null
  }
  Start-Sleep -Milliseconds 200

  # Cari kotak input Folder: (AutomationId 1152) pada Windows Folder Picker
  $folderEdit = $null
  $edits = $dialogEl.FindAll(
    [System.Windows.Automation.TreeScope]::Descendants,
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit))
  )
  foreach ($ed in $edits) {
    try {
      if ($ed.Current.AutomationId -eq "1152") { $folderEdit = $ed; break }
    } catch {}
  }
  if (-not $folderEdit) {
    foreach ($ed in $edits) {
      try {
        if ($ed.Current.Name -match 'folder|file\s*name|nama' -and $ed.Current.IsEnabled) { $folderEdit = $ed }
      } catch {}
    }
  }
  if (-not $folderEdit -and $edits.Count -gt 0) {
    $folderEdit = $edits[$edits.Count - 1]
  }
  if (-not $folderEdit) { return $false }

  Set-Clipboard -Value $ExtensionPath
  $folderEdit.SetFocus()
  Start-Sleep -Milliseconds 150
  [System.Windows.Forms.SendKeys]::SendWait("^a^v")
  Start-Sleep -Milliseconds 200
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Milliseconds 450

  # Jika dialog masih terbuka (mis. perlu klik tombol Select Folder sekali lagi), klik tombol OK/Select Folder (ID 1)
  try {
    $stillOpen = [System.Windows.Automation.AutomationElement]::FromHandle($dlgHwnd)
    if ($stillOpen) {
      $btns = $stillOpen.FindAll(
        [System.Windows.Automation.TreeScope]::Descendants,
        (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, "1"))
      )
      if ($btns.Count -gt 0) {
        Invoke-AutomationClick -El $btns[0] | Out-Null
      }
    }
  } catch {}

  return $true
}

Write-Host "[4/4] Mengotomatiskan Developer mode & Load unpacked..." -ForegroundColor Yellow
$autoOk = $false
try {
  $autoOk = Invoke-BrowserExtensionAutoLoad -ProcessName $TargetProcName -ExtensionPath $InstallDir
} catch {
  $autoOk = $false
}

Write-Host ""
if ($autoOk) {
  Write-Host "SELESAI! SmartFill V2.5 berhasil dipasang ke $TargetBrowser." -ForegroundColor Green
} else {
  Write-Host "Otomatisasi UI tidak dapat menjangkau elemen halaman ekstensi di PC ini." -ForegroundColor Yellow
  Write-Host "Selesaikan 3 langkah cepat ini secara manual:" -ForegroundColor Cyan
  Write-Host "  1. Aktifkan 'Developer mode' / 'Mode pengembang'"
  Write-Host "  2. Klik 'Load unpacked' / 'Muat yang dibuka'"
  Write-Host "  3. Tekan Ctrl+V (path sudah disalin di clipboard) lalu tekan Enter"
}
Write-Host ""
