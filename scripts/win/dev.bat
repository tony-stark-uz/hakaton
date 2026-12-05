@echo off
title E-Poligon - jonli rejim (dev)
cd /d "%~dp0..\.."
echo.
echo  ===== E-Poligon: jonli ishlab chiqish rejimi =====
echo  Kod o'zgarsa brauzer o'zi yangilanadi; AI va ovoz ham ishlaydi.
echo.
where node >nul 2>nul
if errorlevel 1 goto nonode
node -v
if exist "node_modules\vite" goto run
echo.
echo  Kutubxonalar o'rnatilmoqda - bir marta, 2-5 daqiqa, internet kerak...
call npm install
if errorlevel 1 goto err
:run
echo.
echo  Server: http://localhost:3000  -  BU OYNANI YOPMANG!
echo.
start "" http://localhost:3000/
call npm run dev
pause
exit /b

:nonode
echo  [!] Node.js topilmadi. https://nodejs.org dan o'rnating.
pause
exit /b

:err
echo  [!] Xato yuz berdi.
pause
