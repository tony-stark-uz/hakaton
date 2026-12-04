@echo off
title E-Poligon - keraksiz fayllarni tozalash
cd /d "%~dp0"
echo.
echo  ===== E-Poligon: keraksiz fayllarni tozalash =====
echo  Quyidagilar hech qayerda ishlatilmaydi va o'chiriladi:
echo.
echo   src\components\prototype\            (eski dizayn variantlari, import qilinmaydi)
echo   src\components\route\Stage2Protocol.tsx  (bo'sh qoldiq fayl)
echo   public\assets\aistudio\image_*.png   (7 ta rasm, taqdimotda ishlatilmaydi)
echo   public\assets\aistudio\gemini-code-*.txt
echo   dev-dist\                            (eski vaqtinchalik yig'ish)
echo   bun.lock                             (loyiha npm da, package-lock.json yetarli)
echo   voice-debug.log                      (ovoz jurnali, qayta yaratiladi)
echo.
echo  O'quv ishlari, dalillar, foydalanuvchi ma'lumotlari va taqdimot HTML fayliga TEGILMAYDI.
echo  Avval GITHUBGA-YUBORISH.bat bilan saqlab qo'yish tavsiya etiladi.
echo.
set /p OK= Davom etilsinmi? (ha/yo'q): 
if /i not "%OK%"=="ha" goto end
if exist "src\components\prototype" rmdir /s /q "src\components\prototype"
if exist "src\components\route\Stage2Protocol.tsx" del /q "src\components\route\Stage2Protocol.tsx"
del /q "public\assets\aistudio\image_*.png" 2>nul
del /q "public\assets\aistudio\gemini-code-*.txt" 2>nul
if exist "dev-dist" rmdir /s /q "dev-dist"
if exist "bun.lock" del /q "bun.lock"
if exist "voice-debug.log" del /q "voice-debug.log"
echo.
echo  Tayyor. Endi QAYTA-YIGISH.bat ni ishga tushiring.
:end
echo.
pause
