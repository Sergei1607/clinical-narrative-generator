"""Convert the CDISC SDTM pilot AE/DM domains from SAS transport (.xpt) to CSV.

Run once (from the /backend directory):

    python scripts/convert_sdtm.py

Reads   backend/data/raw/{ae,dm}.xpt   (re-downloadable, git-ignored)
Writes  backend/data/{ae,dm}.csv       (committed; loaded by the app at runtime)
"""

from pathlib import Path

import pandas as pd
import pyreadstat

BACKEND_DIR = Path(__file__).resolve().parents[1]
RAW_DIR = BACKEND_DIR / "data" / "raw"
OUT_DIR = BACKEND_DIR / "data"

DOMAINS = ("ae", "dm")


def convert(domain: str) -> pd.DataFrame:
    src = RAW_DIR / f"{domain}.xpt"
    dst = OUT_DIR / f"{domain}.csv"

    df, _meta = pyreadstat.read_xport(str(src))
    df.to_csv(dst, index=False)

    print(f"{domain.upper()}: {src.name} -> {dst.relative_to(BACKEND_DIR)} "
          f"({len(df)} rows, {len(df.columns)} cols)")
    return df


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for domain in DOMAINS:
        convert(domain)


if __name__ == "__main__":
    main()
