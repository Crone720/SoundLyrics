param(
  [string]$ExtensionId = ''
)

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$csPath = Join-Path $scriptDir 'soundlyrics_rpc.cs'
$exePath = Join-Path $scriptDir 'soundlyrics_rpc.exe'
$hostName = 'com.crone720.soundlyrics_rpc'
$manifestPath = Join-Path $scriptDir ($hostName + '.json')

if (-not (Test-Path $exePath) -or ((Get-Item $csPath).LastWriteTime -gt (Get-Item $exePath).LastWriteTime)) {
  $csc = Get-ChildItem 'C:\Windows\Microsoft.NET\Framework64' -Filter 'csc.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
  if (-not $csc) {
    $csc = Get-ChildItem 'C:\Windows\Microsoft.NET\Framework' -Filter 'csc.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
  }
  if (-not $csc) {
    throw 'C# compiler (csc.exe) not found on this Windows system.'
  }
  & $csc /nologo /optimize+ /target:winexe /out:"$exePath" /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll "$csPath"
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $exePath)) {
    throw 'Failed to build soundlyrics_rpc.exe'
  }
}

$foundIds = New-Object 'System.Collections.Generic.HashSet[string]'
if ($ExtensionId -and $ExtensionId.Trim()) {
  [void]$foundIds.Add($ExtensionId.Trim())
}

$userDataRoots = @(
  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\User Data'),
  (Join-Path $env:LOCALAPPDATA 'Microsoft\Edge\User Data'),
  (Join-Path $env:LOCALAPPDATA 'BraveSoftware\Brave-Browser\User Data')
)

foreach ($root in $userDataRoots) {
  if (-not (Test-Path $root)) { continue }
  $prefFiles = Get-ChildItem -Path $root -Directory -ErrorAction SilentlyContinue | ForEach-Object {
    @(
      (Join-Path $_.FullName 'Preferences'),
      (Join-Path $_.FullName 'Secure Preferences')
    )
  }
  foreach ($pf in $prefFiles) {
    if (-not (Test-Path $pf)) { continue }
    try {
      $raw = Get-Content -Path $pf -Raw -Encoding UTF8
      if ($raw -notmatch 'SoundLyrics') { continue }
      $json = $raw | ConvertFrom-Json
      $settings = $json.extensions.settings
      if ($null -eq $settings) { continue }
      foreach ($prop in $settings.PSObject.Properties) {
        $ext = $prop.Value
        $extName = $ext.manifest.name
        $extPath = $ext.path
        if (($extName -and $extName -like '*SoundLyrics*') -or ($extPath -and $extPath -like '*SoundLyrics*')) {
          [void]$foundIds.Add($prop.Name)
        }
      }
    } catch {
    }
  }
}

if ($foundIds.Count -eq 0) {
  $manual = Read-Host 'Enter SoundLyrics Extension ID (from chrome://extensions)'
  if ($manual -and $manual.Trim()) {
    [void]$foundIds.Add($manual.Trim())
  }
}

if ($foundIds.Count -eq 0) {
  Write-Host 'Extension ID not found. Load the extension in Chrome/Edge first and run install.bat again.' -ForegroundColor Yellow
  exit 1
}

$origins = @($foundIds | ForEach-Object { "chrome-extension://$_/" })
$manifestObj = [ordered]@{
  name = $hostName
  description = 'SoundLyrics Discord Rich Presence Bridge'
  path = $exePath
  type = 'stdio'
  allowed_origins = $origins
}
$manifestJson = $manifestObj | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText($manifestPath, $manifestJson, (New-Object System.Text.UTF8Encoding($false)))

$regKeys = @(
  "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$hostName",
  "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$hostName",
  "HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\$hostName"
)
foreach ($rk in $regKeys) {
  New-Item -Path $rk -Force | Out-Null
  Set-ItemProperty -Path $rk -Name '(default)' -Value $manifestPath
}

$runKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
New-Item -Path $runKey -Force | Out-Null
Set-ItemProperty -Path $runKey -Name 'SoundLyricsRPC' -Value "`"$exePath`" --startup"

Start-Process -FilePath $exePath -ArgumentList '--startup' -WindowStyle Hidden -ErrorAction SilentlyContinue

Write-Host 'SoundLyrics Discord RPC installed!' -ForegroundColor Green
Write-Host "Host executable: $exePath"
Write-Host ("Allowed Extension IDs: " + ($foundIds -join ', '))
