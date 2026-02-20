#!/usr/bin/env python3
"""
Start script for the BigBasket Demand Forecasting API
"""

import uvicorn
import os
import sys
from pathlib import Path

# Add the current directory to Python path
sys.path.append(str(Path(__file__).parent))

from config import API_HOST, API_PORT, DEBUG

if __name__ == "__main__":
    print("[INFO] Starting Ecommerce Demand Forecasting API...")
    print(f"[INFO] Server will run on http://{API_HOST}:{API_PORT}")
    print("[INFO] Debug mode:", "ON" if DEBUG else "OFF")
    print("[INFO] API Documentation: http://localhost:8000/docs")
    print("=" * 50)
    
    uvicorn.run(
        "main:app",
        host=API_HOST,
        port=API_PORT,
        reload=DEBUG,
        log_level="info" if DEBUG else "warning"
    )
