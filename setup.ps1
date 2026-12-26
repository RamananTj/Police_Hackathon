$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (Test-Path .env) { throw 'Existing .env left intact.' }
function New-PulseSecret {
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    return [BitConverter]::ToString($bytes).Replace('-','')
}
@("DB_PASSWORD=$(New-PulseSecret)", "JWT_KEY=$(New-PulseSecret)", "ADMIN_PASSWORD=Pp9!$(New-PulseSecret)") | Set-Content .env -Encoding ascii
