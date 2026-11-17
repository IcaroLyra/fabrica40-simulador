# Sobe o simulador para jogar pelo hotspot do celular (sem internet).
# Uso: npm run hotspot
$ErrorActionPreference = "Stop"
$porta = 5173

$ips = Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike "169.254.*" -and $_.IPAddress -ne "127.0.0.1" -and $_.PrefixOrigin -ne "WellKnown" }
$wifi = $ips | Where-Object { $_.InterfaceAlias -match "Wi-?Fi|Wireless|WLAN" } | Select-Object -First 1
$escolhido = if ($wifi) { $wifi } else { $ips | Select-Object -First 1 }

if (-not $escolhido) {
  Write-Host ""
  Write-Host "Nao achei o IP do notebook. Conecte o notebook no hotspot do celular e tente de novo." -ForegroundColor Red
  exit 1
}

$ip = $escolhido.IPAddress
$painel = "http://${ip}:${porta}/sala"

Write-Host ""
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host " Fabrica 4.0 - modo hotspot" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host " Rede: $($escolhido.InterfaceAlias)   IP: $ip"
Write-Host " Painel: $painel"
Write-Host ""
Write-Host " Se os celulares nao abrirem: permita o Node no Firewall (Rede privada)."
Write-Host " Para parar: Ctrl+C"
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

# Abre o painel pelo IP (nao por localhost) para o QR Code sair correto.
Start-Job -ArgumentList $painel -ScriptBlock { param($u) Start-Sleep -Seconds 6; Start-Process $u } | Out-Null

npm run dev -- --host --port $porta --strictPort
