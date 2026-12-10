#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$log = Join-Path $root 'infra/mqtt/local/lan-setup.log'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null
Start-Transcript -Path $log -Force
try {
    if (!(Get-NetIPAddress -AddressFamily IPv4 | Where-Object IPAddress -eq '192.168.0.97')) {
        throw 'Expected office IP 192.168.0.97 is not assigned. No changes applied.'
    }
    $block = @{
        Direction='Inbound'; Action='Block'; Protocol='TCP'; LocalAddress='192.168.0.97'; LocalPort=1883
        RemoteAddress=@('0.0.0.0-116.125.105.24','116.125.105.26-192.167.255.255','192.168.1.0-255.255.255.255'); Profile='Any'; Enabled='True'
    }
    $allow = @{
        Direction='Inbound'; Action='Allow'; Protocol='TCP'; LocalAddress='192.168.0.97'; LocalPort=1883
        RemoteAddress=@('192.168.0.0/24','116.125.105.25'); Profile='Private'; InterfaceAlias='Wi-Fi'; Enabled='True'
    }
    foreach ($entry in @(
        @{Name='ESS-MQTT-Block-Outside-LAN'; Settings=$block},
        @{Name='ESS-MQTT-Allow-Office-LAN'; Settings=$allow}
    )) {
        $settings = $entry.Settings
        if (Get-NetFirewallRule -Name $entry.Name -ErrorAction SilentlyContinue) {
            Set-NetFirewallRule -Name $entry.Name @settings
        } else {
            New-NetFirewallRule -Name $entry.Name -DisplayName $entry.Name @settings | Out-Null
        }
    }
    & docker compose -f "$root/infra/mqtt/compose.yaml" -f "$root/infra/mqtt/compose.lan.yaml" up -d
    if ($LASTEXITCODE -ne 0) { throw 'Docker startup failed; firewall rules remain in place.' }
    Write-Output 'LAN preparation complete. Router forwarding must remain disabled.'
} finally {
    Stop-Transcript
}
