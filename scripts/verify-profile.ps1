param(
    [ValidateSet('SvgOnly', 'Full')]
    [string]$Mode = 'Full',
    [string[]]$SvgPaths = @()
)

$ErrorActionPreference = 'Stop'
$failures = New-Object System.Collections.Generic.List[string]

function Test-SvgFile {
    param([string]$Path)

    if (-not (Test-Path -LiteralPath $Path)) {
        $failures.Add("Missing SVG file: $Path")
        return
    }

    $raw = Get-Content -LiteralPath $Path -Raw -Encoding UTF8

    try {
        [xml]$doc = $raw
    } catch {
        $failures.Add("Invalid XML in ${Path}: $($_.Exception.Message)")
        return
    }

    $svg = $doc.svg
    if ($null -eq $svg) {
        $failures.Add("Root <svg> element missing in $Path")
        return
    }

    foreach ($attr in @('viewBox', 'width', 'height', 'role')) {
        if ([string]::IsNullOrWhiteSpace($svg.GetAttribute($attr))) {
            $failures.Add("Missing required attribute '$attr' on <svg> in $Path")
        }
    }

    if ($svg.GetAttribute('role') -ne 'img') {
        $failures.Add("Expected role='img' on <svg> in $Path")
    }

    if ($raw -match '<script\b') {
        $failures.Add("Forbidden <script> tag found in $Path")
    }

    if ($raw -match '\son[a-z]+\s*=') {
        $failures.Add("Forbidden inline event handler (on*=) found in $Path")
    }

    if ($raw -match '@keyframes\b' -and $raw -notmatch 'prefers-reduced-motion') {
        $failures.Add("Animated SVG missing prefers-reduced-motion rule in $Path")
    }
}

if ($Mode -eq 'SvgOnly') {
    if ($SvgPaths.Count -eq 0) {
        $SvgPaths = Get-ChildItem -Path 'assets/os-*.svg' | ForEach-Object { $_.FullName }
    }
    foreach ($p in $SvgPaths) {
        Test-SvgFile -Path $p
    }
} else {
    $osSvgs = Get-ChildItem -Path 'assets/os-*.svg' -ErrorAction SilentlyContinue
    if ($null -eq $osSvgs -or $osSvgs.Count -eq 0) {
        $failures.Add("No assets/os-*.svg files found")
    } else {
        foreach ($f in $osSvgs) {
            Test-SvgFile -Path $f.FullName
        }
    }

    # Verify archive/volcano branch preserves volcano.svg
    $volcanoCheck = git ls-tree -r --name-only archive/volcano -- assets/volcano.svg 2>$null
    if ($volcanoCheck -ne 'assets/volcano.svg') {
        $failures.Add("Branch 'archive/volcano' does not contain assets/volcano.svg")
    }

    # Verify README.md
    if (-not (Test-Path -LiteralPath 'README.md')) {
        $failures.Add("Missing README.md")
    } else {
        $readme = Get-Content -LiteralPath 'README.md' -Raw -Encoding UTF8

        $openDetails = ([regex]::Matches($readme, '<details\b')).Count
        $closeDetails = ([regex]::Matches($readme, '</details>')).Count
        if ($openDetails -eq 0 -or $openDetails -ne $closeDetails) {
            $failures.Add("Unbalanced <details> tags in README.md (open=$openDetails, close=$closeDetails)")
        }

        $openSummary = ([regex]::Matches($readme, '<summary\b')).Count
        $closeSummary = ([regex]::Matches($readme, '</summary>')).Count
        if ($openSummary -eq 0 -or $openSummary -ne $closeSummary) {
            $failures.Add("Unbalanced <summary> tags in README.md (open=$openSummary, close=$closeSummary)")
        }

        if ($readme -notmatch '<picture>' -or $readme -notmatch 'prefers-color-scheme:\s*dark' -or $readme -notmatch 'prefers-color-scheme:\s*light') {
            $failures.Add("README.md missing <picture> with both dark and light prefers-color-scheme sources")
        }

        if ($readme -notmatch '<!--') {
            $failures.Add("README.md missing raw HTML comment easter egg")
        }

        $assetMatches = [regex]::Matches($readme, 'assets/os-[a-z0-9-]+\.svg(\?v=[a-zA-Z0-9._-]+)?')
        if ($assetMatches.Count -eq 0) {
            $failures.Add("README.md references no assets/os-*.svg files")
        }
        foreach ($m in $assetMatches) {
            $fullRef = $m.Value
            $fileOnly = ($fullRef -split '\?')[0]
            if (-not (Test-Path -LiteralPath $fileOnly)) {
                $failures.Add("README.md references missing asset: $fileOnly")
            }
            if ($fullRef -notmatch '\?v=') {
                $failures.Add("README.md asset missing ?v= cache-bust param: $fullRef")
            }
        }
    }
}

if ($failures.Count -gt 0) {
    Write-Host "VERIFICATION FAILED ($($failures.Count) issue(s)):" -ForegroundColor Red
    foreach ($f in $failures) {
        Write-Host "  - $f" -ForegroundColor Red
    }
    exit 1
}

Write-Host "VERIFICATION PASSED ($Mode mode)" -ForegroundColor Green
exit 0
