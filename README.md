# Ecommerce Demand Forecasting ML Website

A comprehensive machine learning-powered demand forecasting system for ecommerce products with a modern web interface.

## Features

- **Data Analysis**: Comprehensive analysis of ecommerce product dataset
- **Multiple ML Models**: Random Forest, XGBoost, and Neural Network models
- **Interactive Dashboard**: Real-time forecasting with visualizations
- **Category-wise Forecasting**: Predict demand by product categories
- **Price Optimization**: Analyze price impact on demand
- **Rating Analysis**: Understand customer rating effects on demand

## Tech Stack

### Backend
- FastAPI (Python web framework)
- Scikit-learn, XGBoost, TensorFlow (ML models)
- Pandas, NumPy (Data processing)
- Plotly (Visualizations)

### Frontend
- React 18
- Ant Design (UI components)
- Recharts (Data visualization)
- Axios (API calls)

## Installation

### Quick Start (Windows)
```bash
# 1. Install Python dependencies
pip install -r requirements.txt

# 2. Install Node.js dependencies
npm install

# 3. Start the full application (both backend and frontend)
start_full_app.bat
```

### Manual Setup

#### Backend Setup
```bash
# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the server
python start_server.py
# OR
uvicorn main:app --reload
```

#### Frontend Setup
```bash
# Install dependencies
npm install

# Start development server
npm start
```

### Alternative Start Methods
- **Backend only**: Run `start_backend.bat` (Windows) or `python start_server.py`
- **Frontend only**: Run `start_frontend.bat` (Windows) or `npm start`
- **Full app**: Run `start_full_app.bat` (Windows)

## Usage

### Step-by-Step Guide

1. **Start the Application**
   - Run `start_full_app.bat` or start backend and frontend separately
   - Backend: http://localhost:8000
   - Frontend: http://localhost:3000

2. **Upload Dataset**
   - Navigate to the "Data Upload" section
   - Upload your BigBasket CSV file
   - Wait for data processing to complete

3. **View Analytics**
   - Go to "Analytics" section to explore data insights
   - Train ML models by clicking "Train ML Models"
   - View model performance metrics

4. **Generate Forecasts**
   - Navigate to "Forecasting" section
   - Select parameters (category, price range, rating threshold)
   - Choose ML model or use "Best Model"
   - Click "Generate Forecast" to get predictions

5. **Analyze Results**
   - View top-performing products
   - Analyze demand vs price charts
   - Export results for further analysis

### Features Overview

- **Dashboard**: Overview of dataset statistics and key metrics
- **Data Upload**: Upload and validate BigBasket CSV files
- **Analytics**: Interactive charts and data insights
- **Forecasting**: ML-powered demand predictions
- **Model Training**: Train multiple ML models (Random Forest, XGBoost, Neural Networks)

## API Endpoints

- `GET /` - Health check
- `POST /upload` - Upload dataset
- `GET /categories` - Get product categories
- `POST /forecast` - Generate demand forecasts
- `GET /analytics` - Get analytics data

## Dataset Format

The system expects a CSV file with the following columns:
- index: Product ID
- product: Product name
- category: Product category
- sub_category: Product subcategory
- brand: Brand name
- sale_price: Current sale price
- market_price: Market price
- type: Product type
- rating: Customer rating
- description: Product description

## Testing Your Setup

Run the test script to verify everything is working:
```bash
python test_setup.py
```

This will check:
- ✅ Required Python packages
- ✅ Required Node.js packages
- ✅ All necessary files
- ✅ Backend startup capability

## Troubleshooting

### Common Issues

**Backend won't start:**
- Check if Python dependencies are installed: `pip install -r requirements.txt`
- Verify Python version (3.8+ required)
- Check if port 8000 is available

**Frontend won't start:**
- Check if Node.js dependencies are installed: `npm install`
- Verify Node.js version (14+ required)
- Check if port 3000 is available

**Dataset upload fails:**
- Ensure CSV file has required columns
- Check file size (max 50MB)
- Verify file format (UTF-8 encoding recommended)

**ML models fail to train:**
- Ensure dataset is uploaded successfully
- Check if dataset has sufficient data
- Verify all required columns have valid data

**CORS errors:**
- Backend and frontend must be running on specified ports
- Check browser console for detailed error messages

### Getting Help

1. Run `python test_setup.py` to diagnose issues
2. Check browser console for frontend errors
3. Check terminal output for backend errors
4. Ensure all dependencies are properly installed

## Project Structure

```
BigBasket_Products.csv          # Dataset file
main.py                         # FastAPI backend
start_server.py                 # Backend startup script
config.py                       # Configuration settings
requirements.txt                # Python dependencies
package.json                    # Node.js dependencies
start_full_app.bat              # Windows startup script
test_setup.py                   # Setup verification script

src/
├── App.js                      # Main React component
├── App.css                     # Main styles
├── index.js                    # React entry point
├── index.css                   # Global styles
└── components/
    ├── Dashboard.js            # Dashboard component
    ├── DataUpload.js           # Data upload component
    ├── Analytics.js            # Analytics component
    └── Forecasting.js          # Forecasting component

public/
├── index.html                  # HTML template
└── manifest.json               # PWA manifest
```
