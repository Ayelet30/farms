# Windows PowerShell 5.1+ / Node 22.13+. The key goes only through a private stdin pipe.
param([switch]$CheckOnly,[ValidateRange(0,9)][int]$EvaluationBatch=0,[switch]$Holdout,[switch]$StageD,[switch]$AllEvaluations)
if ($AllEvaluations -and ($StageD -or $EvaluationBatch -or $Holdout)) { throw 'Use -AllEvaluations alone.' }
if ($Holdout -and $EvaluationBatch -ne 1) { throw 'Use -EvaluationBatch 1 with -Holdout.' }
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$paths = @('functions\lib\assistant\budget.js','tmp\assistant-tools\postgrest.exe')
if (-not $EvaluationBatch -and -not $AllEvaluations) {
    if ($StageD) { $paths += 'dist\assistant-d\browser\index.html' }
    else { $paths += 'dist\assistant-demo\browser\index.html' }
}
foreach ($relative in $paths) {
    if (-not (Test-Path -LiteralPath (Join-Path $root $relative))) { throw 'Local demo prerequisites are missing. See the stage C guide.' }
}
$node = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$info = New-Object System.Diagnostics.ProcessStartInfo
$info.FileName = $node
$info.WorkingDirectory = $root
$info.UseShellExecute = $false
$info.RedirectStandardInput = $true
foreach ($name in @($info.EnvironmentVariables.Keys)) {
    if ($name -match '^(OPENAI_|ASSISTANT_|NODE_|SSLKEYLOGFILE|DEBUG$)') {
        $info.EnvironmentVariables.Remove($name)
    }
}
# Honor the configured machine trust bundle, never a shell override or a TLS bypass.
$machineCA = [Environment]::GetEnvironmentVariable('NODE_EXTRA_CA_CERTS', 'Machine')
if (-not [string]::IsNullOrWhiteSpace($machineCA)) {
    if ($machineCA -notmatch '^[A-Za-z]:[\\/]' -or -not (Test-Path -LiteralPath $machineCA -PathType Leaf)) {
        throw 'Machine NODE_EXTRA_CA_CERTS must point to a readable local certificate file.'
    }
    $info.EnvironmentVariables['NODE_EXTRA_CA_CERTS'] = $machineCA
}
# Use the same Node binary and trust settings as the server, before collecting any secret.
$info.Arguments = 'tests/assistant/check-https.cjs'
$probe = [Diagnostics.Process]::Start($info)
try {
    $probe.StandardInput.Close()
    $probe.WaitForExit()
    $global:LASTEXITCODE = $probe.ExitCode
    if ($probe.ExitCode -ne 0) {
        Write-Warning 'HTTPS check failed. No key was read and no model was called.'
        return
    }
} finally {
    $probe.Dispose()
}
if ($CheckOnly) { return }
$info.Arguments = 'tests/assistant/server.cjs --enable-demo --live-stdin'
if ($AllEvaluations) {
    Write-Host '181 synthetic questions in 12 batches. Shared USD 5 cap including the site allocation, up to 20 attempts per batch.'
    $info.Arguments = 'tests/assistant/suite.cjs --approved-paid-check --live-stdin'
} elseif ($EvaluationBatch) {
    $info.Arguments = "tests/assistant/evaluate.cjs --live-stdin --approved-paid-check --batch=$EvaluationBatch"
    if ($Holdout) { $info.Arguments += ' --holdout' }
} elseif ($StageD) {
    $info.Arguments += ' --stage-d-local'
}
$info.EnvironmentVariables['ASSISTANT_PROVIDER'] = 'openai'
$info.EnvironmentVariables['ASSISTANT_APPROVED'] = 'synthetic-only'
$info.EnvironmentVariables['ASSISTANT_MODEL'] = 'gpt-5.4-mini-2026-03-17'
$info.EnvironmentVariables['ASSISTANT_CALL_LIMIT'] = '20'
$secret = Read-Host 'OpenAI API key (hidden, synthetic demo, USD 5 local cap)' -AsSecureString
$ptr = [IntPtr]::Zero
$server = $null
try {
    if ($secret.Length -lt 20 -or $secret.Length -gt 1024) { throw 'Unexpected key length.' }
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToGlobalAllocUnicode($secret)
    $server = [Diagnostics.Process]::Start($info)
    $server.StandardInput.AutoFlush = $false
    for ($i = 0; $i -lt $secret.Length; $i++) {
        $server.StandardInput.Write([char][Runtime.InteropServices.Marshal]::ReadInt16($ptr, 2 * $i))
    }
    $server.StandardInput.WriteLine()
} finally {
    if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeGlobalAllocUnicode($ptr) }
    $secret.Dispose()
    if ($server) { $server.StandardInput.Close() }
}
try {
    while (-not $server.WaitForExit(500)) { }
    $global:LASTEXITCODE = $server.ExitCode
    if ($server.ExitCode -eq 2 -and ($AllEvaluations -or $EvaluationBatch)) {
        Write-Warning 'Completed with evaluation misses. See the JSON report.'
    } elseif ($server.ExitCode -ne 0) {
        Write-Warning 'Run stopped. See the diagnostic above. No fallback was used.'
    }
} finally {
    $server.Dispose()
}
