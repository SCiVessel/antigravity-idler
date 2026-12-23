param(
    [string]$Target = $(if ($env:VIBE_IDLE_TARGET) { $env:VIBE_IDLE_TARGET } else { Join-Path $HOME ".gemini\config\plugins\vibe-idle" }),
    [string]$Repo = $(if ($env:VIBE_IDLE_REPO) { $env:VIBE_IDLE_REPO } else { "SCiVessel/antigravity-idler" }),
    [string]$Branch = $(if ($env:VIBE_IDLE_BRANCH) { $env:VIBE_IDLE_BRANCH } else { "main" }),
    [string]$ArchiveUrl = $(if ($env:VIBE_IDLE_ARCHIVE_URL) { $env:VIBE_IDLE_ARCHIVE_URL } else { "" })
)

$ErrorActionPreference = "Stop"

function Resolve-Python3 {
    $candidates = @()
    foreach ($name in @("python", "python3", "py")) {
        $cmd = Get-Command $name -ErrorAction SilentlyContinue
        if ($cmd -and $cmd.Source -and ($cmd.Source -notlike "*\WindowsApps\*")) {
            $candidates += $cmd.Source
        }
    }
    foreach ($root in @(
        (Join-Path $env:LOCALAPPDATA "Programs\Python"),
        (Join-Path $env:ProgramFiles "Python*"),
        "C:\Python3*"
    )) {
        if ($root -like "*`**") {
            Get-Item -Path $root -ErrorAction SilentlyContinue | Sort-Object Name -Descending | ForEach-Object {
                $exe = Join-Path $_.FullName "python.exe"
                if (Test-Path $exe) { $candidates += $exe }
            }
        } elseif (Test-Path $root) {
            Get-ChildItem -Path $root -Directory -Filter "Python3*" -ErrorAction SilentlyContinue | Sort-Object Name -Descending | ForEach-Object {
                $exe = Join-Path $_.FullName "python.exe"
                if (Test-Path $exe) { $candidates += $exe }
            }
        }
    }
    foreach ($exe in ($candidates | Select-Object -Unique)) {
        try {
            $argsCheck = if ($exe -like "*\py.exe") {
                @("-3", "-c", "import sys; print(sys.executable); raise SystemExit(0 if sys.version_info >= (3, 9) else 1)")
            } else {
                @("-c", "import sys; print(sys.executable); raise SystemExit(0 if sys.version_info >= (3, 9) else 1)")
            }
            $resolved = & $exe @argsCheck 2>$null
            if ($LASTEXITCODE -eq 0 -and $resolved) { return ($resolved | Select-Object -First 1).Trim() }
        } catch {}
    }
    return $null
}

$isPiped = [string]::IsNullOrEmpty($PSScriptRoot)

$py = Resolve-Python3
if (-not $py) {
    Write-Host "[ERROR] Python 3.9+ not found. Please install Python 3 from https://www.python.org/downloads/ and re-run." -ForegroundColor Red
    if (-not $isPiped) { exit 1 }
    return
}

$localInstaller = if (-not $isPiped) { Join-Path $PSScriptRoot "scripts\install.py" } else { $null }
$useLocal = ($localInstaller -and (Test-Path $localInstaller) -and -not $ArchiveUrl)

$tempRoot = $null
$exitCode = 0

try {
    if ($useLocal) {
        & $py $localInstaller --target $Target
        $exitCode = $LASTEXITCODE
    } else {
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        $url = if ($ArchiveUrl) { $ArchiveUrl } else { "https://github.com/$Repo/archive/refs/heads/$Branch.zip" }
        $tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("vibe-idle-install-" + [Guid]::NewGuid().ToString("N"))
        New-Item -ItemType Directory -Path $tempRoot -Force | Out-Null
        $zipPath = Join-Path $tempRoot "bundle.zip"
        $extractDir = Join-Path $tempRoot "src"

        Write-Host "[VIBE // IDLE] Downloading bundle from $url ..." -ForegroundColor Cyan
        if ($url -match '^(https?|ftp)://') {
            Invoke-WebRequest -Uri $url -OutFile $zipPath -UseBasicParsing
        } elseif (Test-Path $url) {
            Copy-Item -LiteralPath $url -Destination $zipPath -Force
        } else {
            throw "Invalid ArchiveUrl: $url"
        }

        Expand-Archive -Path $zipPath -DestinationPath $extractDir -Force

        $remoteInstaller = $null
        if (Test-Path (Join-Path $extractDir "scripts\install.py")) {
            $remoteInstaller = Join-Path $extractDir "scripts\install.py"
        } else {
            $sub = Get-ChildItem -Path $extractDir -Directory | Where-Object { Test-Path (Join-Path $_.FullName "scripts\install.py") } | Select-Object -First 1
            if ($sub) { $remoteInstaller = Join-Path $sub.FullName "scripts\install.py" }
        }
        if (-not $remoteInstaller) {
            throw "Downloaded archive does not contain scripts/install.py"
        }

        & $py $remoteInstaller --target $Target
        $exitCode = $LASTEXITCODE
    }
} finally {
    if ($tempRoot -and (Test-Path $tempRoot)) {
        Remove-Item -LiteralPath $tempRoot -Recurse -Force -ErrorAction SilentlyContinue
    }
}

if (-not $isPiped) {
    exit $exitCode
}
if ($exitCode -ne 0) {
    Write-Host "[ERROR] Installation exited with code $exitCode" -ForegroundColor Red
}
