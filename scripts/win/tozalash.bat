@echo off
cd /d "%~dp0..\.."
title E-Poligon - keraksiz fayllarni tozalash
echo.
echo  ===== E-Poligon: bir martalik tozalash =====
echo  Quyidagilar hech qayerda ishlatilmaydi va o'chiriladi:
echo.
echo   Eski "Tergov ishi" moduli: src\components\steps\ va 7 ta eski komponent
echo   src\utils\audioEffects.ts                 (ishlatilmaydi)
echo   public\assets\aistudio\                   (1,4 MB eski HTML, saytga tushib qolgan)
echo   Ildizdagi eski .bat fayllar               (endi hammasi E-POLIGON.bat menyusida)
echo   claude-skills.zip                         (skills allaqachon .claude\skills da)
echo   voice-debug.log, dev-dist\, bun.lock
echo.
echo  O'quv ishlari, dalillar, foydalanuvchi ma'lumotlari va taqdimotga TEGILMAYDI.
echo  Avval GitHub'ga yuborib qo'yish tavsiya etiladi (menyuda 5).
echo.
set /p OK= Davom etilsinmi? (ha/yo'q): 
if /i not "%OK%"=="ha" goto end
if exist "src\components\steps" rmdir /s /q "src\components\steps"
if exist "src\components\AIExpertAssistantModal.tsx" del /q "src\components\AIExpertAssistantModal.tsx"
if exist "src\components\CrimeSceneMap.tsx" del /q "src\components\CrimeSceneMap.tsx"
if exist "src\components\CyberTraceGraph.tsx" del /q "src\components\CyberTraceGraph.tsx"
if exist "src\components\InvestigationWorkspace.tsx" del /q "src\components\InvestigationWorkspace.tsx"
if exist "src\components\OfficialDocumentModal.tsx" del /q "src\components\OfficialDocumentModal.tsx"
if exist "src\components\PrintableProtocolCertificate.tsx" del /q "src\components\PrintableProtocolCertificate.tsx"
if exist "src\components\SuspectBiometricScanner.tsx" del /q "src\components\SuspectBiometricScanner.tsx"
if exist "src\utils\audioEffects.ts" del /q "src\utils\audioEffects.ts"
if exist "public\assets\aistudio" rmdir /s /q "public\assets\aistudio"
if exist "src\components\prototype" rmdir /s /q "src\components\prototype"
if exist "src\components\route\Stage2Protocol.tsx" del /q "src\components\route\Stage2Protocol.tsx"
for %%F in (JONLI-REJIM ISHGA-TUSHIRISH QAYTA-YIGISH OVOZ-SOZLASH GITHUBGA-YUBORISH GITHUB-ALMASHTIRISH TOZALASH SKILLS-SOZLASH) do if exist "%%F.bat" del /q "%%F.bat"
if exist "claude-skills.zip" del /q "claude-skills.zip"
if exist "dev-dist" rmdir /s /q "dev-dist"
if exist "bun.lock" del /q "bun.lock"
if exist "voice-debug.log" del /q "voice-debug.log"
echo.
echo  Tayyor. Saytni yangilash uchun menyuda 3 (qayta yig'ish) ni tanlang.
:end
echo.
pause
