@echo off
title E-Poligon - GitHub'ni kompyuterdagi holat bilan almashtirish
cd /d "%~dp0..\.."
echo.
echo  ===== GitHub'dagi versiyani kompyuterdagi versiya bilan ALMASHTIRISH =====
echo  GitHub'dagi boshqa o'zgarishlar asosiy tarmoqdan o'chiriladi.
echo  Ehtiyot uchun ular "zaxira-github" tarmog'ida saqlab qo'yiladi.
echo.
set /p OK= Rostdan ham almashtirilsinmi? (ha/yo'q): 
if /i not "%OK%"=="ha" exit /b 0
where git >nul 2>nul
if errorlevel 1 goto nogit

git rm -r --cached --quiet --ignore-unmatch dev-dist "Claude outputs" >nul 2>nul
git add -A
git diff --cached --quiet
if not errorlevel 1 goto backup
git commit -m "Optimizatsiya: lazy bosqichlar, rasmlar, skriptlar, README"
if errorlevel 1 goto err

:backup
git fetch origin
if errorlevel 1 goto err
git push --force origin origin/main:refs/heads/zaxira-github
if errorlevel 1 goto err
git push --force origin main
if errorlevel 1 goto err
echo.
echo  [OK] GitHub endi kompyuteringizdagi versiya bilan bir xil.
echo       Eski GitHub versiyasi "zaxira-github" tarmog'ida turibdi.
echo       Netlify 1-3 daqiqada saytni yangilaydi.
echo.
pause
exit /b 0

:nogit
echo  [!] Git topilmadi.
pause
exit /b 1

:err
echo.
echo  [!] Xato yuz berdi. Bu oyna rasmini Claude'ga yuboring.
pause
exit /b 1
