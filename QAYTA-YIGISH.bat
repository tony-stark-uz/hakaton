@echo off
cd /d "%~dp0"
title E-Poligon: qayta yigish
echo.
echo  Eski dist papkasi ochirilib, sayt yangi kod bilan qayta yigiladi...
if exist "dist" rmdir /s /q "dist"
call "%~dp0ISHGA-TUSHIRISH.bat"
