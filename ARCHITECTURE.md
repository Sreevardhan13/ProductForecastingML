# Product Forecasting ML - System Architecture

## Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        Browser[Web Browser<br/>localhost:3000]
        User[User]
    end

    subgraph "Frontend - React Application"
        App[App.js<br/>Main Application]
        Dashboard[Dashboard.js<br/>Overview & Stats]
        DataUpload[DataUpload.js<br/>CSV Upload]
        Analytics[Analytics.js<br/>Data Analysis]
        Forecasting[Forecasting.js<br/>ML Predictions]
        DatasetInfo[DatasetInfo.js<br/>Dataset Details]
        DatasetSwitcher[DatasetSwitcher.js<br/>Switch Datasets]
        APIService[api.js<br/>HTTP Client]
        
        App --> Dashboard
        App --> DataUpload
        App --> Analytics
        App --> Forecasting
        App --> DatasetInfo
        App --> DatasetSwitcher
        App --> APIService
    end

    subgraph "API Gateway - FastAPI"
        FastAPI[FastAPI Server<br/>localhost:8000]
        CORS[CORS Middleware]
        
        FastAPI --> CORS
    end

    subgraph "API Endpoints"
        EP1[POST /upload<br/>Upload Dataset]
        EP2[GET /analytics<br/>Get Analytics]
        EP3[GET /categories<br/>Get Categories]
        EP4[POST /train<br/>Train ML Models]
        EP5[POST /forecast<br/>Generate Predictions]
        EP6[GET /datasets<br/>List Datasets]
        EP7[POST /switch-dataset<br/>Switch Dataset]
        EP8[GET /dataset-info<br/>Dataset Info]
        EP9[GET /models/metrics<br/>Model Metrics]
    end

    subgraph "Backend Services"
        DataProcessor[Data Processing<br/>Pandas, NumPy]
        DataPreprocessor[Preprocessing<br/>Encoding, Cleaning]
        ModelTrainer[Model Training<br/>Train/Test Split]
        ModelEvaluator[Model Evaluation<br/>MSE, R² Score]
        PredictionEngine[Prediction Engine<br/>Forecast Generation]
    end

    subgraph "ML Models Layer"
        RFModel[Random Forest<br/>Regressor<br/>n_estimators: 100<br/>max_depth: 10]
        XGBModel[XGBoost<br/>Regressor<br/>n_estimators: 100<br/>learning_rate: 0.1]
        NNModel[Neural Network<br/>TensorFlow/Keras<br/>64-32-16-1<br/>Dropout: 0.2]
        
        ModelComparator[Model Comparator<br/>Select Best Model<br/>by R² Score]
    end

    subgraph "Data Storage"
        CSV1[BigBasket_Products.csv<br/>Predefined Dataset]
        CSV2[flipkart_com-ecommerce_sample.csv<br/>Predefined Dataset]
        CSV3[Uploaded CSV Files<br/>User Datasets]
        ModelsStorage[./models/<br/>Saved ML Models]
    end

    subgraph "Configuration"
        Config[config.py<br/>API Config<br/>ML Parameters]
    end

    User --> Browser
    Browser --> App
    
    APIService --> FastAPI
    
    FastAPI --> EP1
    FastAPI --> EP2
    FastAPI --> EP3
    FastAPI --> EP4
    FastAPI --> EP5
    FastAPI --> EP6
    FastAPI --> EP7
    FastAPI --> EP8
    FastAPI --> EP9
    
    EP1 --> DataProcessor
    EP2 --> DataProcessor
    EP3 --> DataProcessor
    EP4 --> ModelTrainer
    EP5 --> PredictionEngine
    
    DataProcessor --> DataPreprocessor
    DataPreprocessor --> CSV1
    DataPreprocessor --> CSV2
    DataPreprocessor --> CSV3
    
    ModelTrainer --> RFModel
    ModelTrainer --> XGBModel
    ModelTrainer --> NNModel
    
    RFModel --> ModelEvaluator
    XGBModel --> ModelEvaluator
    NNModel --> ModelEvaluator
    
    ModelEvaluator --> ModelComparator
    ModelComparator --> ModelsStorage
    
    PredictionEngine --> RFModel
    PredictionEngine --> XGBModel
    PredictionEngine --> NNModel
    PredictionEngine --> ModelComparator
    
    Config --> ModelTrainer
    Config --> RFModel
    Config --> XGBModel
    Config --> NNModel
    
    style Browser fill:#e1f5ff
    style App fill:#e1f5ff
    style FastAPI fill:#fff4e1
    style RFModel fill:#ffe1f5
    style XGBModel fill:#ffe1f5
    style NNModel fill:#ffe1f5
    style ModelComparator fill:#ffe1f5
    style CSV1 fill:#e8f5e9
    style CSV2 fill:#e8f5e9
    style CSV3 fill:#e8f5e9
