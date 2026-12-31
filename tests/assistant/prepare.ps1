# Optional, for a Windows x64 workstation without the local PostgreSQL test tools.
$ErrorActionPreference = 'Stop'
$tools = Join-Path $PSScriptRoot '..\..\tmp\assistant-tools'
New-Item -ItemType Directory -Force -Path $tools | Out-Null
npm.cmd install --prefix $tools --no-audit --no-fund --ignore-scripts pg@8.16.3 @embedded-postgres/windows-x64@17.12.0-beta.19 @electric-sql/pglite@0.3.14
if ($LASTEXITCODE) { throw 'Dependency setup failed' }
$zip = Join-Path $tools 'postgrest.zip'
Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/PostgREST/postgrest/releases/download/v14.3/postgrest-v14.3-windows-x86-64.zip' -OutFile $zip
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash -ne 'e9a86c623ef027fb7be0d0f90961de046004244695766b4a65703c434406cada') { throw 'PostgREST checksum' }
Expand-Archive -LiteralPath $zip -DestinationPath $tools -Force
