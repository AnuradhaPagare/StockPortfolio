import pandas as pd
import json
import re

EXCEL_FILE = "E555815F_58D029050B.xlsx"
OUTPUT_JSON = "portfolio_clean.json"



# FIND REAL HEADER ROW


def detect_header_row(file):
    preview = pd.read_excel(file, header=None, nrows=15)

    for i, row in preview.iterrows():
        row_text = " ".join(row.astype(str)).lower()
        if "particular" in row_text and "purchase" in row_text and "qty" in row_text:
            return i

    return 0



# CLEAN COLUMN NAMES


def clean_cols(df):
    df.columns = (
        df.columns.astype(str)
        .str.strip()
        .str.lower()
        .str.replace(r"[()%₹]", "", regex=True)
        .str.replace(r"\s+", "_", regex=True)
    )
    return df



# FIND COLUMN BY KEYWORD

def find_col(cols, key):
    for c in cols:
        if key in c:
            return c
    return None


# CLEAN NUMBER


def clean_num(x):
    if pd.isna(x):
        return None
    x = str(x)
    x = re.sub(r"[₹,%]", "", x)
    x = x.replace(",", "")
    try:
        return float(x)
    except:
        return None


# MAIN


print("Detecting header row...")
header = detect_header_row(EXCEL_FILE)
print("Header row =", header)

df = pd.read_excel(EXCEL_FILE, header=header)
df = clean_cols(df)

print("\nColumns found:")
print(df.columns.tolist())


# ---- auto map required columns ----

name_col = find_col(df.columns, "particular")
price_col = find_col(df.columns, "purchase")
qty_col = find_col(df.columns, "qty")
symbol_col = find_col(df.columns, "nse") or find_col(df.columns, "bse")

print("\nMapped columns:")
print("name_col:", name_col)
print("price_col:", price_col)
print("qty_col:", qty_col)
print("symbol_col:", symbol_col)

if not name_col or not price_col or not qty_col or not symbol_col:
    raise ValueError("❌ Could not map required columns — check Excel")


# ---- clean numbers ----

df[price_col] = df[price_col].apply(clean_num)
df[qty_col] = df[qty_col].apply(clean_num)



# PARSE DATA


records = []
current_sector = None

print("\nParsing rows...")

for _, row in df.iterrows():

    name = row[name_col]

    if pd.isna(name):
        continue

    name_str = str(name).strip()

    # -------- sector row detection (TEXT RULE) --------
    if "sector" in name_str.lower():
        current_sector = name_str.replace("Sector", "").strip()
        print("Sector detected:", current_sector)
        continue

    price = row[price_col]
    qty = row[qty_col]

    if price is None or qty is None:
        continue

    code = str(row[symbol_col]).strip().upper()

    if code == "NAN":
        continue

    record = {
        "symbol": code + ".NS",
        "code": code,
        "name": name_str,
        "sector": current_sector,
        "purchasePrice": float(price),
        "quantity": float(qty),
        "exchange": "NSE"
    }

    print("Added:", record["name"], "| sector:", current_sector)
    records.append(record)



# EXPORT


with open(OUTPUT_JSON, "w") as f:
    json.dump(records, f, indent=2)

print("\n✅ SUCCESS")
print("Stocks exported:", len(records))
