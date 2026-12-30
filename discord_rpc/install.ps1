param(
  [string]$ExtensionId = ''
)

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$csPath = Join-Path $scriptDir 'soundlyrics_rpc.cs'
$localExe = Join-Path $scriptDir 'soundlyrics_rpc.exe'
$buildExe = $localExe

$needBuild = (-not (Test-Path $localExe)) -or ((Test-Path $csPath) -and ((Get-Item $csPath).LastWriteTime -gt (Get-Item $localExe).LastWriteTime))
if ($needBuild) {
  $csc = Get-ChildItem 'C:\Windows\Microsoft.NET\Framework64' -Filter 'csc.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
  if (-not $csc) {
    $csc = Get-ChildItem 'C:\Windows\Microsoft.NET\Framework' -Filter 'csc.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
  }
  if (-not $csc) {
    throw 'C# compiler (csc.exe) not found on this Windows system.'
  }
  try {
    & $csc /nologo /optimize+ /target:winexe /out:"$localExe" /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll "$csPath"
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $localExe)) {
      throw 'Failed to build soundlyrics_rpc.exe'
    }
    $buildExe = $localExe
  } catch {
    $buildExe = Join-Path $env:TEMP ('soundlyrics_rpc_install_' + [Guid]::NewGuid().ToString('N') + '.exe')
    & $csc /nologo /optimize+ /target:winexe /out:"$buildExe" /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll "$csPath"
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $buildExe)) {
      throw 'Failed to build soundlyrics_rpc.exe'
    }
  }
}

$argList = @('--install-from', "`"$buildExe`"")
if ($ExtensionId -and $ExtensionId.Trim()) {
  $argList += @('--ext-id', "`"$($ExtensionId.Trim())`"")
}

Write-Host 'Installing SoundLyrics Discord RPC into C:\Program Files\SoundLyrics...' -ForegroundColor Cyan
Start-Process -FilePath $buildExe -ArgumentList ($argList -join ' ') -Wait
