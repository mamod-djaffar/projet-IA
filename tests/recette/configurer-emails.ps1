$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$envFile = Join-Path $root '.env.local'
$origin = 'http://localhost:3000'

git -C $root check-ignore -q -- .env.local
if ($LASTEXITCODE -ne 0) { throw '.env.local doit etre ignore par Git avant toute saisie.' }
if (-not (Test-Path -LiteralPath $envFile -PathType Leaf)) { throw '.env.local est introuvable.' }
if ((Get-Item -LiteralPath $envFile).Attributes -band [IO.FileAttributes]::ReparsePoint) {
    throw '.env.local doit etre un fichier local ordinaire.'
}
$original = [IO.File]::ReadAllText($envFile)
$settingsJson = node -e @'
try {
  const env = require('node:util').parseEnv(require('node:fs').readFileSync(process.argv[1], 'utf8'));
  const url = new URL(env.NOVA_INTERNAL_DATABASE_URL);
  if (!/^postgres(ql)?:$/.test(url.protocol) || !/^nova_internal_web(?:\.[a-z0-9]+)?$/i.test(url.username) ||
      url.searchParams.get('sslmode') !== 'verify-full' || !url.searchParams.get('sslrootcert') || url.hash) process.exit(1);
  const secret = () => require('node:crypto').randomBytes(32).toString('hex');
  process.stdout.write(JSON.stringify({
    user: url.username.replace(/^nova_internal_web/, 'nova_confirmation_web'),
    scheme: url.protocol,
    destination: url.host + url.pathname + url.search,
    workerSecret: /^[A-Za-z0-9_-]{32,}$/.test(env.NOVA_CONFIRMATION_WORKER_SECRET ?? '') ? env.NOVA_CONFIRMATION_WORKER_SECRET : secret(),
    linkSecret: /^[a-f0-9]{64}$/i.test(env.NOVA_AUTH_LINK_SECRET ?? '') ? env.NOVA_AUTH_LINK_SECRET : secret(),
  }));
} catch { process.exit(1); }
'@ $envFile
if ($LASTEXITCODE -ne 0) { throw 'Verifiez la connexion interne existante, son compte et le certificat SSL.' }
$settings = $settingsJson | ConvertFrom-Json

function Read-Masked([string]$prompt) {
    $secure = Read-Host $prompt -AsSecureString
    try {
        if ($secure.Length -eq 0) { throw 'Une valeur est requise.' }
        return [Net.NetworkCredential]::new('', $secure).Password
    } finally { $secure.Dispose() }
}

$project = (Read-Host 'ID du projet Scaleway TEM (UUID)').Trim()
if ($project -notmatch '^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$') { throw 'ID du projet Scaleway invalide.' }
$recipient = (Read-Host 'Boite de recette sous votre controle').Trim()
if ($recipient -notmatch '^[A-Za-z0-9.!%+_=-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$' -or $recipient.Length -gt 254) {
    throw 'Adresse de recette invalide.'
}

$databasePassword = Read-Masked 'Mot de passe PostgreSQL de nova_confirmation_web'
$temKey = Read-Masked 'Cle secrete Scaleway TEM pour API Create et Email ReadOnly'
$authKey = Read-Masked 'Cle serveur privee Supabase (sb_secret_... ou service_role)'
if ($temKey -notmatch '^[A-Za-z0-9_-]+$' -or $authKey -cnotmatch '^(?:sb_secret_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$') {
    throw 'Verifiez le format des deux cles privees.'
}

$encoded = [Uri]::EscapeDataString($databasePassword)
$changes = [ordered]@{
    NOVA_CONFIRMATION_DATABASE_URL = "$($settings.scheme)//$($settings.user):$encoded@$($settings.destination)"
    NOVA_EMAIL_ENABLED = '1'
    NOVA_EMAIL_MODE = 'recette'
    NOVA_EMAIL_TEST_RECIPIENT = $recipient
    NOVA_CONFIRMATION_WORKER_SECRET = $settings.workerSecret
    NOVA_TEM_SECRET_KEY = $temKey
    NOVA_TEM_PROJECT_ID = $project
    NOVA_TEM_SENDER = 'notifications@mail.nova.pharmaciearago.com'
    NOVA_AUTH_EMAIL_ENABLED = '1'
    NOVA_AUTH_SITE_URL = $origin
    NOVA_AUTH_ADMIN_SECRET_KEY = $authKey
    NOVA_AUTH_LINK_SECRET = $settings.linkSecret
}

$newline = if ($original.Contains("`r`n")) { "`r`n" } else { "`n" }
$edited = $original
foreach ($key in $changes.Keys) {
    $matching = [Regex]::new('(?m)^[ \t]*(?:export[ \t]+)?' + $key + '[ \t]*=[^\r\n]*')
    if ($matching.Matches($edited).Count -gt 1) { throw "Parametre duplique dans .env.local : $key" }
    $value = $changes[$key]
    if ($value -match '["\r\n]') { throw "Format inattendu pour le parametre : $key" }
    $line = $key + '="' + $value + '"'
    if ($matching.IsMatch($edited)) {
        $edited = $matching.Replace($edited, [Text.RegularExpressions.MatchEvaluator]{ param($match) $line }, 1)
    } else {
        if ($edited.Length -gt 0 -and -not $edited.EndsWith("`n")) { $edited += $newline }
        $edited += $line + $newline
    }
}

if ([IO.File]::ReadAllText($envFile) -cne $original) { throw '.env.local a change pendant la saisie. Relancez le script.' }
$temporary = Join-Path $root ('.env.local.nova-' + [Guid]::NewGuid().ToString('N'))
try {
    [IO.File]::WriteAllText($temporary, $edited, [Text.UTF8Encoding]::new($false))
    [IO.File]::Replace($temporary, $envFile, [NullString]::Value)
} finally {
    if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary }
}
Write-Host '.env.local configure en mode recette et ignore par Git. Aucun secret affiche.'
