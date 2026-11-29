"""Compare NID marker IDs with the official Polish A and C register CSVs."""
import argparse
import csv
import json
import re
from collections import Counter


MARKER_SOURCE = "pol-narodowy-instytut-dziedzictwa-nid-rejestr-zabytkow-nieruchom"
INSPIRE_ID = re.compile(r"PL\.1\.9\.ZIPOZ\.NID_[NA]_\d{2}_[A-Z0-9]+\.\d+\Z")


def count_register(path):
    ids = Counter()
    named = 0
    with open(path, encoding="cp1250", newline="") as file:
        records = csv.DictReader(file, delimiter=";")
        if not {"INSPIRE_ID", "NAZWA", "LINK"}.issubset(records.fieldnames or []):
            raise ValueError(f"Unexpected NID register schema: {path}")
        for row in records:
            key = (row["INSPIRE_ID"] or "").strip()
            if not INSPIRE_ID.fullmatch(key):
                raise ValueError(f"Unexpected INSPIRE ID at line {records.line_num}: {key!r}")
            ids[key] += 1
            if (row["NAZWA"] or "").strip():
                named += 1
    return ids, {
        "rows": sum(ids.values()), "named_rows": named, "unique_ids": len(ids),
        "duplicate_ids": sum(count > 1 for count in ids.values()),
        "fields": records.fieldnames,
    }


def audit(a_path, c_path, parquet):
    a_ids, a = count_register(a_path)
    c_ids, c = count_register(c_path)
    result = {"register_a": a, "register_c": c, "shared_ids": len(a_ids.keys() & c_ids.keys())}
    if parquet:
        import duckdb

        db = duckdb.connect()
        record = db.execute(
            """SELECT count(*) AS rows,
                      count(DISTINCT id) AS unique_ids,
                      count(*) FILTER (WHERE nullif(trim(name), '') IS NOT NULL) AS named_rows,
                      count(url) AS rows_with_marker_url,
                      count(*) FILTER (WHERE regexp_full_match(id, '[1-9][0-9]*')) AS numeric_ids,
                      count(*) FILTER (WHERE regexp_full_match(id, 'PL[.].*')) AS inspire_style_ids,
                      min(snapshot_date) AS first_snapshot_date,
                      max(snapshot_date) AS last_snapshot_date
               FROM read_parquet(?) WHERE source = ?""",
            [parquet, MARKER_SOURCE],
        )
        result["marker_export"] = dict(zip([column[0] for column in record.description], record.fetchone()))
        fields = db.execute(
            """SELECT field, count(*) FROM
                 (SELECT unnest(json_keys(props)) AS field FROM read_parquet(?) WHERE source = ?)
               GROUP BY field ORDER BY field""",
            [parquet, MARKER_SOURCE],
        ).fetchall()
        result["marker_export"]["raw_field_counts"] = dict(fields)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("register_a", help="NID immovable monuments CSV")
    parser.add_argument("register_c", help="NID archaeological monuments CSV")
    parser.add_argument("--parquet", help="Local file or upstream URL for sources-all.parquet; requires DuckDB")
    args = parser.parse_args()
    print(json.dumps(audit(args.register_a, args.register_c, args.parquet), ensure_ascii=False, indent=2, default=str))
