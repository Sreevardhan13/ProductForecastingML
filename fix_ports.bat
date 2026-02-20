@echo off
echo Checking for running servers...
echo.

echo Checking port 8000 (Backend)...
netstat -ano | findstr ":8000" >nul
if %errorlevel% == 0 (
    echo Port 8000 is in use. Finding process...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000" ^| findstr "LISTENING"') do (
        echo Killing process %%a on port 8000...
        taskkill /PID %%a /F >nul 2>&1
    )
    echo Backend port cleared.
) else (
    echo Port 8000 is free.
)

echo.
echo Checking port 3000 (Frontend)...
netstat -ano | findstr ":3000" >nul
if %errorlevel% == 0 (
    echo Port 3000 is in use. Finding process...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do (
        echo Killing process %%a on port 3000...
        taskkill /PID %%a /F >nul 2>&1
    )
    echo Frontend port cleared.
) else (
    echo Port 3000 is free.
)

echo.
echo Ports are now free. You can start the application again.
pause

