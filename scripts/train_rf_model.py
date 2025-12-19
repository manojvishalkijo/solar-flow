"""
Random Forest Model Training Script
====================================

This script trains a Random Forest model for solar generation and demand prediction.
Use this as a reference to train models on your actual historical data.

Requirements:
- pandas
- scikit-learn
- joblib

Usage:
    python train_rf_model.py --input data/logs.csv --output models/

Output:
    - rf_solar.pkl: Trained model for solar generation
    - rf_demand.pkl: Trained model for demand prediction
    - feature_importances.csv: Feature importance analysis
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import joblib
import argparse
from pathlib import Path


def prepare_features(df):
    """
    Extract time-based and lag features from the dataset
    """
    df = df.copy()
    df['timestamp'] = pd.to_datetime(df['timestamp'])
    
    # Time features
    df['hour'] = df['timestamp'].dt.hour
    df['day_of_week'] = df['timestamp'].dt.dayofweek
    df['month'] = df['timestamp'].dt.month
    df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)
    
    # Lag features (previous values)
    df['solar_lag_1'] = df['solar_generation_w'].shift(1)
    df['solar_lag_2'] = df['solar_generation_w'].shift(2)
    df['demand_lag_1'] = df['demand_w'].shift(1)
    df['demand_lag_2'] = df['demand_w'].shift(2)
    
    # Rolling averages
    df['solar_rolling_6h'] = df['solar_generation_w'].rolling(window=6, min_periods=1).mean()
    df['demand_rolling_6h'] = df['demand_w'].rolling(window=6, min_periods=1).mean()
    
    return df.dropna()


def train_solar_model(X_train, X_test, y_train, y_test):
    """
    Train Random Forest model for solar generation prediction
    """
    print("Training Solar Generation Model...")
    
    # Hyperparameter tuning
    param_grid = {
        'n_estimators': [100, 200, 300],
        'max_depth': [10, 12, 15],
        'min_samples_leaf': [2, 3, 4],
    }
    
    rf = RandomForestRegressor(random_state=42, n_jobs=-1)
    grid_search = GridSearchCV(rf, param_grid, cv=5, scoring='neg_mean_absolute_error', verbose=1)
    grid_search.fit(X_train, y_train)
    
    best_model = grid_search.best_estimator_
    
    # Evaluate
    y_pred = best_model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = mean_squared_error(y_test, y_pred, squared=False)
    r2 = r2_score(y_test, y_pred)
    
    print(f"Solar Model - Best params: {grid_search.best_params_}")
    print(f"Solar Model - MAE: {mae:.2f} W")
    print(f"Solar Model - RMSE: {rmse:.2f} W")
    print(f"Solar Model - R²: {r2:.4f}")
    
    return best_model


def train_demand_model(X_train, X_test, y_train, y_test):
    """
    Train Random Forest model for demand prediction
    """
    print("\nTraining Demand Prediction Model...")
    
    param_grid = {
        'n_estimators': [100, 200, 300],
        'max_depth': [10, 12, 15],
        'min_samples_leaf': [2, 3, 4],
    }
    
    rf = RandomForestRegressor(random_state=42, n_jobs=-1)
    grid_search = GridSearchCV(rf, param_grid, cv=5, scoring='neg_mean_absolute_error', verbose=1)
    grid_search.fit(X_train, y_train)
    
    best_model = grid_search.best_estimator_
    
    # Evaluate
    y_pred = best_model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = mean_squared_error(y_test, y_pred, squared=False)
    r2 = r2_score(y_test, y_pred)
    
    print(f"Demand Model - Best params: {grid_search.best_params_}")
    print(f"Demand Model - MAE: {mae:.2f} W")
    print(f"Demand Model - RMSE: {rmse:.2f} W")
    print(f"Demand Model - R²: {r2:.4f}")
    
    return best_model


def main():
    parser = argparse.ArgumentParser(description="Train Random Forest models for energy prediction")
    parser.add_argument("--input", default="data/energy_logs.csv", help="Path to input CSV file")
    parser.add_argument("--output", default="models/", help="Output directory for trained models")
    args = parser.parse_args()
    
    # Create output directory
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)
    
    # Load data
    print(f"Loading data from {args.input}...")
    df = pd.read_csv(args.input)
    
    # Expected columns: timestamp, temp, irradiance, battery_soc, solar_generation_w, demand_w
    required_cols = ['timestamp', 'temp', 'irradiance', 'battery_soc', 'solar_generation_w', 'demand_w']
    if not all(col in df.columns for col in required_cols):
        raise ValueError(f"Input CSV must contain columns: {required_cols}")
    
    # Prepare features
    df = prepare_features(df)
    
    # Features for solar prediction
    solar_features = ['temp', 'irradiance', 'hour', 'day_of_week', 'month', 
                      'solar_lag_1', 'solar_lag_2', 'solar_rolling_6h']
    X_solar = df[solar_features]
    y_solar = df['solar_generation_w']
    
    # Features for demand prediction
    demand_features = ['temp', 'battery_soc', 'hour', 'day_of_week', 'month', 
                       'is_weekend', 'demand_lag_1', 'demand_lag_2', 'demand_rolling_6h']
    X_demand = df[demand_features]
    y_demand = df['demand_w']
    
    # Split data
    X_solar_train, X_solar_test, y_solar_train, y_solar_test = train_test_split(
        X_solar, y_solar, test_size=0.2, random_state=42
    )
    X_demand_train, X_demand_test, y_demand_train, y_demand_test = train_test_split(
        X_demand, y_demand, test_size=0.2, random_state=42
    )
    
    # Train models
    solar_model = train_solar_model(X_solar_train, X_solar_test, y_solar_train, y_solar_test)
    demand_model = train_demand_model(X_demand_train, X_demand_test, y_demand_train, y_demand_test)
    
    # Save models
    print("\nSaving models...")
    joblib.dump(solar_model, output_dir / "rf_solar.pkl")
    joblib.dump(demand_model, output_dir / "rf_demand.pkl")
    
    # Save feature importances
    solar_importance = pd.DataFrame({
        'feature': solar_features,
        'importance': solar_model.feature_importances_
    }).sort_values('importance', ascending=False)
    
    demand_importance = pd.DataFrame({
        'feature': demand_features,
        'importance': demand_model.feature_importances_
    }).sort_values('importance', ascending=False)
    
    solar_importance.to_csv(output_dir / "solar_feature_importances.csv", index=False)
    demand_importance.to_csv(output_dir / "demand_feature_importances.csv", index=False)
    
    print(f"\nModels saved to {output_dir}")
    print("\nTop 5 Solar Features:")
    print(solar_importance.head())
    print("\nTop 5 Demand Features:")
    print(demand_importance.head())


if __name__ == "__main__":
    main()
