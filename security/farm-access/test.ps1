# Run from repository root. No Supabase credentials. No deployment commands.
param([switch]$Prepare,[switch]$Inventory,[switch]$Regression,[string]$Modules,[string]$Postgrest)
$ErrorActionPreference = 'Stop'
$tools = Join-Path $env:TEMP 'farm-guard-tools-14'
if ($Prepare) {
    New-Item -ItemType Directory -Force -Path $tools | Out-Null
    npm.cmd install --prefix $tools --no-audit --no-fund --ignore-scripts pg@8.16.3 @embedded-postgres/windows-x64@17.12.0-beta.19 @electric-sql/pglite@0.3.14
    if ($LASTEXITCODE) { throw 'Dependency setup failed' }
    $zip = Join-Path $tools 'postgrest.zip'
    Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/PostgREST/postgrest/releases/download/v14.3/postgrest-v14.3-windows-x86-64.zip' -OutFile $zip
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash -ne 'e9a86c623ef027fb7be0d0f90961de046004244695766b4a65703c434406cada') { throw 'PostgREST checksum' }
    Expand-Archive -LiteralPath $zip -DestinationPath $tools -Force
}
if (-not $Modules) { $Modules = Join-Path $tools 'node_modules' }
if (-not $Postgrest) { $Postgrest = Join-Path $tools 'postgrest.exe' }
$env:NODE_PATH = (Resolve-Path -LiteralPath $Modules).Path
$env:FG_BIN = Join-Path $env:NODE_PATH '@embedded-postgres/windows-x64/native/bin'
$env:FG_REST = (Resolve-Path -LiteralPath $Postgrest).Path
if ($Inventory) {
    [Console]::OutputEncoding = $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
    $metadata = @{
        catalog = @(Import-Csv -LiteralPath 'docs/control-center-catalog-production.csv' -Encoding UTF8)
        access = @(Import-Csv -LiteralPath 'docs/control-center-catalog-access.csv' -Encoding UTF8)
        extra = @(Import-Csv -LiteralPath 'docs/control-center-catalog-security.csv' -Encoding UTF8)
    }
    $metadata | ConvertTo-Json -Depth 5 -Compress | node.exe security/farm-access/inventory.cjs
    if ($LASTEXITCODE) { throw 'Inventory failed' }
    $metadata | ConvertTo-Json -Depth 5 -Compress | node.exe security/farm-access/routine-review.cjs
    if ($LASTEXITCODE) { throw 'RPC review failed' }
    $metadata | ConvertTo-Json -Depth 5 -Compress | node.exe security/farm-access/catalog-bodies.cjs
    if ($LASTEXITCODE) { throw 'Reviewed SQL checks failed' }
    node.exe security/farm-access/schema-check.cjs --test
    if ($LASTEXITCODE) { throw 'Reader tests failed' }
    if (Test-Path -LiteralPath 'sql/local/farm-schema.sql') {
        $metadata | ConvertTo-Json -Depth 5 -Compress | node.exe security/farm-access/schema-check.cjs
        if ($LASTEXITCODE) { throw 'Review schema coverage' }
    }
}
node.exe security/farm-access/provisioning-test.cjs
if ($LASTEXITCODE) { throw 'Provisioning check failed' }
node.exe --test security/farm-access/structure.test.cjs security/farm-access/combined.test.cjs security/farm-access/complete-audit.test.cjs tests/child-lesson-receipts.cjs
if ($LASTEXITCODE) { throw 'Catalog or receipt compatibility test failed' }
if ($Inventory) {
    $metadata | ConvertTo-Json -Depth 5 -Compress | node.exe security/farm-access/api.cjs --catalog
} else {
    node.exe security/farm-access/api.cjs
}
if ($LASTEXITCODE) { throw 'PostgREST test failed' }
if ($Regression) {
    npm.cmd --prefix functions run build
    if ($LASTEXITCODE) { throw 'Functions build failed' }
    node.exe --test tests/control-center-api.cjs functions/lib/cancellation-policy.spec.js functions/lib/farm-cancellation.spec.js functions/lib/parent-billing-run.spec.js functions/lib/automation/clalit-corrections.spec.js functions/lib/automation/clalitjobs.spec.js functions/lib/stage-two-compatibility.spec.js functions/lib/secretary-child-records.spec.js functions/lib/register-instructor-absence.spec.js functions/lib/approved-collection.spec.js
    if ($LASTEXITCODE) { throw 'Functions regression failed' }
    node.exe tests/control-center-db.cjs
    if ($LASTEXITCODE) { throw 'Control center SQL failed' }
    $env:NG_BUILD_MAX_WORKERS='2'; & .\node_modules\.bin\ng.cmd test --watch=false --browsers=ChromeHeadless --progress=false --ts-config=tsconfig.schedule.spec.json --include=src/app/pages/monthly-summary/**/*.spec.ts --include=src/app/pages/instructor-dashboard/instructor-dashboard.spec.ts --include=src/app/pages/secretary/secretary.component.spec.ts --include=src/app/pages/claims-page/claims-page.component.spec.ts --include=src/app/pages/secretary-children/child-card.spec.ts --include=src/app/pages/schedule/**/*.spec.ts --include=src/app/pages/secretary-children/child-directory.spec.ts --include=src/app/pages/secretary-payments/secretary-payments.component.spec.ts --include=src/app/pages/secretary-parent-billing/secretary-parent-billing.component.spec.ts --karma-config=tests/control-center.karma.cjs
    if ($LASTEXITCODE) { throw 'Angular tests failed' }
}
