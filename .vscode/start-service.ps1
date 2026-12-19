
param(
    [Parameter(Mandatory = $true)]
    [string]$ServicePath
)

$ErrorActionPreference = "Stop"

# Find project root
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$ServiceDirectory = Join-Path $ProjectRoot $ServicePath

if (!(Test-Path $ServiceDirectory)) {
    Write-Host "Service directory not found: $ServiceDirectory" -ForegroundColor Red
    exit 1
}

Set-Location $ServiceDirectory

Write-Host "Starting $ServicePath..." -ForegroundColor Cyan

# Check package.json
if (!(Test-Path "package.json")) {
    Write-Host "package.json not found!" -ForegroundColor Red
    exit 1
}

# Install dependencies if missing
if (!(Test-Path "node_modules")) {
    Write-Host "node_modules missing. Installing dependencies..." -ForegroundColor Yellow

    if (Test-Path "package-lock.json") {
        npm ci
    } else {
        npm install
    }

    if ($LASTEXITCODE -ne 0) {
        Write-Host "Dependency installation failed!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Dependencies already installed." -ForegroundColor Green
}

# Start service
Write-Host "Starting development server: $ServicePath" -ForegroundColor Green

npm run dev

