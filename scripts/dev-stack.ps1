#Requires -Version 5.1
<#
.SYNOPSIS
    Start, stop, or inspect the Coworker development stack.

.DESCRIPTION
    The development stack runs under Docker inside WSL. WSL shuts a distro
    down when its last process exits, which also stops dockerd and every
    container with it. This script keeps a detached `sleep infinity` process
    in the distro while the stack is up, so the containers survive the
    terminal session that started them.

    Docker Compose is invoked with deploy/docker-compose.dev.yml plus
    deploy/docker-compose.dev.local.yml when that local override exists
    (it points Go module downloads at a mirror for networks that cannot
    reach proxy.golang.org).

.PARAMETER Action
    up       Start the stack and wait until the web app answers.
    down     Stop the stack (container data is kept unless -RemoveVolumes).
    restart  down, then up.
    status   Show container status and the HTTP health of the app.
    logs     Follow the stack's logs (Ctrl+C to stop following).

.PARAMETER Distro
    WSL distribution that runs Docker. Defaults to Ubuntu-26.04.

.PARAMETER RemoveVolumes
    With -Action down, also delete the named volumes (database, storage,
    caches). This is destructive.

.PARAMETER NoWait
    With -Action up, return as soon as compose has started the containers
    instead of waiting for the web app to answer.

.EXAMPLE
    .\scripts\dev-stack.ps1 up

.EXAMPLE
    .\scripts\dev-stack.ps1 down -RemoveVolumes
#>
[CmdletBinding()]
param(
    [ValidateSet('up', 'down', 'restart', 'status', 'logs')]
    [string]$Action = 'up',

    [string]$Distro = 'Ubuntu-26.04',

    [switch]$RemoveVolumes,

    [switch]$NoWait
)

$ErrorActionPreference = 'Stop'

$repoRoot     = Split-Path -Parent $PSScriptRoot
$composeFile  = Join-Path $repoRoot 'deploy\docker-compose.dev.yml'
$localFile    = Join-Path $repoRoot 'deploy\docker-compose.dev.local.yml'
$appUrl       = 'http://localhost:3000/'
$versionUrl   = 'http://localhost:3000/api/v1/version'

function Invoke-Wsl {
    param([string]$Command, [switch]$AsRoot)

    $args = @('-d', $Distro)
    if ($AsRoot) { $args += @('-u', 'root') }
    $args += @('--', 'bash', '-lc', $Command)

    & wsl.exe @args
    if ($LASTEXITCODE -ne 0) {
        throw "WSL command failed (exit $LASTEXITCODE): $Command"
    }
}

function Get-WslPath {
    param([string]$WindowsPath)
    # wsl.exe parses its command line and drops unescaped backslashes, so hand
    # wslpath a forward-slash path instead.
    $forwardSlashPath = $WindowsPath -replace '\\', '/'
    $converted = & wsl.exe -d $Distro -- wslpath -a $forwardSlashPath
    if ($LASTEXITCODE -ne 0 -or -not $converted) {
        throw "Could not convert path for WSL: $WindowsPath"
    }
    return $converted.Trim()
}

function Get-ComposeCommand {
    $parts = @('docker', 'compose', '-f', (Get-WslPath $composeFile))
    if (Test-Path $localFile) {
        $parts += @('-f', (Get-WslPath $localFile))
    }
    return ($parts -join ' ')
}

function Get-KeeperProcesses {
    Get-CimInstance Win32_Process -Filter "Name='wsl.exe'" -ErrorAction SilentlyContinue |
        Where-Object {
            $_.CommandLine -and
            $_.CommandLine -like "*$Distro*" -and
            $_.CommandLine -like '*sleep infinity*'
        }
}

function Start-Keeper {
    if (Get-KeeperProcesses) { return }
    Start-Process -FilePath 'wsl.exe' `
        -ArgumentList '-d', $Distro, '-u', 'root', '--exec', 'sleep', 'infinity' `
        -WindowStyle Hidden | Out-Null
    Start-Sleep -Milliseconds 700
}

function Stop-Keeper {
    Get-KeeperProcesses | ForEach-Object {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    }
}

function Ensure-Docker {
    $state = (& wsl.exe -d $Distro -u root -- systemctl is-active docker 2>$null)
    if ($state -notmatch '^active') {
        Write-Host "Starting Docker inside $Distro ..."
        Invoke-Wsl -AsRoot -Command 'systemctl start docker'
    }
}

function Wait-ForApp {
    param([int]$TimeoutSeconds = 420)

    Write-Host 'Waiting for the web app (first boot may install dependencies) ...'
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $web = Invoke-WebRequest -Uri $appUrl -UseBasicParsing -TimeoutSec 5
            $api = Invoke-WebRequest -Uri $versionUrl -UseBasicParsing -TimeoutSec 5
            if ($web.StatusCode -eq 200 -and $api.StatusCode -eq 200) {
                return $true
            }
        } catch {
            # Not up yet.
        }
        Start-Sleep -Seconds 5
    }
    return $false
}

function Show-Status {
    $compose = Get-ComposeCommand
    Write-Host "== Containers =="
    Invoke-Wsl -Command "$compose ps --format 'table {{.Service}}\t{{.Status}}'"

    Write-Host "`n== HTTP =="
    foreach ($url in @($appUrl, $versionUrl)) {
        try {
            $code = (Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5).StatusCode
        } catch {
            $code = 'unreachable'
        }
        Write-Host ("{0,-42} {1}" -f $url, $code)
    }

    $keepers = @(Get-KeeperProcesses).Count
    Write-Host "`nDistro keepalive processes: $keepers"
}

switch ($Action) {
    'up' {
        Ensure-Docker
        Start-Keeper
        $compose = Get-ComposeCommand
        Write-Host 'Starting the development stack ...'
        Invoke-Wsl -Command "$compose up -d"

        if (-not $NoWait) {
            if (Wait-ForApp) {
                Write-Host "`nReady: $appUrl"
                Write-Host 'Sign in with admin / adminpassword.'
            } else {
                Write-Warning "The stack started but $appUrl did not answer in time. Run '.\scripts\dev-stack.ps1 status' or '.\scripts\dev-stack.ps1 logs'."
            }
        }
    }

    'down' {
        $compose = Get-ComposeCommand
        $downArgs = if ($RemoveVolumes) { 'down -v' } else { 'down' }
        Invoke-Wsl -Command "$compose $downArgs"
        Stop-Keeper
        if ($RemoveVolumes) {
            Write-Host 'Stack stopped; volumes removed.'
        } else {
            Write-Host 'Stack stopped; data volumes kept.'
        }
    }

    'restart' {
        $compose = Get-ComposeCommand
        Invoke-Wsl -Command "$compose down"
        Ensure-Docker
        Start-Keeper
        Invoke-Wsl -Command "$compose up -d"
        if (Wait-ForApp) {
            Write-Host "`nReady: $appUrl"
        } else {
            Write-Warning "The stack started but $appUrl did not answer in time."
        }
    }

    'status' {
        Show-Status
    }

    'logs' {
        $compose = Get-ComposeCommand
        Invoke-Wsl -Command "$compose logs -f --tail=100"
    }
}
