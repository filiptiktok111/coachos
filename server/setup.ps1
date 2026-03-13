# Create required directories
$directories = @(
    "src/routes",
    "src/controllers",
    "src/models",
    "src/middleware",
    "src/config"
)

foreach ($dir in $directories) {
    $windowsPath = $dir -replace "/", "\"
    if (-not (Test-Path $windowsPath)) {
        Write-Host "Creating directory: $windowsPath"
        New-Item -ItemType Directory -Path $windowsPath -Force | Out-Null
    } else {
        Write-Host "Directory already exists: $windowsPath"
    }
}

Write-Host "Setup complete!" 