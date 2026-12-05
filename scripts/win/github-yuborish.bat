@echo off
title E-Poligon - GitHub'ga yuborish
cd /d "%~dp0..\.."
echo.
echo  ===== E-Poligon: o'zgarishlarni GitHub'ga yuborish =====
echo  Netlify GitHub'dagi yangi commit'ni ko'rib, saytni avtomatik yangilaydi.
echo.

where git >nul 2>nul
if errorlevel 1 goto nogit

rem Avtomatik yaratiladigan papkalar repozitoriyda saqlanmaydi
git rm -r --cached --quiet --ignore-unmatch dev-dist "Claude outputs" >nul 2>nul
git add -A
git diff --cached --quiet
if not errorlevel 1 goto push

if exist ".commit-msg.txt" (
  git commit -F ".commit-msg.txt"
) else (
  git commit -m "Yangilanish"
)
if errorlevel 1 goto err

:push
rem GitHub'da boshqa joydan qo'shilgan o'zgarishlar bo'lsa, avval ularni olib, ustiga qo'yamiz
echo  GitHub'dagi yangiliklar tekshirilmoqda...
git pull --rebase --autostash origin main
if errorlevel 1 goto conflict
git push origin main
if errorlevel 1 goto err
if exist ".commit-msg.txt" del ".commit-msg.txt"
echo.
echo  [OK] GitHub'ga yuborildi. Netlify 1-3 daqiqada saytni yangilaydi.
echo.
timeout /t 8
exit /b 0

:nogit
echo  [!] Git topilmadi. https://git-scm.com dan o'rnating.
pause
exit /b 1

:conflict
git rebase --abort >nul 2>nul
echo.
echo  [!] GitHub'dagi o'zgarishlar sizning fayllaringiz bilan to'qnashdi.
echo      Hech narsa yo'qolmadi: kompyuteringizdagi holat avvalgidek qoldi.
echo      Bu oyna matnini Claude'ga yuboring - birga hal qilamiz.
pause
exit /b 1

:err
echo.
echo  [!] Xato yuz berdi. Yuqoridagi xabarni o'qing.
pause
exit /b 1
