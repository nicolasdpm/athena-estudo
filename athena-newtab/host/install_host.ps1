param(
  [string]$ExtensionId = ""
)

$ErrorActionPreference = "Stop"
$HostDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ManifestPath = Join-Path $HostDir "com.athena.yt_downloader.json"
$BatPath = Join-Path $HostDir "yt_host.bat"

$origins = @()
if (Test-Path -LiteralPath $ManifestPath) {
  try {
    $existing = Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($existing.allowed_origins) {
      $origins = @($existing.allowed_origins)
    }
  } catch {
    $origins = @()
  }
}

if (-not $ExtensionId -and $origins.Count -eq 0) {
  $ExtensionId = (Read-Host "Cole o ID da extensao Athena Estudo exibido em chrome://extensions").Trim()
}

if ($ExtensionId) {
  $cleanId = $ExtensionId.Trim()
  $origin = "chrome-extension://$cleanId/"
  if ($origins -notcontains $origin) {
    $origins = @($origin) + $origins
  }
}

if ($origins.Count -eq 0) {
  throw "Informe o ID da extensao com -ExtensionId <ID>."
}

$manifestObj = [ordered]@{
  name = "com.athena.yt_downloader"
  description = "Athena Estudo — Host local (YouTube MP4/MP3 + MiKTeX LaTeX)"
  path = $BatPath
  type = "stdio"
  allowed_origins = $origins
}

$jsonText = $manifestObj | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText($ManifestPath, $jsonText, [System.Text.UTF8Encoding]::new($false))

$RegPaths = @(
  "HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.athena.yt_downloader",
  "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\com.athena.yt_downloader",
  "HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\com.athena.yt_downloader"
)

foreach ($rp in $RegPaths) {
  New-Item -Path $rp -Force | Out-Null
  Set-Item -Path $rp -Value $ManifestPath
}

Write-Output "Host local Athena Estudo registrado em: $ManifestPath"
