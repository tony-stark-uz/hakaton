@echo off
chcp 65001 >nul
title E-Poligon
cd /d "%~dp0"
:menu
cls
echo.
echo   =====================  E-Poligon  =====================
echo.
echo    1  Jonli rejim (ishlab chiqish, http://localhost:3000)
echo    2  Ishga tushirish (tayyor sayt)
echo    3  Qayta yig'ish va ishga tushirish
echo    4  O'zbekcha ovozni sozlash (ElevenLabs kaliti)
echo    5  GitHub'ga yuborish
echo    6  Claude skills vositalari (Python, Playwright)
echo    7  Keraksiz fayllarni tozalash
echo    8  GitHub'ni kompyuterdagi holat bilan almashtirish (ehtiyot!)
echo    0  Chiqish
echo.
set "C="
set /p "C= Tanlang: "
if "%C%"=="1" call "scripts\win\dev.bat" & goto menu
if "%C%"=="2" call "scripts\win\ishga-tushirish.bat" & goto menu
if "%C%"=="3" call "scripts\win\qayta-yigish.bat" & goto menu
if "%C%"=="4" call "scripts\win\ovoz-sozlash.bat" & goto menu
if "%C%"=="5" call "scripts\win\github-yuborish.bat" & goto menu
if "%C%"=="6" call "scripts\win\skills-sozlash.bat" & goto menu
if "%C%"=="7" call "scripts\win\tozalash.bat" & goto menu
if "%C%"=="8" call "scripts\win\github-almashtirish.bat" & goto menu
if "%C%"=="0" exit /b
goto menu