```

## Detailed Component Architecture

```mermaid
graph LR
    subgraph "Frontend Components"
        direction TB
        FC1[Dashboard<br/>- Overview Cards<br/>- Key Metrics<br/>- Quick Stats]
        FC2[Data Upload<br/>- CSV File Upload<br/>- File Validation<br/>- Upload Status]
        FC3[Analytics<br/>- Statistical Analysis<br/>- Data Visualizations<br/>- Category Breakdown]
        FC4[Forecasting<br/>- Parameter Selection<br/>- Model Selection<br/>- Prediction Results]
        FC5[Dataset Info<br/>- Dataset Statistics<br/>- Column Information<br/>- Data Preview]
        FC6[Dataset Switcher<br/>- Switch Between Datasets<br/>- BigBasket/Flipkart]
    end

    subgraph "Backend Processing Pipeline"
        direction TB
        BP1[Data Ingestion<br/>CSV Reading]
        BP2[Data Detection<br/>Dataset Type Detection]
        BP3[Data Standardization<br/>Column Mapping]
        BP4[Data Preprocessing<br/>- Encoding<br/>- Missing Values<br/>- Feature Engineering]
        BP5[Feature Extraction<br/>7 Features:<br/>- sale_price<br/>- market_price<br/>- discount_percentage<br/>- rating<br/>- category_encoded<br/>- brand_encoded<br/>- type_encoded]
        
        BP1 --> BP2
        BP2 --> BP3
        BP3 --> BP4
        BP4 --> BP5
    end

    subgraph "ML Pipeline"
        direction TB
        ML1[Train/Test Split<br/>80/20 Split]
        ML2[Model Training<br/>Parallel Training]
        ML3[Model Evaluation<br/>MSE & R² Metrics]
        ML4[Model Selection<br/>Best R² Score]
        ML5[Prediction<br/>Demand Forecast]
        
        ML1 --> ML2
        ML2 --> ML3
        ML3 --> ML4
        ML4 --> ML5
    end

    FC1 --> BP1
    FC2 --> BP1
    FC3 --> BP5
    FC4 --> ML5
    FC5 --> BP5
    FC6 --> BP2
    
    BP5 --> ML1
```

## Data Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant FastAPI
    participant DataProcessor
    participant ModelTrainer
    participant MLModels
    participant PredictionEngine

    User->>Frontend: Upload CSV File
    Frontend->>FastAPI: POST /upload
    FastAPI->>DataProcessor: Process CSV
    DataProcessor->>DataProcessor: Preprocess & Encode
    DataProcessor-->>FastAPI: Processed DataFrame
    FastAPI-->>Frontend: Upload Success
    
    User->>Frontend: Click "Train Models"
    Frontend->>FastAPI: POST /train
    FastAPI->>ModelTrainer: Train All Models
    ModelTrainer->>MLModels: Train Random Forest
    ModelTrainer->>MLModels: Train XGBoost
    ModelTrainer->>MLModels: Train Neural Network
    MLModels-->>ModelTrainer: Model Metrics (MSE, R²)
    ModelTrainer->>ModelTrainer: Compare & Select Best
    ModelTrainer-->>FastAPI: Training Results
    FastAPI-->>Frontend: Model Metrics
    
    User->>Frontend: Generate Forecast (Parameters)
    Frontend->>FastAPI: POST /forecast
    FastAPI->>PredictionEngine: Generate Predictions
    PredictionEngine->>MLModels: Use Best Model
    MLModels-->>PredictionEngine: Predictions
    PredictionEngine-->>FastAPI: Forecast Results
    FastAPI-->>Frontend: Forecast Data
    Frontend-->>User: Display Results
```

