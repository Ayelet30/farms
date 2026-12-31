[CmdletBinding()]
param([ValidateSet('Hosting','Rules','Both','All')][string]$Scope = 'Both')
$ErrorActionPreference = 'Stop'
$cli = (Get-Command firebase.cmd -CommandType Application | Select-Object -First 1).Source
$lib = Join-Path (Split-Path $cli) 'node_modules\firebase-tools\lib'
$result = & node.exe (Join-Path $PSScriptRoot 'firebase-readonly.cjs') $lib $Scope
if ($result) { $result | ConvertFrom-Json | ForEach-Object { $_ } }
if ($LASTEXITCODE) { throw 'Firebase CLI verification incomplete. No changes made.' }
