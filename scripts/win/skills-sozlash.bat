@echo off
title E-Poligon - Claude skills uchun vositalar
cd /d "%~dp0..\.."
echo.
echo  ===== Claude skills: Python + Playwright o'rnatish =====
echo  Kerak: ui-ux-pro-max (Python) va webapp-testing (Python + Playwright).
echo.
set "PY="
where py >nul 2>nul && (py -3 --version >nul 2>nul && set "PY=py -3")
if not defined PY (where python >nul 2>nul && set "PY=python")
if defined PY goto check
echo  Python topilmadi.
where winget >nul 2>nul
if errorlevel 1 goto nopy
choice /m " Python 3.13 ni winget orqali o'rnataymi"
if errorlevel 2 goto nopy
winget install -e --id Python.Python.3.13 --scope user --accept-package-agreements --accept-source-agreements
if errorlevel 1 goto err
echo.
echo  Python o'rnatildi. Ushbu oynani yoping va faylni QAYTA ishga tushiring
echo  (yangi PATH faqat yangi oynada ko'rinadi).
pause
exit /b

:check
%PY% --version
if errorlevel 1 goto nopy
echo.
echo  [1/3] ui-ux-pro-max qidiruvini tekshirish...
%PY% ".claude\skills\ui-ux-pro-max\scripts\search.py" "minimal dashboard" --domain style -n 1 >nul
if errorlevel 1 goto err
echo        OK
echo  [2/3] Playwright kutubxonasi (bir marta, internet kerak)...
%PY% -m pip install --user --upgrade playwright
if errorlevel 1 goto err
echo  [3/3] Chromium brauzeri Playwright uchun (~150 MB)...
%PY% -m playwright install chromium
if errorlevel 1 goto err
echo.
echo  Tayyor! Skills uchun barcha vositalar o'rnatildi.
pause
exit /b

:nopy
echo  [!] Python kerak: https://www.python.org/downloads/ (o'rnatishda "Add python.exe to PATH" ni belgilang),
echo      keyin ushbu faylni qayta ishga tushiring.
pause
exit /b

:err
echo  [!] Xato yuz berdi. Yuqoridagi xabarni Claude'ga yuboring.
pause
