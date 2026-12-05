@echo off
title E-Poligon server
cd /d "%~dp0..\.."
echo.
echo  ===== E-Poligon: ishga tushirish =====
echo.
where node >nul 2>nul
if errorlevel 1 goto nonode
node -v
if exist "node_modules" goto built
echo.
echo  [1/3] Kutubxonalar yuklanmoqda - bir marta, 2-5 daqiqa, internet kerak...
call npm install
if errorlevel 1 goto err
:built
if exist "dist\taqdimot\index.html" goto run
echo.
echo  [2/3] Sayt yig'ilmoqda...
call npm run build
if errorlevel 1 goto err
:run
echo.
echo  [3/3] Server ishga tushmoqda. BU OYNANI YOPMANG!
echo        Ilova:    http://localhost:3000/
echo        Taqdimot: http://localhost:3000/taqdimot/
echo.
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000/"
set NODE_ENV=production
call npx tsx server.ts
echo.
echo  Server to'xtadi.
pause
exit /b

:nonode
echo  [!] Node.js topilmadi. Kompyuterni qayta yoqing va faylni yana bosing.
echo      Agar yana chiqsa, Node.js ni https://nodejs.org dan qayta o'rnating.
pause
exit /b

:err
echo.
echo  [!] Xato yuz berdi. Shu oynaning rasmini yuboring.
pause
exit /b
