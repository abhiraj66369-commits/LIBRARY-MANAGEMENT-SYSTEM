# PowerShell Build Script for C++ Engine
$ErrorActionPreference = "Stop"

Write-Host "Compiling Antigravity C++ LMS Core Engine..." -ForegroundColor Cyan

if (-not (Test-Path "bin")) {
    New-Item -ItemType Directory -Path "bin" | Out-Null
}

$sources = @(
    "src/Book.cpp",
    "src/User.cpp",
    "src/Student.cpp",
    "src/Librarian.cpp",
    "src/Transaction.cpp",
    "src/FileManager.cpp",
    "src/Library.cpp",
    "src/DatabaseManager.cpp"
)

# Compile Main Engine Executable
g++ -std=c++14 -O2 -Iinclude $sources src/main.cpp -o bin/lms_engine.exe
if ($LASTEXITCODE -ne 0) {
    Write-Host "Engine build failed." -ForegroundColor Red
    exit 1
}

# Compile Test Runner Executable
g++ -std=c++14 -O2 -Iinclude $sources tests/test_runner.cpp -o bin/test_runner.exe
if ($LASTEXITCODE -ne 0) {
    Write-Host "Test runner build failed." -ForegroundColor Red
    exit 1
}

Write-Host "Build complete: bin/lms_engine.exe & bin/test_runner.exe" -ForegroundColor Green

