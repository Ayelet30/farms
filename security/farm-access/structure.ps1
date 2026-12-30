# Run locally at repository root. No connection or SQL execution.
param([ValidatePattern('^(farm-structure|fixture-pages-[a-zA-Z0-9]+)$')][string]$FolderName='farm-structure',
      [switch]$Replay,[switch]$RequireComplete)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$folder = Join-Path 'sql/local' $FolderName
$pages = [System.Collections.Generic.List[object]]::new()
foreach ($file in Get-ChildItem -LiteralPath $folder -File -Filter 'page-*.csv') {
    $rows = @(Import-Csv -LiteralPath $file.FullName -Encoding UTF8)
    $pages.Add($rows)
}
if (!$pages.Count) { throw 'No page-*.csv in sql/local/farm-structure' }
$review = [System.Collections.Generic.List[object]]::new()
if ($FolderName -eq 'farm-structure' -and (Test-Path -LiteralPath 'sql/local/farm-review')) {
    foreach ($file in Get-ChildItem -LiteralPath 'sql/local/farm-review' -File -Filter 'page-*.csv') {
        $review.Add(@(Import-Csv -LiteralPath $file.FullName -Encoding UTF8))
    }
}
$inputData = @{
    pages = $pages
    review = $review
    extra = @(Import-Csv -LiteralPath 'docs/control-center-catalog-security.csv' -Encoding UTF8)
    catalog = @(Import-Csv -LiteralPath 'docs/control-center-catalog-production.csv' -Encoding UTF8)
}
$options = @()
if ($FolderName -eq 'farm-structure') { $options += '--report' }
if ($Replay -or $RequireComplete) { $options += '--replay' }
$inputData | ConvertTo-Json -Depth 8 -Compress | node.exe security/farm-access/structure.cjs @options
if ($LASTEXITCODE -eq 2 -and $RequireComplete) { throw 'Blocked: coverage gaps or a changed booking result.' }
elseif ($LASTEXITCODE -eq 2) { Write-Warning 'Coverage gaps. Review locally. Do not share withheld bodies.' }
elseif ($LASTEXITCODE) { throw 'Structure check failed.' }
