param([switch]$Detail, [switch]$Traitement, [switch]$TraitementSeul, [switch]$RechercheSeule, [switch]$TraitementEtRecherche, [switch]$SuiviEmail, [switch]$Administration, [switch]$Accessibilite)

$ErrorActionPreference = 'Stop'
if (($RechercheSeule -or $TraitementEtRecherche) -and ($Detail -or $Traitement -or $TraitementSeul -or ($RechercheSeule -and $TraitementEtRecherche))) {
    throw 'Choisissez un seul mode de recette ciblée.'
}
if ($Administration -and ($Detail -or $Traitement -or $TraitementSeul -or $RechercheSeule -or $TraitementEtRecherche -or $SuiviEmail)) {
    throw 'Administration est une recette en lecture seule et doit être utilisée séparément.'
}
if ($Accessibilite -and ($Detail -or $Traitement -or $TraitementSeul -or $RechercheSeule -or $TraitementEtRecherche -or $SuiviEmail -or $Administration)) {
    throw 'La recette accessibilite doit etre executee seule.'
}
$targeted = $TraitementSeul -or $RechercheSeule -or $TraitementEtRecherche -or $Administration -or $Accessibilite
if ($SuiviEmail -and -not ($Traitement -or $TraitementSeul -or $TraitementEtRecherche)) {
    throw 'SuiviEmail nécessite un scénario de traitement et les deux migrations de confirmation.'
}

$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$nodePath = (Get-Command node.exe -ErrorAction Stop).Source
$startInfo = [System.Diagnostics.ProcessStartInfo]::new()
$startInfo.FileName = $nodePath
$startInfo.WorkingDirectory = $root
$startInfo.Arguments = '--test tests/recette/1314-navigateur.test.mjs'
$startInfo.UseShellExecute = $false

$accounts = [ordered]@{
    NOVA_RECETTE_ADMIN = 'administrateur fictif'
}
if (-not $RechercheSeule -and -not $Accessibilite) { $accounts['NOVA_RECETTE_COLLABORATEUR'] = 'collaborateur fictif actif' }
if (-not $targeted) { $accounts['NOVA_RECETTE_DESACTIVE'] = 'collaborateur fictif désactivé' }

try {
    foreach ($entry in $accounts.GetEnumerator()) {
        $secure = Read-Host "Mot de passe du $($entry.Value)" -AsSecureString
        try {
            if ($secure.Length -eq 0) { throw 'Le mot de passe fictif est requis.' }
            $startInfo.EnvironmentVariables[$entry.Key] = [System.Net.NetworkCredential]::new('', $secure).Password
        } finally {
            $secure.Dispose()
        }
    }
    if (-not $targeted -and $startInfo.EnvironmentVariables['NOVA_RECETTE_COLLABORATEUR'] -eq 'Invalide-recette-1314!') {
        throw 'Ce mot de passe est réservé au scénario volontairement invalide.'
    }
    $startInfo.EnvironmentVariables['NOVA_RECETTE_RUN'] = '1'
    $startInfo.EnvironmentVariables['NOVA_RECETTE_DETAIL'] = if (($Detail -or $Traitement) -and -not $TraitementSeul) { '1' } else { '0' }
    $startInfo.EnvironmentVariables['NOVA_RECETTE_TRAITEMENT'] = if ($Traitement -or $TraitementSeul -or $TraitementEtRecherche) { '1' } else { '0' }
    $startInfo.EnvironmentVariables['NOVA_RECETTE_TRAITEMENT_SEUL'] = if ($TraitementSeul -or $TraitementEtRecherche) { '1' } else { '0' }
    $startInfo.EnvironmentVariables['NOVA_RECETTE_RECHERCHE_SEULE'] = if ($RechercheSeule -or $TraitementEtRecherche) { '1' } else { '0' }
    $startInfo.EnvironmentVariables['NOVA_RECETTE_SUIVI_EMAIL'] = if ($SuiviEmail) { '1' } else { '0' }
    $startInfo.EnvironmentVariables['NOVA_RECETTE_ADMINISTRATION'] = if ($Administration) { '1' } else { '0' }
    $startInfo.EnvironmentVariables['NOVA_RECETTE_ACCESSIBILITE'] = if ($Accessibilite) { '1' } else { '0' }
    $startInfo.EnvironmentVariables.Remove('DEBUG')
    $startInfo.EnvironmentVariables.Remove('PWDEBUG')
    $runner = [System.Diagnostics.Process]::Start($startInfo)
    try { $runner.WaitForExit(); $status = $runner.ExitCode }
    finally { $runner.Dispose() }
} finally {
    foreach ($key in $accounts.Keys) { $startInfo.EnvironmentVariables.Remove($key) }
    $startInfo.EnvironmentVariables.Remove('NOVA_RECETTE_RUN')
    $startInfo.EnvironmentVariables.Remove('NOVA_RECETTE_DETAIL')
    $startInfo.EnvironmentVariables.Remove('NOVA_RECETTE_TRAITEMENT')
    $startInfo.EnvironmentVariables.Remove('NOVA_RECETTE_TRAITEMENT_SEUL')
    $startInfo.EnvironmentVariables.Remove('NOVA_RECETTE_RECHERCHE_SEULE')
    $startInfo.EnvironmentVariables.Remove('NOVA_RECETTE_SUIVI_EMAIL')
    $startInfo.EnvironmentVariables.Remove('NOVA_RECETTE_ADMINISTRATION')
    $startInfo.EnvironmentVariables.Remove('NOVA_RECETTE_ACCESSIBILITE')
}
exit $status
