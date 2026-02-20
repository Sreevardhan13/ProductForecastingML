@echo off
echo Starting BigBasket Demand Forecasting Full Application...
echo.
echo This will start both backend and frontend servers
echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo API Docs: http://localhost:8000/docs
echo.
echo Press Ctrl+C to stop both servers
echo ========================================
echo.

start "Backend Server" cmd /k "python start_server.py"
timeout /t 3 /nobreak >nul
start "Frontend Server" cmd /k "npm start"

echo.
echo Both servers are starting...
echo Check the opened command windows for status
echo.
pause
