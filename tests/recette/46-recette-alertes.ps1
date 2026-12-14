$ErrorActionPreference = 'Stop'
$novaPreviousUrl = $env:NOVA_RECETTE_HEALTHCHECKS_URL
$novaPreviousTrace = $env:NOVA_RECETTE_ALERTES_TRACE
$novaLock = $null
$novaLocked = $false
$novaTrace = Join-Path $env:TEMP ('nova-recette-alertes-' + [Guid]::NewGuid().ToString('N') + '.log')
$novaPhase = 'powershell.preparation'

function Write-NovaRecettePhase([string]$Phase) {
    $novaRecord = @{ utc = [DateTime]::UtcNow.ToString('o'); phase = $Phase } | ConvertTo-Json -Compress
    [IO.File]::AppendAllText($novaTrace, $novaRecord + [Environment]::NewLine)
}

try {
    Write-NovaRecettePhase $novaPhase
    $novaProject = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
    $novaNode = (Get-Command node.exe -ErrorAction Stop).Source
    $novaLock = [System.Threading.Mutex]::new($false, 'Local\NovaServices-Recette-Alertes')
    try { $novaLocked = $novaLock.WaitOne(0) }
    catch [System.Threading.AbandonedMutexException] { $novaLocked = $true }
    if (-not $novaLocked) { throw 'Une recette Healthchecks guidee est deja active dans cette session Windows.' }

    $novaModules = Join-Path $novaProject 'node_modules'
    if ($env:NOVA_RECETTE_PGLITE_MODULES) { $novaModules = $env:NOVA_RECETTE_PGLITE_MODULES }
    foreach ($novaPackage in '@electric-sql/pglite', '@electric-sql/pglite-socket') {
        if (-not (Test-Path -LiteralPath (Join-Path $novaModules "$novaPackage/package.json") -PathType Leaf)) {
            throw 'Outils de base jetable introuvables. Verifie NOVA_RECETTE_PGLITE_MODULES ou lance npm ci a la racine du projet.'
        }
    }

    $novaPhase = 'powershell.saisie'
    Write-NovaRecettePhase $novaPhase
    Write-Host 'Utilise exclusivement le controle Hobbyist dedie a la recette.'
    $novaMasked = Read-Host 'URL privee Healthchecks (saisie masquee)' -AsSecureString
    try {
        $env:NOVA_RECETTE_HEALTHCHECKS_URL = [System.Net.NetworkCredential]::new('', $novaMasked).Password.Trim()
    } finally { $novaMasked.Dispose() }
    if ($env:NOVA_RECETTE_HEALTHCHECKS_URL -cnotmatch '^https://hc-ping\.com/[0-9A-Fa-f]{8}-(?:[0-9A-Fa-f]{4}-){3}[0-9A-Fa-f]{12}/?$') {
        throw 'URL privee invalide. Saisis le lien UUID du controle, sans suffixe ni parametre.'
    }

    $novaPhase = 'powershell.banc'
    Write-NovaRecettePhase $novaPhase
    $env:NOVA_RECETTE_ALERTES_TRACE = $novaTrace
    Push-Location -LiteralPath $novaProject
    try {
        & $novaNode 'tests/recette/35-support-navigateur.mjs' '--sonde-echec-email' '--guide-healthchecks'
        $novaCode = $LASTEXITCODE
        if ($novaCode -ne 0) {
            throw "Recette interrompue ou non confirmee (code $novaCode)."
        }
    } finally { Pop-Location }
} catch {
    if (Test-Path -LiteralPath $novaTrace) {
        Write-NovaRecettePhase "$novaPhase.echec"
        Get-Content -LiteralPath $novaTrace -Tail 8
        Write-Host "Journal des phases : $novaTrace"
    }
    throw
} finally {
    $env:NOVA_RECETTE_HEALTHCHECKS_URL = $novaPreviousUrl
    $env:NOVA_RECETTE_ALERTES_TRACE = $novaPreviousTrace
    if ($novaLocked) { $novaLock.ReleaseMutex() }
    if ($novaLock) { $novaLock.Dispose() }
}