## ML Models Architecture

```mermaid
graph TB
    subgraph "Input Features"
        F1[sale_price]
        F2[market_price]
        F3[discount_percentage]
        F4[rating]
        F5[category_encoded]
        F6[brand_encoded]
        F7[type_encoded]
    end

    subgraph "Random Forest Model"
        RF[Random Forest<br/>Regressor<br/>100 Decision Trees<br/>Max Depth: 10]
        RFOut[Predictions]
        RFMetrics[MSE: X<br/>R²: Y]
    end

    subgraph "XGBoost Model"
        XGB[XGBoost<br/>Regressor<br/>Gradient Boosting<br/>Learning Rate: 0.1]
        XGBOut[Predictions]
        XGBMetrics[MSE: X<br/>R²: Y]
    end

    subgraph "Neural Network Model"
        NN[Sequential Model]
        NN1[Dense Layer<br/>64 neurons<br/>ReLU + Dropout 0.2]
        NN2[Dense Layer<br/>32 neurons<br/>ReLU + Dropout 0.2]
        NN3[Dense Layer<br/>16 neurons<br/>ReLU]
        NN4[Output Layer<br/>1 neuron<br/>Linear]
        NNOut[Predictions]
        NNMetrics[MSE: X<br/>R²: Y]
        
        NN --> NN1
        NN1 --> NN2
        NN2 --> NN3
        NN3 --> NN4
    end

    subgraph "Model Comparison"
        Comparator[Select Best Model<br/>Highest R² Score]
        BestModel[Best Model Selected]
    end

    F1 --> RF
    F2 --> RF
    F3 --> RF
    F4 --> RF
    F5 --> RF
    F6 --> RF
    F7 --> RF
    
    F1 --> XGB
    F2 --> XGB
    F3 --> XGB
    F4 --> XGB
    F5 --> XGB
    F6 --> XGB
    F7 --> XGB
    
    F1 --> NN
    F2 --> NN
    F3 --> NN
    F4 --> NN
    F5 --> NN
    F6 --> NN
    F7 --> NN
    
    RF --> RFOut
    RFOut --> RFMetrics
    
    XGB --> XGBOut
    XGBOut --> XGBMetrics
    
    NN4 --> NNOut
    NNOut --> NNMetrics
    
    RFMetrics --> Comparator
    XGBMetrics --> Comparator
    NNMetrics --> Comparator
    
    Comparator --> BestModel
    
    style RF fill:#ffcccc
    style XGB fill:#ccffcc
    style NN fill:#ccccff
    style Comparator fill:#ffffcc
```

## Technology Stack

### Frontend
- **React 18** - UI Framework
- **Ant Design** - UI Component Library
- **Recharts** - Data Visualization
- **Axios** - HTTP Client

### Backend
- **FastAPI** - Web Framework
- **Python 3.x** - Programming Language

### Machine Learning
- **Scikit-learn** - Random Forest Regressor
- **XGBoost** - Gradient Boosting Regressor
- **TensorFlow/Keras** - Deep Learning Neural Network
- **Pandas** - Data Processing
- **NumPy** - Numerical Computing

### Data Processing
- **Pandas** - DataFrame Operations
- **Joblib** - Model Serialization
- **CSV** - Data Format

### Configuration
- **python-dotenv** - Environment Variables
- **config.py** - Centralized Configuration

## System Characteristics

- **RESTful API** - Standard HTTP methods (GET, POST)
- **CORS Enabled** - Cross-origin resource sharing for frontend-backend communication
- **Multi-Model Approach** - Three different ML algorithms for robust predictions
- **Automatic Model Selection** - Best model selected based on R² score
- **Dataset Switching** - Support for multiple datasets (BigBasket, Flipkart)
- **Real-time Predictions** - On-demand forecasting with parameter customization


