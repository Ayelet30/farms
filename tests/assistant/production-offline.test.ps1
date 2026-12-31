$ErrorActionPreference = 'Stop'
& node.exe (Join-Path $PSScriptRoot 'firebase-readonly.test.cjs')
if ($LASTEXITCODE) { throw 'Offline comparator failed' }
