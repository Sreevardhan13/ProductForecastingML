import os
from dotenv import load_dotenv

load_dotenv()

# API Configuration
API_HOST = os.getenv("API_HOST", "0.0.0.0")
API_PORT = int(os.getenv("API_PORT", 8000))
DEBUG = os.getenv("DEBUG", "True").lower() == "true"

# Frontend Configuration
FRONTEND_URL = os.getenv("REACT_APP_API_URL", "http://localhost:3000")

# File Upload Configuration
MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE", 52428800))  # 50MB
ALLOWED_EXTENSIONS = ['.csv']

# CORS Configuration
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(',')

# Model Configuration
MODEL_SAVE_PATH = os.getenv("MODEL_SAVE_PATH", "./models")

# Dataset Configuration
# Comma separated list of directories to search for predefined datasets
DATA_DIRECTORIES = [
    path.strip() for path in os.getenv("DATA_DIRECTORIES", "./data,.").split(',') if path.strip()
]

# ML Model Parameters
RANDOM_FOREST_PARAMS = {
    'n_estimators': 100,
    'random_state': 42,
    'max_depth': 10
}

XGBOOST_PARAMS = {
    'n_estimators': 100,
    'random_state': 42,
    'max_depth': 6,
    'learning_rate': 0.1,
    'objective': 'reg:squarederror',
    'tree_method': 'hist',  # Options: 'hist', 'approx', 'exact', 'gpu_hist' (if GPU available)
    'subsample': 0.8,
    'colsample_bytree': 0.8,
    'min_child_weight': 3,
    'gamma': 0.1,
    'reg_alpha': 0.1,  # L1 regularization
    'reg_lambda': 1.0,  # L2 regularization
}

NEURAL_NETWORK_PARAMS = {
    'epochs': 50,
    'batch_size': 32,
    'learning_rate': 0.001,
    'validation_split': 0.2
}
