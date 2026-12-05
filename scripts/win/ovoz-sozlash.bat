@echo off
cd /d "%~dp0..\.."
title E-Poligon: ovozni sozlash (ElevenLabs)
echo.
echo  ===== E-Poligon: o'zbekcha ovozni sozlash =====
echo.
echo  ElevenLabs kalitini shu yerga qo'ying (sk_ bilan boshlanadi).
echo  Qo'yish: sichqonchaning o'ng tugmasi yoki Ctrl+V, keyin Enter.
echo.
set "KEY="
set /p "KEY=Kalit: "
if "%KEY%"=="" goto nokey

rem Eski ELEVENLABS_API_KEY qatorini olib tashlab, yangisini yozamiz (boshqa kalitlar saqlanadi)
if exist ".env" (
  findstr /v /b /c:"ELEVENLABS_API_KEY=" ".env" > ".env.tmp"
  move /y ".env.tmp" ".env" >nul
)
>> ".env" echo ELEVENLABS_API_KEY="%KEY%"
set "KEY="
echo.
echo  [OK] .env fayli yozildi.

rem Yangi kod bilan saytni qayta yig'ish uchun eski dist papkasini o'chiramiz
if exist "dist" (
  echo  Eski dist papkasi o'chirilmoqda...
  rmdir /s /q "dist"
)
echo.
call "%~dp0ishga-tushirish.bat"
exit /b

:nokey
echo.
echo  Kalit kiritilmadi. Faylni qayta bosing.
pause
exit /b
