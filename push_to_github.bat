@echo off
REM Run this AFTER you've logged in with: gh auth login --web
echo Checking GitHub login...
gh auth status
if errorlevel 1 (
    echo.
    echo Not logged in. In PowerShell run: gh auth login --web
    echo Complete the browser login, then run this script again.
    pause
    exit /b 1
)
echo.
echo Creating GitHub repo and pushing...
cd /d "c:\Users\ACER\Desktop\ProductForecastingML"
gh repo create ProductForecastingML --public --source=. --remote=origin --push
if errorlevel 1 (
    echo.
    echo Repo may already exist. Trying: git push -u origin main
    git push -u origin main
)
echo.
echo Done.
pause
