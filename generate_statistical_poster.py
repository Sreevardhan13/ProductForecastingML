"""
Statistical Analyzer Poster Generator
Generates comprehensive statistics and visualizations for the Product Forecasting ML project
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
import base64
from io import BytesIO
import warnings
warnings.filterwarnings('ignore')

# Set style
sns.set_style("whitegrid")
plt.rcParams['figure.figsize'] = (12, 8)
plt.rcParams['font.size'] = 10
plt.rcParams['axes.labelsize'] = 11
plt.rcParams['axes.titlesize'] = 13
plt.rcParams['xtick.labelsize'] = 9
plt.rcParams['ytick.labelsize'] = 9

# Configuration
BASE_DIR = Path(__file__).parent.resolve()
DATA_DIR = BASE_DIR / "data"
OUTPUT_DIR = BASE_DIR / "poster_output"
OUTPUT_DIR.mkdir(exist_ok=True)

def detect_and_standardize_dataset(df: pd.DataFrame) -> tuple:
    """Detect dataset type and standardize columns"""
    # Check for BigBasket format
    bigbasket_columns = ['product', 'category', 'sub_category', 'brand', 'sale_price', 'market_price', 'type', 'rating']
    if all(col in df.columns for col in bigbasket_columns):
        return df, 'bigbasket'
    
    # Check for Flipkart format
    flipkart_columns = ['product_name', 'product_category_tree', 'retail_price', 'discounted_price', 'brand', 'product_rating']
    if all(col in df.columns for col in flipkart_columns):
        df_standardized = pd.DataFrame()
        df_standardized['product'] = df['product_name']
        df_standardized['category'] = df['product_category_tree'].str.extract(r'"([^"]*)"').iloc[:, 0].fillna('Unknown')
        df_standardized['sub_category'] = df['product_category_tree'].str.extract(r'>> ([^>>]*)$').iloc[:, 0].fillna('Unknown')
        df_standardized['brand'] = df['brand'].fillna('Unknown')
        df_standardized['sale_price'] = pd.to_numeric(df['discounted_price'], errors='coerce')
        df_standardized['market_price'] = pd.to_numeric(df['retail_price'], errors='coerce')
        df_standardized['type'] = df['product_category_tree'].str.extract(r'>> ([^>>]*)$').iloc[:, 0].fillna('Unknown')
        df_standardized['rating'] = pd.to_numeric(df['product_rating'], errors='coerce')
        df_standardized['category'] = df_standardized['category'].str.replace('>>', '>').str.strip()
        df_standardized['sub_category'] = df_standardized['sub_category'].str.strip()
        return df_standardized, 'flipkart'
    
    raise ValueError("Unsupported dataset format")

def preprocess_data(df: pd.DataFrame, dataset_type: str = 'bigbasket') -> pd.DataFrame:
    """Preprocess the dataset"""
    df = df.dropna(subset=['sale_price', 'market_price', 'rating'])
    df['sale_price'] = pd.to_numeric(df['sale_price'], errors='coerce')
    df['market_price'] = pd.to_numeric(df['market_price'], errors='coerce')
    df['rating'] = pd.to_numeric(df['rating'], errors='coerce')
    df['sale_price'] = df['sale_price'].fillna(df['sale_price'].median())
    df['market_price'] = df['market_price'].fillna(df['market_price'].median())
    df['rating'] = df['rating'].fillna(df['rating'].median())
    df['discount_percentage'] = ((df['market_price'] - df['sale_price']) / df['market_price']) * 100
    df['discount_percentage'] = df['discount_percentage'].fillna(0)
    df['demand_proxy'] = df['rating'] * (1 + df['discount_percentage'] / 100)
    return df

def fig_to_base64(fig):
    """Convert matplotlib figure to base64 string"""
    buf = BytesIO()
    fig.savefig(buf, format='png', dpi=150, bbox_inches='tight')
    buf.seek(0)
    img_str = base64.b64encode(buf.read()).decode()
    buf.close()
    return img_str

def calculate_statistics(df):
    """Calculate comprehensive statistics"""
    numeric_cols = ['sale_price', 'market_price', 'rating', 'discount_percentage', 'demand_proxy']
    stats = {}
    
    for col in numeric_cols:
        if col in df.columns:
            data = df[col].dropna()
            stats[col] = {
                'mean': float(data.mean()),
                'median': float(data.median()),
                'mode': float(data.mode()[0]) if len(data.mode()) > 0 else None,
                'min': float(data.min()),
                'max': float(data.max()),
                'range': float(data.max() - data.min()),
                'std': float(data.std()),
                'count': int(len(data))
            }
    
    return stats

def create_histogram(df, column='sale_price', title='Price Distribution'):
    """Create histogram"""
    fig, ax = plt.subplots(figsize=(10, 6))
    data = df[column].dropna()
    ax.hist(data, bins=50, color='#667eea', edgecolor='black', alpha=0.7)
    ax.set_xlabel(column.replace('_', ' ').title())
    ax.set_ylabel('Frequency')
    ax.set_title(title, fontsize=14, fontweight='bold')
    ax.grid(True, alpha=0.3)
    img_str = fig_to_base64(fig)
    plt.close(fig)
    return img_str

def create_bar_chart(df, column='category', top_n=10, title='Top Categories'):
    """Create bar chart"""
    fig, ax = plt.subplots(figsize=(10, 6))
    counts = df[column].value_counts().head(top_n)
    colors = sns.color_palette("husl", len(counts))
    bars = ax.barh(range(len(counts)), counts.values, color=colors)
    ax.set_yticks(range(len(counts)))
    ax.set_yticklabels(counts.index, fontsize=9)
    ax.set_xlabel('Count')
    ax.set_title(title, fontsize=14, fontweight='bold')
    ax.grid(True, alpha=0.3, axis='x')
    # Add value labels
    for i, (idx, val) in enumerate(counts.items()):
        ax.text(val, i, f' {val}', va='center', fontsize=9)
    plt.tight_layout()
    img_str = fig_to_base64(fig)
    plt.close(fig)
    return img_str

def create_pie_chart(df, column='category', top_n=8, title='Category Distribution'):
    """Create pie chart"""
    fig, ax = plt.subplots(figsize=(10, 8))
    counts = df[column].value_counts().head(top_n)
    colors = sns.color_palette("Set3", len(counts))
    wedges, texts, autotexts = ax.pie(counts.values, labels=counts.index, autopct='%1.1f%%',
                                       colors=colors, startangle=90)
    for autotext in autotexts:
        autotext.set_color('black')
        autotext.set_fontweight('bold')
    ax.set_title(title, fontsize=14, fontweight='bold', pad=20)
    plt.tight_layout()
    img_str = fig_to_base64(fig)
    plt.close(fig)
    return img_str

def create_boxplot(df, column='sale_price', by='category', top_n=10, title='Price Distribution by Category'):
    """Create boxplot"""
    fig, ax = plt.subplots(figsize=(12, 6))
    top_categories = df[by].value_counts().head(top_n).index
    df_filtered = df[df[by].isin(top_categories)]
    
    # Prepare data for boxplot
    data_to_plot = [df_filtered[df_filtered[by] == cat][column].dropna().values 
                    for cat in top_categories]
    
    bp = ax.boxplot(data_to_plot, labels=top_categories, patch_artist=True)
    for patch in bp['boxes']:
        patch.set_facecolor('#667eea')
        patch.set_alpha(0.7)
    
    ax.set_xlabel(by.replace('_', ' ').title())
    ax.set_ylabel(column.replace('_', ' ').title())
    ax.set_title(title, fontsize=14, fontweight='bold')
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    img_str = fig_to_base64(fig)
    plt.close(fig)
    return img_str

def create_line_chart(df, title='Price Trends'):
    """Create line chart showing price trends"""
    fig, ax = plt.subplots(figsize=(12, 6))
    # Sample data for trend (using sorted prices)
    df_sorted = df.sort_values('sale_price')
    sample_size = min(1000, len(df_sorted))
    df_sample = df_sorted.iloc[::max(1, len(df_sorted)//sample_size)]
    
    ax.plot(range(len(df_sample)), df_sample['sale_price'].values, 
            label='Sale Price', color='#667eea', linewidth=2, alpha=0.7)
    ax.plot(range(len(df_sample)), df_sample['market_price'].values, 
            label='Market Price', color='#764ba2', linewidth=2, alpha=0.7)
    ax.set_xlabel('Product Index (Sorted by Price)')
    ax.set_ylabel('Price (₹)')
    ax.set_title(title, fontsize=14, fontweight='bold')
    ax.legend()
    ax.grid(True, alpha=0.3)
    plt.tight_layout()
    img_str = fig_to_base64(fig)
    plt.close(fig)
    return img_str

def create_scatter_plot(df, x='sale_price', y='rating', title='Price vs Rating Relationship'):
    """Create scatter plot"""
    fig, ax = plt.subplots(figsize=(10, 6))
    scatter = ax.scatter(df[x], df[y], alpha=0.5, c=df['discount_percentage'], 
                        cmap='viridis', s=30, edgecolors='black', linewidth=0.5)
    ax.set_xlabel(x.replace('_', ' ').title())
    ax.set_ylabel(y.replace('_', ' ').title())
    ax.set_title(title, fontsize=14, fontweight='bold')
    plt.colorbar(scatter, ax=ax, label='Discount %')
    ax.grid(True, alpha=0.3)
    plt.tight_layout()
    img_str = fig_to_base64(fig)
    plt.close(fig)
    return img_str

def generate_findings(df, stats):
    """Generate key findings"""
    findings = []
    
    # Finding 1: Price range
    price_mean = stats['sale_price']['mean']
    price_std = stats['sale_price']['std']
    price_min = stats['sale_price']['min']
    price_max = stats['sale_price']['max']
    findings.append(f"Most products (68%) fall in the price range ₹{price_mean - price_std:.0f} - ₹{price_mean + price_std:.0f} (mean ± 1 std)")
    
    # Finding 2: Top category
    top_category = df['category'].value_counts().index[0]
    top_cat_count = df['category'].value_counts().iloc[0]
    top_cat_pct = (top_cat_count / len(df)) * 100
    findings.append(f"'{top_category}' is the most frequent category with {top_cat_pct:.1f}% of products")
    
    # Finding 3: Rating distribution
    rating_mean = stats['rating']['mean']
    high_rated = len(df[df['rating'] >= 4.0])
    high_rated_pct = (high_rated / len(df)) * 100
    findings.append(f"Average product rating is {rating_mean:.2f}/5.0, with {high_rated_pct:.1f}% products rated 4.0 or higher")
    
    # Finding 4: Discount analysis
    discount_mean = stats['discount_percentage']['mean']
    high_discount = len(df[df['discount_percentage'] > 20])
    high_discount_pct = (high_discount / len(df)) * 100
    findings.append(f"Average discount is {discount_mean:.1f}%, with {high_discount_pct:.1f}% products having discounts above 20%")
    
    return findings

def generate_poster(dataset_name='BigBasket_Products.csv'):
    """Generate the complete statistical poster"""
    print(f"Loading dataset: {dataset_name}")
    
    # Load dataset
    dataset_path = DATA_DIR / dataset_name
    if not dataset_path.exists():
        raise FileNotFoundError(f"Dataset not found: {dataset_path}")
    
    df_raw = pd.read_csv(dataset_path)
    print(f"Raw dataset shape: {df_raw.shape}")
    
    # Detect and standardize
    df, dataset_type = detect_and_standardize_dataset(df_raw)
    print(f"Detected type: {dataset_type}")
    
    # Preprocess
    df = preprocess_data(df, dataset_type)
    print(f"Processed dataset shape: {df.shape}")
    
    # Calculate statistics
    print("Calculating statistics...")
    stats = calculate_statistics(df)
    
    # Generate visualizations
    print("Generating visualizations...")
    hist_img = create_histogram(df, 'sale_price', 'Sale Price Distribution')
    bar_img = create_bar_chart(df, 'category', 10, 'Top 10 Categories by Product Count')
    pie_img = create_pie_chart(df, 'category', 8, 'Category Distribution (Top 8)')
    box_img = create_boxplot(df, 'sale_price', 'category', 10, 'Price Distribution by Top Categories')
    line_img = create_line_chart(df, 'Price Trends (Sale vs Market Price)')
    scatter_img = create_scatter_plot(df, 'sale_price', 'rating', 'Price vs Rating Relationship')
    
    # Generate findings
    findings = generate_findings(df, stats)
    
    # Get dataset source info
    dataset_source = "BigBasket" if dataset_type == 'bigbasket' else "Flipkart"
    
    # Generate HTML poster
    print("Generating HTML poster...")
    html_content = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Statistical Analyzer Poster - Product Forecasting ML</title>
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}
        
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 20px;
            color: #333;
            line-height: 1.6;
        }}
        
        .poster-container {{
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 15px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            overflow: hidden;
        }}
        
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            text-align: center;
        }}
        
        .header h1 {{
            font-size: 2.5em;
            margin-bottom: 10px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
        }}
        
        .header p {{
            font-size: 1.2em;
            opacity: 0.9;
        }}
        
        .content {{
            padding: 40px;
        }}
        
        .section {{
            margin-bottom: 50px;
            padding: 30px;
            background: #f8f9fa;
            border-radius: 10px;
            border-left: 5px solid #667eea;
        }}
        
        .section h2 {{
            color: #667eea;
            font-size: 1.8em;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #667eea;
        }}
        
        .section h3 {{
            color: #764ba2;
            font-size: 1.3em;
            margin-top: 20px;
            margin-bottom: 15px;
        }}
        
        .info-grid {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-top: 20px;
        }}
        
        .info-card {{
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }}
        
        .info-card strong {{
            color: #667eea;
            display: block;
            margin-bottom: 8px;
        }}
        
        table {{
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }}
        
        th, td {{
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #e0e0e0;
        }}
        
        th {{
            background: #667eea;
            color: white;
            font-weight: bold;
        }}
        
        tr:hover {{
            background: #f5f5f5;
        }}
        
        .stats-grid {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin: 20px 0;
        }}
        
        .stat-card {{
            background: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }}
        
        .stat-value {{
            font-size: 2em;
            font-weight: bold;
            color: #667eea;
            margin: 10px 0;
        }}
        
        .stat-label {{
            color: #666;
            font-size: 0.9em;
        }}
        
        .chart-container {{
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            text-align: center;
        }}
        
        .chart-container img {{
            max-width: 100%;
            height: auto;
            border-radius: 5px;
        }}
        
        .chart-grid {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
            gap: 20px;
            margin: 20px 0;
        }}
        
        .findings-list {{
            list-style: none;
            padding: 0;
        }}
        
        .findings-list li {{
            padding: 15px;
            margin: 10px 0;
            background: white;
            border-left: 4px solid #667eea;
            border-radius: 5px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }}
        
        .findings-list li:before {{
            content: "✓";
            color: #667eea;
            font-weight: bold;
            margin-right: 10px;
        }}
        
        .tools-list {{
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            margin-top: 15px;
        }}
        
        .tool-badge {{
            background: #667eea;
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-weight: bold;
        }}
        
        @media print {{
            body {{
                background: white;
            }}
            .poster-container {{
                box-shadow: none;
            }}
        }}
    </style>
</head>
<body>
    <div class="poster-container">
        <div class="header">
            <h1>📊 Statistical Analyzer Poster</h1>
            <p>Product Forecasting ML - Comprehensive Data Analysis</p>
        </div>
        
        <div class="content">
            <!-- 1. Project Info -->
            <div class="section">
                <h2>1. Project Information</h2>
                <div class="info-grid">
                    <div class="info-card">
                        <strong>Project Title</strong>
                        Product Forecasting using Machine Learning
                    </div>
                    <div class="info-card">
                        <strong>Description</strong>
                        E-commerce product demand forecasting system using multiple ML models
                    </div>
                    <div class="info-card">
                        <strong>Dataset Name</strong>
                        {dataset_name}
                    </div>
                    <div class="info-card">
                        <strong>Dataset Source</strong>
                        {dataset_source}
                    </div>
                </div>
            </div>
            
            <!-- 2. Dataset Summary -->
            <div class="section">
                <h2>2. Dataset Summary</h2>
                <div class="info-grid">
                    <div class="info-card">
                        <strong>Total Rows</strong>
                        {len(df):,}
                    </div>
                    <div class="info-card">
                        <strong>Total Columns</strong>
                        {len(df.columns)}
                    </div>
                    <div class="info-card">
                        <strong>Data Types</strong>
                        Numbers, Categories, Text
                    </div>
                    <div class="info-card">
                        <strong>Unique Categories</strong>
                        {df['category'].nunique()}
                    </div>
                </div>
                
                <h3>Sample Data (First 10 rows)</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Category</th>
                            <th>Brand</th>
                            <th>Sale Price (₹)</th>
                            <th>Market Price (₹)</th>
                            <th>Rating</th>
                        </tr>
                    </thead>
                    <tbody>
                        {''.join([f'''
                        <tr>
                            <td>{row['product'][:30]}...</td>
                            <td>{row['category'][:20]}</td>
                            <td>{row['brand'][:15]}</td>
                            <td>{row['sale_price']:.2f}</td>
                            <td>{row['market_price']:.2f}</td>
                            <td>{row['rating']:.2f}</td>
                        </tr>''' for _, row in df.head(10).iterrows()])}
                    </tbody>
                </table>
            </div>
            
            <!-- 3. Basic Statistics -->
            <div class="section">
                <h2>3. Basic Statistics</h2>
                <h3>Sale Price Statistics</h3>
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-label">Mean</div>
                        <div class="stat-value">₹{stats['sale_price']['mean']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Median</div>
                        <div class="stat-value">₹{stats['sale_price']['median']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Mode</div>
                        <div class="stat-value">₹{stats['sale_price']['mode']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Min</div>
                        <div class="stat-value">₹{stats['sale_price']['min']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Max</div>
                        <div class="stat-value">₹{stats['sale_price']['max']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Range</div>
                        <div class="stat-value">₹{stats['sale_price']['range']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Std Deviation</div>
                        <div class="stat-value">₹{stats['sale_price']['std']:.2f}</div>
                    </div>
                </div>
                
                <h3>Rating Statistics</h3>
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-label">Mean</div>
                        <div class="stat-value">{stats['rating']['mean']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Median</div>
                        <div class="stat-value">{stats['rating']['median']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Min</div>
                        <div class="stat-value">{stats['rating']['min']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Max</div>
                        <div class="stat-value">{stats['rating']['max']:.2f}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Std Deviation</div>
                        <div class="stat-value">{stats['rating']['std']:.2f}</div>
                    </div>
                </div>
            </div>
            
            <!-- 4. Visualizations -->
            <div class="section">
                <h2>4. Data Visualizations</h2>
                
                <div class="chart-grid">
                    <div class="chart-container">
                        <h3>Histogram - Sale Price Distribution</h3>
                        <img src="data:image/png;base64,{hist_img}" alt="Histogram">
                    </div>
                    
                    <div class="chart-container">
                        <h3>Bar Chart - Top Categories</h3>
                        <img src="data:image/png;base64,{bar_img}" alt="Bar Chart">
                    </div>
                    
                    <div class="chart-container">
                        <h3>Pie Chart - Category Distribution</h3>
                        <img src="data:image/png;base64,{pie_img}" alt="Pie Chart">
                    </div>
                    
                    <div class="chart-container">
                        <h3>Boxplot - Price by Category</h3>
                        <img src="data:image/png;base64,{box_img}" alt="Boxplot">
                    </div>
                    
                    <div class="chart-container">
                        <h3>Line Chart - Price Trends</h3>
                        <img src="data:image/png;base64,{line_img}" alt="Line Chart">
                    </div>
                    
                    <div class="chart-container">
                        <h3>Scatter Plot - Price vs Rating</h3>
                        <img src="data:image/png;base64,{scatter_img}" alt="Scatter Plot">
                    </div>
                </div>
            </div>
            
            <!-- 5. Key Findings -->
            <div class="section">
                <h2>5. Key Findings</h2>
                <ul class="findings-list">
                    {''.join([f'<li>{finding}</li>' for finding in findings])}
                </ul>
            </div>
            
            <!-- 6. Tools Used -->
            <div class="section">
                <h2>6. Tools Used</h2>
                <div class="tools-list">
                    <span class="tool-badge">Python</span>
                    <span class="tool-badge">Pandas</span>
                    <span class="tool-badge">NumPy</span>
                    <span class="tool-badge">Matplotlib</span>
                    <span class="tool-badge">Seaborn</span>
                    <span class="tool-badge">Jupyter</span>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
"""
    
    # Save HTML file
    output_file = OUTPUT_DIR / "statistical_poster.html"
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(html_content)
    
    print(f"\n[SUCCESS] Poster generated successfully!")
    print(f"[INFO] Output file: {output_file}")
    return output_file

if __name__ == "__main__":
    import sys
    
    # Default to BigBasket, but allow command line argument
    dataset = sys.argv[1] if len(sys.argv) > 1 else 'BigBasket_Products.csv'
    
    try:
        output_file = generate_poster(dataset)
        print(f"\n[SUCCESS] Open {output_file} in your browser to view the poster!")
    except Exception as e:
        print(f"[ERROR] Error: {e}")
        import traceback
        traceback.print_exc()

