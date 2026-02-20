#!/usr/bin/env python3
"""
Test script to verify the BigBasket Demand Forecasting setup
"""

import sys
import importlib
import subprocess
import os
from pathlib import Path

def test_python_packages():
    """Test if required Python packages are installed"""
    print("🔍 Testing Python packages...")
    
    required_packages = [
        'fastapi',
        'uvicorn',
        'pandas',
        'numpy',
        'scikit-learn',
        'xgboost',
        'tensorflow',
        'plotly'
    ]
    
    missing_packages = []
    
    for package in required_packages:
        try:
            importlib.import_module(package)
            print(f"  ✅ {package}")
        except ImportError:
            print(f"  ❌ {package} - NOT INSTALLED")
            missing_packages.append(package)
    
    if missing_packages:
        print(f"\n❌ Missing packages: {', '.join(missing_packages)}")
        print("Run: pip install -r requirements.txt")
        return False
    else:
        print("✅ All Python packages are installed!")
        return True

def test_node_packages():
    """Test if Node.js packages are installed"""
    print("\n🔍 Testing Node.js packages...")
    
    if not os.path.exists('node_modules'):
        print("❌ node_modules not found")
        print("Run: npm install")
        return False
    
    required_packages = [
        'react',
        'react-dom',
        'antd',
        'recharts',
        'axios'
    ]
    
    missing_packages = []
    
    for package in required_packages:
        package_path = Path(f'node_modules/{package}')
        if package_path.exists():
            print(f"  ✅ {package}")
        else:
            print(f"  ❌ {package} - NOT INSTALLED")
            missing_packages.append(package)
    
    if missing_packages:
        print(f"\n❌ Missing packages: {', '.join(missing_packages)}")
        print("Run: npm install")
        return False
    else:
        print("✅ All Node.js packages are installed!")
        return True

def test_files():
    """Test if required files exist"""
    print("\n🔍 Testing required files...")
    
    required_files = [
        'main.py',
        'requirements.txt',
        'package.json',
        'src/App.js',
        'src/components/Dashboard.js',
        'src/components/DataUpload.js',
        'src/components/Analytics.js',
        'src/components/Forecasting.js',
        'BigBasket_Products.csv'
    ]
    
    missing_files = []
    
    for file_path in required_files:
        if Path(file_path).exists():
            print(f"  ✅ {file_path}")
        else:
            print(f"  ❌ {file_path} - NOT FOUND")
            missing_files.append(file_path)
    
    if missing_files:
        print(f"\n❌ Missing files: {', '.join(missing_files)}")
        return False
    else:
        print("✅ All required files are present!")
        return True

def test_backend_start():
    """Test if backend can start"""
    print("\n🔍 Testing backend startup...")
    
    try:
        # Import main module to test for syntax errors
        import main
        print("  ✅ Backend imports successfully")
        
        # Test if FastAPI app can be created
        app = main.app
        print("  ✅ FastAPI app created successfully")
        
        return True
    except Exception as e:
        print(f"  ❌ Backend startup failed: {e}")
        return False

def main():
    print("🚀 BigBasket Demand Forecasting - Setup Test")
    print("=" * 50)
    
    tests = [
        test_files,
        test_python_packages,
        test_node_packages,
        test_backend_start
    ]
    
    results = []
    for test in tests:
        results.append(test())
    
    print("\n" + "=" * 50)
    print("📊 Test Results:")
    
    if all(results):
        print("🎉 All tests passed! Your setup is ready.")
        print("\n📝 Next steps:")
        print("1. Run 'start_full_app.bat' to start the application")
        print("2. Open http://localhost:3000 in your browser")
        print("3. Upload your BigBasket dataset")
        print("4. Start forecasting!")
    else:
        print("❌ Some tests failed. Please fix the issues above.")
        print("\n🔧 Common fixes:")
        print("- Run 'pip install -r requirements.txt' for Python packages")
        print("- Run 'npm install' for Node.js packages")
        print("- Make sure all files are in the correct locations")

if __name__ == "__main__":
    main()
