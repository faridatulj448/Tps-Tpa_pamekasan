@echo off
title SIG Optimasi Rute Sampah
echo ========================================================
echo   MENJALANKAN SIG OPTIMASI RUTE SAMPAH
echo   Backend  : Node.js Express (Port 5000)
echo   Frontend : Vite + Leaflet Web GIS (Port 5173)
echo ========================================================
echo.

echo [1/2] Menjalankan Server Backend API...
start "Backend API (Port 5000)" cmd /k "cd /d %~dp0backend && npm start"

timeout /t 2 /nobreak > nul

echo [2/2] Menjalankan Frontend Web GIS...
start "Frontend Web GIS (Port 5173)" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 3 /nobreak > nul

echo.
echo Membuka aplikasi di browser otomatis...
start http://localhost:5173

echo ========================================================
echo   APLIKASI TELAH BERJALAN!
echo   Buka di PC/Laptop : http://localhost:5173
echo.
echo   Buka di HP (Vivo Y28) — pastikan HP dan laptop
echo   terhubung ke WiFi yang SAMA, lalu buka browser HP:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4" ^| findstr /V "169.254"') do (
    echo   http://%%a:5173 ^(ganti spasi dengan tidak ada^)
)
echo   Contoh: http://10.10.1.111:5173
echo ========================================================
