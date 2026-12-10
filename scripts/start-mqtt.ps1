$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
# Anonymous broker. Never regenerate credentials or override the user's .env.
& docker compose -f "$root/infra/mqtt/compose.yaml" up -d --force-recreate
if ($LASTEXITCODE -ne 0) { throw 'Broker startup failed. Start Docker Desktop first.' }
Write-Output 'Anonymous MQTT on loopback only. For office/partner access use prepare-mqtt-lan.ps1 as administrator.'
