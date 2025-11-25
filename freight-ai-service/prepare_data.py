#!/usr/bin/env python3
"""
Prepare Historical Data for ML Training
This script converts the Excel file to a clean CSV for Vertex AI
"""

import pandas as pd
import sys

def clean_historical_data(input_file='Historical_Data.xlsx', output_file='Historical_Data_Clean.csv'):
    """
    Clean and prepare historical freight data for ML training

    Your actual columns (from 'Ocean Inquiries' sheet):
    - POL: Port of Loading (origin)
    - POD: Port of Discharge (destination)
    - Container Type: e.g., '40HC', '20GP'
    - Selling Rate: Target variable for prediction
    - Buying Rate: Cost from vendor
    - Vendor: Carrier name
    """

    print("🔄 Loading historical data from 'Ocean Inquiries' sheet...")

    try:
        df = pd.read_excel(input_file, sheet_name='Ocean Inquiries')
        print(f"✓ Loaded {len(df)} records")
        print(f"  Columns found: {list(df.columns)[:10]}...")

    except FileNotFoundError:
        print(f"❌ Error: {input_file} not found!")
        print(f"   Make sure the file exists in: {input_file}")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Error loading Excel file: {e}")
        sys.exit(1)

    # Clean column names (remove extra spaces, special characters)
    print("\n🔄 Cleaning column names...")
    df.columns = [str(col).strip().replace('\xa0', '').replace('\n', '').replace(' ', '_') for col in df.columns]

    print(f"  Cleaned columns: {list(df.columns)[:15]}")

    # Select relevant columns (using actual column names from Ocean Inquiries sheet)
    print("\n🔄 Selecting relevant columns...")
    try:
        columns_to_keep = [
            'POL',                    # Port of Loading
            'POD',                    # Port of Discharge
            'Origin_Country_',        # Origin country (note the trailing underscore)
            'Destination_Country_',   # Destination country (note the trailing underscore)
            'Container_Type',         # Container type
            'Number_of_Container',    # Quantity
            'TEU_',                   # Twenty-foot Equivalent Units (note the trailing underscore)
            'Buying_Rate',            # Purchase price
            'Selling_Rate',           # Sale price (TARGET)
            'GP',                     # Gross Profit
            'Vendor_',                # Carrier/Vendor name (note the trailing underscore)
            'DATE',                   # Date of inquiry
            'MONTH',                  # Month
            'Status_',                # Status (WON, LOST, PENDING) (note trailing underscore)
            'Customer'                # Customer name
        ]

        # Check which columns actually exist
        available_columns = [col for col in columns_to_keep if col in df.columns]

        if 'Selling_Rate' not in available_columns:
            print("❌ Error: 'Selling_Rate' column not found!")
            print(f"   Available columns: {list(df.columns)}")
            sys.exit(1)

        df_clean = df[available_columns].copy()
        print(f"✓ Selected {len(available_columns)} columns")

    except KeyError as e:
        print(f"❌ Error: Column not found: {e}")
        print(f"   Available columns: {list(df.columns)}")
        sys.exit(1)

    # Clean numeric columns
    print("\n🔄 Cleaning numeric values...")
    numeric_columns = ['Buying_Rate', 'Selling_Rate', 'GP', 'TEU', 'Number_of_Container']

    for col in numeric_columns:
        if col in df_clean.columns:
            df_clean[col] = pd.to_numeric(df_clean[col], errors='coerce')

    # Remove rows with missing target variable (Selling_Rate)
    print("\n🔄 Removing rows with missing Selling_Rate...")
    before_count = len(df_clean)
    df_clean = df_clean.dropna(subset=['Selling_Rate'])
    after_count = len(df_clean)

    print(f"  Removed {before_count - after_count} rows with missing Selling_Rate")
    print(f"  Remaining: {after_count} records")

    # Remove rows where Selling_Rate is 0 or negative
    df_clean = df_clean[df_clean['Selling_Rate'] > 0]
    print(f"  After removing invalid prices: {len(df_clean)} records")

    # Add some derived features
    print("\n🔄 Adding derived features...")

    # Route identifier
    df_clean['Route'] = df_clean['POL'] + '_' + df_clean['POD']

    # Profit margin (if GP and Selling_Rate are available)
    if 'GP' in df_clean.columns and 'Selling_Rate' in df_clean.columns:
        df_clean['Profit_Margin'] = (df_clean['GP'] / df_clean['Selling_Rate'] * 100).round(2)

    # Summary statistics
    print("\n📊 Data Summary:")
    print(f"  Total records: {len(df_clean)}")
    print(f"  Unique routes (POL->POD): {df_clean['Route'].nunique()}")
    print(f"  Unique POL: {df_clean['POL'].nunique()}")
    print(f"  Unique POD: {df_clean['POD'].nunique()}")
    print(f"  Container types: {df_clean['Container_Type'].nunique() if 'Container_Type' in df_clean.columns else 'N/A'}")
    print(f"  Price range: ${df_clean['Selling_Rate'].min():.0f} - ${df_clean['Selling_Rate'].max():.0f}")
    print(f"  Average price: ${df_clean['Selling_Rate'].mean():.0f}")

    # Most common routes
    print("\n📍 Top 5 Routes:")
    top_routes = df_clean['Route'].value_counts().head(5)
    for route, count in top_routes.items():
        avg_price = df_clean[df_clean['Route'] == route]['Selling_Rate'].mean()
        print(f"  {route}: {count} shipments (avg ${avg_price:.0f})")

    # Save to CSV
    print(f"\n💾 Saving to {output_file}...")
    df_clean.to_csv(output_file, index=False)

    print(f"✅ Successfully created {output_file}")
    print(f"   Ready for ML training!")

    return df_clean

if __name__ == '__main__':
    clean_historical_data()
