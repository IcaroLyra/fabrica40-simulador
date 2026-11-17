# Sobe o simulador para jogar pelo hotspot do celular (sem internet).
# Uso: npm run hotspot
$ErrorActionPreference = "Stop"
$porta = 5173

# Adaptadores virtuais (VM, WSL, VPN...) nunca servem para os convidados.
$virtual = "Virtual|vEthernet|VMware|VirtualBox|Hyper-V|TAP|TUN|WireGuard|Loopback|Bluetooth|WSL|Docker|Tailscale|ZeroTier"

$candidatos = @()
foreach ($a in (Get-NetAdapter | Where-Object { $_.Status -eq "Up" })) {
  # Hotspot do proprio Windows aparece como "Local Area Connection*" (adaptador virtual do Wi-Fi Direct).
  $ehHotspotDoNotebook = $a.InterfaceDescription -match "Wi-Fi Direct Virtual" -or $a.Name -match "Local Area Connection\*|Conex.o Local\*"
  if (($a.InterfaceDescription -match $virtual -or $a.Name -match $virtual) -and -not $ehHotspotDoNotebook) { continue }
  $ip = Get-NetIPAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike "169.254.*" -and $_.IPAddress -ne "127.0.0.1" } | Select-Object -First 1
  if (-not $ip) { continue }
  $candidatos += [pscustomobject]@{
    Nome = $a.Name
    IP   = $ip.IPAddress
    Tipo = if ($ehHotspotDoNotebook) { "hotspot criado por este notebook" } else { "rede a que o notebook esta conectado" }
  }
}

if ($candidatos.Count -eq 0) {
  Write-Host ""
  Write-Host "Nao achei o IP do notebook. Conecte o notebook no hotspot do celular e tente de novo." -ForegroundColor Red
  exit 1
}

if ($candidatos.Count -eq 1) {
  $escolhido = $candidatos[0]
} else {
  Write-Host ""
  Write-Host "Mais de uma rede encontrada. Qual os convidados vao usar?" -ForegroundColor Yellow
  for ($i = 0; $i -lt $candidatos.Count; $i++) {
    Write-Host ("  [{0}] {1}  -  {2}  ({3})" -f ($i + 1), $candidatos[$i].IP, $candidatos[$i].Nome, $candidatos[$i].Tipo)
  }
  $n = 0
  while ($n -lt 1 -or $n -gt $candidatos.Count) {
    $resp = Read-Host "Digite o numero"
    [void][int]::TryParse($resp, [ref]$n)
  }
  $escolhido = $candidatos[$n - 1]
}

$ip = $escolhido.IP
$origem = "http://${ip}:${porta}"
$painel = "$origem/sala"

# Faz o link e o QR Code usarem este IP, mesmo que exista PUBLIC_APP_URL antigo no .env.local.
$env:PUBLIC_APP_URL = $origem

Write-Host ""
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host " Fabrica 4.0 - modo hotspot" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host " Rede: $($escolhido.Nome)   IP: $ip"
Write-Host " Painel: $painel"
Write-Host ""
Write-Host " Se os celulares nao abrirem: permita o Node no Firewall (Rede privada)."
Write-Host " Para parar: Ctrl+C"
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

# Abre o painel pelo IP (nao por localhost).
Start-Job -ArgumentList $painel -ScriptBlock { param($u) Start-Sleep -Seconds 6; Start-Process $u } | Out-Null

npm run dev -- --host --port $porta --strictPort
