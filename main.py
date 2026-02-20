from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import pandas as pd
import numpy as np
import json
import io
from typing import List, Dict, Any
import os
from datetime import datetime, timedelta
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, r2_score
import xgboost as xgb
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout
from tensorflow.keras.optimizers import Adam
import config
import warnings
warnings.filterwarnings('ignore')
from pathlib import Path

app = FastAPI(title="Ecommerce Demand Forecasting API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables
df = None
dataset_type = None  # 'bigbasket' or 'flipkart'
models = {}
model_metrics = {}
# Persist metrics per dataset so users can view results across datasets
all_model_metrics = {
    'bigbasket': None,
    'flipkart': None
}
BASE_DIR = Path(__file__).parent.resolve()
DATA_DIRECTORIES = []
for directory in config.DATA_DIRECTORIES:
    dir_path = Path(directory)
    if not dir_path.is_absolute():
        dir_path = (BASE_DIR / dir_path).resolve()
    if dir_path.is_dir():
        DATA_DIRECTORIES.append(dir_path)
    else:
        # If a file path is provided directly, keep it
        if dir_path.exists():
            DATA_DIRECTORIES.append(dir_path)

def get_dataset_file_path(filename: str):
    """Return the first matching dataset path based on configured directories."""
    potential_paths = []

    for directory in DATA_DIRECTORIES:
        if directory.is_dir():
            candidate = directory / filename
        else:
            # directory is actually a file path
            candidate = directory

        potential_paths.append(candidate)
        if candidate.exists():
            return candidate

    # As a final fallback, look relative to BASE_DIR directly
    fallback = BASE_DIR / filename
    potential_paths.append(fallback)
    if fallback.exists():
        return fallback

    print(f"[ERROR] {filename} not found. Searched in: {[str(p) for p in potential_paths]}")
    return None

# Dataset storage for switching
datasets = {
    'bigbasket': None,
    'flipkart': None
}
current_dataset = None

# Pre-load both datasets on startup
def load_predefined_datasets():
    """Load both BigBasket and Flipkart datasets on startup"""
    global datasets, df, dataset_type, current_dataset
    
    try:
        print("[INFO] Starting dataset loading...")
        
        # Load BigBasket dataset
        bigbasket_path = get_dataset_file_path('BigBasket_Products.csv')
        if bigbasket_path is not None:
            print("[INFO] Loading BigBasket dataset...")
            print(f"       Source: {bigbasket_path}")
            bigbasket_df = pd.read_csv(bigbasket_path)
            print(f"   Raw BigBasket data shape: {bigbasket_df.shape}")
            bigbasket_df, detected_type = detect_and_standardize_dataset(bigbasket_df)
            print(f"   Detected type: {detected_type}")
            bigbasket_df = preprocess_data(bigbasket_df, 'bigbasket')
            datasets['bigbasket'] = bigbasket_df
            print(f"[SUCCESS] BigBasket dataset loaded: {bigbasket_df.shape[0]} products")
        else:
            print("[ERROR] BigBasket_Products.csv not found")
        
        # Load Flipkart dataset
        flipkart_path = get_dataset_file_path('flipkart_com-ecommerce_sample.csv')
        if flipkart_path is not None:
            print("[INFO] Loading Flipkart dataset...")
            print(f"       Source: {flipkart_path}")
            flipkart_df = pd.read_csv(flipkart_path)
            print(f"   Raw Flipkart data shape: {flipkart_df.shape}")
            flipkart_df, detected_type = detect_and_standardize_dataset(flipkart_df)
            print(f"   Detected type: {detected_type}")
            flipkart_df = preprocess_data(flipkart_df, 'flipkart')
            datasets['flipkart'] = flipkart_df
            print(f"[SUCCESS] Flipkart dataset loaded: {flipkart_df.shape[0]} products")
        else:
            print("[ERROR] flipkart_com-ecommerce_sample.csv not found")
            
        # Set default dataset to BigBasket if available
        if datasets['bigbasket'] is not None:
            df = datasets['bigbasket']
            dataset_type = 'bigbasket'
            current_dataset = 'bigbasket'
            print("[INFO] Default dataset set to BigBasket")
        elif datasets['flipkart'] is not None:
            df = datasets['flipkart']
            dataset_type = 'flipkart'
            current_dataset = 'flipkart'
            print("[INFO] Default dataset set to Flipkart")
        else:
            print("[ERROR] No datasets were successfully loaded")
            
    except Exception as e:
        print(f"[ERROR] Error loading predefined datasets: {e}")
        import traceback
        traceback.print_exc()

@app.get("/")
async def root():
    return {"message": "Ecommerce Demand Forecasting API", "status": "running"}

@app.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    """Upload and process the ecommerce dataset"""
    global df, dataset_type, datasets, current_dataset
    
    try:
        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="Only CSV files are allowed")
        
        # Read the CSV file
        contents = await file.read()
        temp_df = pd.read_csv(io.BytesIO(contents))
        
        # Detect dataset type and standardize columns
        temp_df, detected_type = detect_and_standardize_dataset(temp_df)
        
        # Data preprocessing
        temp_df = preprocess_data(temp_df, detected_type)
        
        # Store dataset in the appropriate slot
        datasets[detected_type] = temp_df
        current_dataset = detected_type
        df = temp_df
        dataset_type = detected_type
        
        return {
            "message": f"Dataset uploaded successfully ({detected_type.title()} format)",
            "dataset_type": detected_type,
            "shape": temp_df.shape,
            "categories": temp_df['category'].unique().tolist(),
            "essential_columns": get_essential_columns(detected_type),
            "available_datasets": [k for k, v in datasets.items() if v is not None]
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing file: {str(e)}")

def detect_and_standardize_dataset(df: pd.DataFrame) -> tuple:
    """Detect dataset type and standardize columns"""
    global dataset_type
    
    # Check for BigBasket format
    bigbasket_columns = ['product', 'category', 'sub_category', 'brand', 'sale_price', 'market_price', 'type', 'rating']
    if all(col in df.columns for col in bigbasket_columns):
        dataset_type = 'bigbasket'
        return df, dataset_type
    
    # Check for Flipkart format
    flipkart_columns = ['product_name', 'product_category_tree', 'retail_price', 'discounted_price', 'brand', 'product_rating']
    if all(col in df.columns for col in flipkart_columns):
        dataset_type = 'flipkart'
        # Standardize Flipkart columns to match BigBasket format
        df_standardized = pd.DataFrame()
        
        # Map Flipkart columns to standard format
        df_standardized['product'] = df['product_name']
        df_standardized['category'] = df['product_category_tree'].str.extract(r'"([^"]*)"').iloc[:, 0].fillna('Unknown')
        df_standardized['sub_category'] = df['product_category_tree'].str.extract(r'>> ([^>>]*)$').iloc[:, 0].fillna('Unknown')
        df_standardized['brand'] = df['brand'].fillna('Unknown')
        df_standardized['sale_price'] = pd.to_numeric(df['discounted_price'], errors='coerce')
        df_standardized['market_price'] = pd.to_numeric(df['retail_price'], errors='coerce')
        df_standardized['type'] = df['product_category_tree'].str.extract(r'>> ([^>>]*)$').iloc[:, 0].fillna('Unknown')
        df_standardized['rating'] = pd.to_numeric(df['product_rating'], errors='coerce')
        df_standardized['description'] = df.get('description', '')
        
        # Clean up category names
        df_standardized['category'] = df_standardized['category'].str.replace('>>', '>').str.strip()
        df_standardized['sub_category'] = df_standardized['sub_category'].str.strip()
        
        return df_standardized, dataset_type
    
    # If neither format is detected, try to infer from available columns
    available_columns = df.columns.tolist()
    if 'product_name' in available_columns and 'retail_price' in available_columns:
        dataset_type = 'flipkart'
        # Try to standardize as Flipkart
        df_standardized = pd.DataFrame()
        df_standardized['product'] = df.get('product_name', 'Unknown')
        df_standardized['category'] = df.get('product_category_tree', 'Unknown').str.extract(r'"([^"]*)"').iloc[:, 0].fillna('Unknown')
        df_standardized['sub_category'] = df_standardized['category']
        df_standardized['brand'] = df.get('brand', 'Unknown')
        df_standardized['sale_price'] = pd.to_numeric(df.get('discounted_price', df.get('retail_price', 0)), errors='coerce')
        df_standardized['market_price'] = pd.to_numeric(df.get('retail_price', 0), errors='coerce')
        df_standardized['type'] = df_standardized['category']
        df_standardized['rating'] = pd.to_numeric(df.get('product_rating', 0), errors='coerce')
        df_standardized['description'] = df.get('description', '')
        
        return df_standardized, dataset_type
    
    raise HTTPException(status_code=400, detail="Unsupported dataset format. Please use BigBasket or Flipkart format.")

def get_essential_columns(dataset_type: str) -> dict:
    """Get essential columns for display based on dataset type"""
    if dataset_type == 'bigbasket':
        return {
            "product": "Product Name",
            "category": "Category", 
            "sub_category": "Sub Category",
            "brand": "Brand",
            "sale_price": "Sale Price",
            "market_price": "Market Price",
            "rating": "Rating",
            "type": "Product Type"
        }
    elif dataset_type == 'flipkart':
        return {
            "product": "Product Name",
            "category": "Category",
            "sub_category": "Sub Category", 
            "brand": "Brand",
            "sale_price": "Discounted Price",
            "market_price": "Retail Price",
            "rating": "Rating",
            "type": "Product Type"
        }
    return {}

def preprocess_data(df: pd.DataFrame, dataset_type: str = 'bigbasket') -> pd.DataFrame:
    """Preprocess the dataset for machine learning"""
    # Remove rows with missing critical data
    df = df.dropna(subset=['sale_price', 'market_price', 'rating'])
    
    # Convert price columns to numeric
    df['sale_price'] = pd.to_numeric(df['sale_price'], errors='coerce')
    df['market_price'] = pd.to_numeric(df['market_price'], errors='coerce')
    df['rating'] = pd.to_numeric(df['rating'], errors='coerce')
    
    # Handle missing values
    df['sale_price'] = df['sale_price'].fillna(df['sale_price'].median())
    df['market_price'] = df['market_price'].fillna(df['market_price'].median())
    df['rating'] = df['rating'].fillna(df['rating'].median())
    
    # Calculate price discount percentage
    df['discount_percentage'] = ((df['market_price'] - df['sale_price']) / df['market_price']) * 100
    df['discount_percentage'] = df['discount_percentage'].fillna(0)
    
    # Create demand proxy (based on rating and price factors)
    df['demand_proxy'] = df['rating'] * (1 + df['discount_percentage'] / 100)
    
    # Encode categorical variables
    df['category_encoded'] = pd.Categorical(df['category']).codes
    df['brand_encoded'] = pd.Categorical(df['brand']).codes
    df['type_encoded'] = pd.Categorical(df['type']).codes
    
    return df

@app.get("/datasets")
async def get_available_datasets():
    """Get list of available datasets"""
    available = {}
    for name, dataset in datasets.items():
        if dataset is not None:
            available[name] = {
                "name": name.title(),
                "size": len(dataset),
                "categories": dataset['category'].unique().tolist()[:10],  # First 10 categories
                "is_current": name == current_dataset
            }
    return {"datasets": available, "current": current_dataset}

@app.post("/switch-dataset/{dataset_name}")
async def switch_dataset(dataset_name: str):
    """Switch to a different dataset"""
    global df, dataset_type, current_dataset
    
    if dataset_name not in datasets:
        raise HTTPException(status_code=400, detail=f"Dataset '{dataset_name}' not found")
    
    if datasets[dataset_name] is None:
        raise HTTPException(status_code=400, detail=f"Dataset '{dataset_name}' is not loaded")
    
    # Switch to the requested dataset
    df = datasets[dataset_name]
    dataset_type = dataset_name
    current_dataset = dataset_name
    
    # Clear existing models when switching datasets
    models.clear()
    model_metrics.clear()
    
    return {
        "message": f"Switched to {dataset_name.title()} dataset",
        "dataset_type": dataset_name,
        "shape": df.shape,
        "categories": df['category'].unique().tolist()
    }

@app.get("/categories")
async def get_categories():
    """Get unique categories from the current dataset"""
    if df is None:
        raise HTTPException(status_code=400, detail="No dataset loaded")
    
    categories = df['category'].unique().tolist()
    subcategories = df.groupby('category')['sub_category'].unique().to_dict()
    
    return {
        "categories": categories,
        "subcategories": {k: v.tolist() for k, v in subcategories.items()}
    }

@app.get("/analytics")
async def get_analytics():
    """Get basic analytics about the current dataset"""
    if df is None:
        raise HTTPException(status_code=400, detail="No dataset loaded")
    
    # Generate chart data
    category_counts = df['category'].value_counts().head(10)
    category_distribution = [{"name": cat, "value": int(count)} for cat, count in category_counts.items()]
    
    # Price distribution (create price ranges)
    price_ranges = [
        (0, 100, "0-100"),
        (100, 500, "100-500"), 
        (500, 1000, "500-1000"),
        (1000, 2000, "1000-2000"),
        (2000, 5000, "2000-5000"),
        (5000, float('inf'), "5000+")
    ]
    price_distribution = []
    for min_price, max_price, label in price_ranges:
        if max_price == float('inf'):
            count = len(df[(df['sale_price'] >= min_price)])
        else:
            count = len(df[(df['sale_price'] >= min_price) & (df['sale_price'] < max_price)])
        price_distribution.append({"range": label, "count": int(count)})
    
    # Rating distribution
    rating_ranges = [
        (0, 1, "0-1"),
        (1, 2, "1-2"),
        (2, 3, "2-3"), 
        (3, 4, "3-4"),
        (4, 5, "4-5")
    ]
    rating_distribution = []
    for min_rating, max_rating, label in rating_ranges:
        count = len(df[(df['rating'] >= min_rating) & (df['rating'] < max_rating)])
        rating_distribution.append({"rating": label, "count": int(count)})
    
    analytics = {
        "dataset_type": dataset_type,
        "total_products": len(df),
        "categories_count": df['category'].nunique(),
        "brands_count": df['brand'].nunique(),
        "price_stats": {
            "min_sale_price": float(df['sale_price'].min()),
            "max_sale_price": float(df['sale_price'].max()),
            "avg_sale_price": float(df['sale_price'].mean()),
            "median_sale_price": float(df['sale_price'].median())
        },
        "rating_stats": {
            "min_rating": float(df['rating'].min()),
            "max_rating": float(df['rating'].max()),
            "avg_rating": float(df['rating'].mean()),
            "median_rating": float(df['rating'].median())
        },
        "top_categories": df['category'].value_counts().head(10).to_dict(),
        "top_brands": df['brand'].value_counts().head(10).to_dict(),
        "essential_columns": get_essential_columns(dataset_type),
        # Chart data for frontend
        "categoryDistribution": category_distribution,
        "priceDistribution": price_distribution,
        "ratingDistribution": rating_distribution
    }
    
    return analytics

@app.get("/dataset-info")
async def get_dataset_info():
    """Get information about the current dataset"""
    if df is None:
        raise HTTPException(status_code=400, detail="No dataset uploaded")
    
    return {
        "dataset_type": dataset_type,
        "total_rows": len(df),
        "columns": df.columns.tolist(),
        "essential_columns": get_essential_columns(dataset_type),
        "sample_data": df.head(5).to_dict('records'),
        "available_datasets": [k for k, v in datasets.items() if v is not None]
    }


@app.post("/train")
async def train_models():
    """Train multiple ML models for demand forecasting"""
    if df is None:
        raise HTTPException(status_code=400, detail="No dataset uploaded")
    
    try:
        # Prepare features and target
        feature_columns = ['sale_price', 'market_price', 'discount_percentage', 'rating', 'category_encoded', 'brand_encoded', 'type_encoded']
        X = df[feature_columns].fillna(0)
        y = df['demand_proxy']
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        # Train Random Forest
        rf_model = RandomForestRegressor(n_estimators=100, random_state=42)
        rf_model.fit(X_train, y_train)
        rf_pred = rf_model.predict(X_test)
        rf_mse = mean_squared_error(y_test, rf_pred)
        rf_r2 = r2_score(y_test, rf_pred)
        
        # Calculate accuracy percentage (R² score as percentage)
        rf_accuracy = max(0, min(100, rf_r2 * 100))  # Clamp between 0-100%
        
        # Train XGBoost with enhanced configuration
        xgb_params = config.XGBOOST_PARAMS.copy()
        xgb_params.update({
            'objective': 'reg:squarederror',
            'tree_method': 'hist',  # Faster training
            'subsample': 0.8,  # Prevent overfitting
            'colsample_bytree': 0.8,  # Feature sampling
            'min_child_weight': 3,
            'gamma': 0.1,
            'reg_alpha': 0.1,  # L1 regularization
            'reg_lambda': 1.0,  # L2 regularization
        })
        
        xgb_model = xgb.XGBRegressor(**xgb_params)
        
        # Train with early stopping for better generalization
        # Handle different XGBoost API versions
        try:
            import xgboost as xgb_check
            xgb_version = tuple(map(int, xgb_check.__version__.split('.')[:2]))
            
            # XGBoost 3.0+ uses callbacks parameter
            if xgb_version >= (3, 0):
                from xgboost.callback import EarlyStopping
                xgb_model.fit(
                    X_train, y_train,
                    eval_set=[(X_test, y_test)],
                    callbacks=[EarlyStopping(rounds=10)],
                    verbose=False
                )
            # XGBoost 1.3.0 - 2.x uses callbacks with different import
            elif xgb_version >= (1, 3):
                try:
                    from xgboost import callback
                    xgb_model.fit(
                        X_train, y_train,
                        eval_set=[(X_test, y_test)],
                        callbacks=[callback.EarlyStopping(rounds=10)],
                        verbose=False
                    )
                except (ImportError, AttributeError):
                    # Fallback: use early_stopping_rounds for 1.0-1.2
                    xgb_model.fit(
                        X_train, y_train,
                        eval_set=[(X_test, y_test)],
                        early_stopping_rounds=10,
                        verbose=False
                    )
            # XGBoost 1.0.0 - 1.2.x uses early_stopping_rounds directly
            else:
                xgb_model.fit(
                    X_train, y_train,
                    eval_set=[(X_test, y_test)],
                    early_stopping_rounds=10,
                    verbose=False
                )
        except Exception as e:
            # Final fallback: train without early stopping
            print(f"Warning: Could not use early stopping: {e}. Training without early stopping.")
            xgb_model.fit(X_train, y_train, verbose=False)
        
        xgb_pred = xgb_model.predict(X_test)
        xgb_mse = mean_squared_error(y_test, xgb_pred)
        xgb_r2 = r2_score(y_test, xgb_pred)
        
        # Calculate accuracy percentage (R² score as percentage)
        xgb_accuracy = max(0, min(100, xgb_r2 * 100))  # Clamp between 0-100%
        
        # Get feature importance for XGBoost
        xgb_feature_importance = dict(zip(
            feature_columns,
            xgb_model.feature_importances_.tolist()
        ))
        
        # Train Neural Network
        nn_model = Sequential([
            Dense(64, activation='relu', input_shape=(X_train.shape[1],)),
            Dropout(0.2),
            Dense(32, activation='relu'),
            Dropout(0.2),
            Dense(16, activation='relu'),
            Dense(1)
        ])
        
        nn_model.compile(optimizer=Adam(learning_rate=0.001), loss='mse', metrics=['mae'])
        nn_model.fit(X_train, y_train, epochs=50, batch_size=32, validation_split=0.2, verbose=0)
        nn_pred = nn_model.predict(X_test, verbose=0).flatten()
        nn_mse = mean_squared_error(y_test, nn_pred)
        nn_r2 = r2_score(y_test, nn_pred)
        
        # Calculate accuracy percentage (R² score as percentage)
        nn_accuracy = max(0, min(100, nn_r2 * 100))  # Clamp between 0-100%
        
        # Store models and metrics
        models['random_forest'] = rf_model
        models['xgboost'] = xgb_model
        models['neural_network'] = nn_model
        
        model_metrics['random_forest'] = {
            'mse': float(rf_mse), 
            'r2': float(rf_r2),
            'accuracy_percentage': float(rf_accuracy)
        }
        # Get best iteration (handles different XGBoost versions)
        try:
            best_iter = getattr(xgb_model, 'best_iteration', None)
            if best_iter is None:
                best_iter = xgb_params['n_estimators']
        except:
            best_iter = xgb_params['n_estimators']
        
        model_metrics['xgboost'] = {
            'mse': float(xgb_mse), 
            'r2': float(xgb_r2),
            'accuracy_percentage': float(xgb_accuracy),
            'feature_importance': xgb_feature_importance,
            'best_iteration': int(best_iter) if best_iter else xgb_params['n_estimators']
        }
        model_metrics['neural_network'] = {
            'mse': float(nn_mse), 
            'r2': float(nn_r2),
            'accuracy_percentage': float(nn_accuracy)
        }
        
        best_model_name = max(model_metrics.keys(), key=lambda x: model_metrics[x]['r2'])
        best_accuracy = model_metrics[best_model_name]['accuracy_percentage']
        
        # Persist metrics for the current dataset for cross-dataset analytics
        try:
            if current_dataset in all_model_metrics:
                all_model_metrics[current_dataset] = model_metrics.copy()
        except Exception:
            pass

        return {
            "message": "Models trained successfully",
            "metrics": model_metrics,
            "best_model": best_model_name,
            "best_model_accuracy": best_accuracy,
            "xgboost_info": {
                "feature_importance": xgb_feature_importance,
                "best_iteration": model_metrics['xgboost']['best_iteration'],
                "parameters_used": xgb_params
            }
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error training models: {str(e)}")

@app.post("/forecast")
async def forecast_demand(request: Dict[str, Any]):
    """Generate demand forecasts for given parameters"""
    if not models:
        raise HTTPException(status_code=400, detail="Models not trained. Please train models first.")
    
    try:
        # Extract parameters
        category = request.get('category')
        price_range = request.get('price_range', {'min': 0, 'max': 10000})
        rating_threshold = request.get('rating_threshold', 3.0)
        model_type = request.get('model_type', 'best')
        
        # Filter data based on parameters
        filtered_df = df.copy()
        if category:
            filtered_df = filtered_df[filtered_df['category'] == category]
        
        filtered_df = filtered_df[
            (filtered_df['sale_price'] >= price_range['min']) &
            (filtered_df['sale_price'] <= price_range['max']) &
            (filtered_df['rating'] >= rating_threshold)
        ]
        
        if len(filtered_df) == 0:
            raise HTTPException(status_code=400, detail="No products match the criteria")
        
        # Prepare features for prediction
        feature_columns = ['sale_price', 'market_price', 'discount_percentage', 'rating', 'category_encoded', 'brand_encoded', 'type_encoded']
        X = filtered_df[feature_columns].fillna(0)
        
        # Generate predictions using the best model
        if model_type == 'best':
            best_model_name = max(model_metrics.keys(), key=lambda x: model_metrics[x]['r2'])
            model = models[best_model_name]
        else:
            model = models[model_type]
        
        if model_type == 'neural_network':
            predictions = model.predict(X, verbose=0).flatten()
        else:
            predictions = model.predict(X)
        
        # Create results
        results = []
        for i, (_, row) in enumerate(filtered_df.iterrows()):
            results.append({
                'product': row['product'],
                'category': row['category'],
                'brand': row['brand'],
                'sale_price': float(row['sale_price']),
                'rating': float(row['rating']),
                'predicted_demand': float(predictions[i]),
                'discount_percentage': float(row['discount_percentage'])
            })
        
        # Sort by predicted demand
        results.sort(key=lambda x: x['predicted_demand'], reverse=True)
        
        return {
            "predictions": results[:100],  # Return top 100 predictions
            "model_used": model_type if model_type != 'best' else best_model_name,
            "total_products_analyzed": len(filtered_df),
            "model_metrics": model_metrics
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating forecasts: {str(e)}")

@app.get("/models/metrics")
async def get_model_metrics():
    """Get performance metrics for all trained models"""
    return model_metrics

@app.get("/models/metrics/all")
async def get_all_model_metrics():
    """Get MSE and R² metrics for each dataset (if trained)."""
    summary = {}
    for dataset_name in ["bigbasket", "flipkart"]:
        metrics = all_model_metrics.get(dataset_name)
        if metrics:
            summary[dataset_name] = metrics
        else:
            summary[dataset_name] = {
                "status": "not_trained",
                "message": f"Models not trained yet for {dataset_name}. Train after switching to this dataset."
            }
    return {"datasets": summary, "current": current_dataset}

@app.get("/models/accuracy")
async def get_model_accuracy():
    """Get accuracy percentages for all trained models"""
    if not model_metrics:
        raise HTTPException(status_code=400, detail="Models not trained. Please train models first.")
    
    accuracy_data = {}
    for model_name, metrics in model_metrics.items():
        accuracy_data[model_name] = {
            'accuracy_percentage': metrics.get('accuracy_percentage', metrics.get('r2', 0) * 100),
            'r2_score': metrics.get('r2', 0),
            'mse': metrics.get('mse', 0)
        }
    
    # Find best model
    best_model = max(model_metrics.keys(), key=lambda x: model_metrics[x]['r2'])
    best_accuracy = model_metrics[best_model].get('accuracy_percentage', model_metrics[best_model].get('r2', 0) * 100)
    
    return {
        "models": accuracy_data,
        "best_model": best_model,
        "best_model_accuracy": best_accuracy,
        "summary": f"The best performing model is {best_model.replace('_', ' ').title()} with {best_accuracy:.2f}% accuracy"
    }

# Load datasets on startup (after all functions are defined)
load_predefined_datasets()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
