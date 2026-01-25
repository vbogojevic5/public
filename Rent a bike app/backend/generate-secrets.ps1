# PowerShell script to generate JWT secrets
Write-Host "Generating JWT secrets..." -ForegroundColor Green
Write-Host ""

$chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
$secret1 = -join ((1..64) | ForEach-Object { $chars[(Get-Random -Maximum $chars.Length)] })
$secret2 = -join ((1..64) | ForEach-Object { $chars[(Get-Random -Maximum $chars.Length)] })

Write-Host "JWT_SECRET=" -NoNewline
Write-Host $secret1 -ForegroundColor Yellow
Write-Host ""
Write-Host "JWT_REFRESH_SECRET=" -NoNewline
Write-Host $secret2 -ForegroundColor Yellow
Write-Host ""
Write-Host "Copy these values to your .env file!" -ForegroundColor Green
