@echo off
cd /d "%~dp0..\.."
title E-Poligon: qayta yig'ish
echo.
echo  Eski dist papkasi o'chirilib, sayt yangi kod bilan qayta yig'iladi...
if exist "dist" rmdir /s /q "dist"
call "%~dp0ishga-tushirish.bat"
