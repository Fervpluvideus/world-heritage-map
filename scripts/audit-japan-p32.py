"""Count the published MLIT P32 feature files and reconcile an upstream snapshot."""
import argparse
import json
import re
import struct
from xml.etree import ElementTree as ET
from zipfile import ZipFile


SOURCE = "jpn-ministry-of-land-infrastructure-transport-and-tourism-ksj-p3"
KSJ = "{http://nlftp.mlit.go.jp/ksj/schemas/ksj-app}"


def audit(archive, snapshot):
    regions = {}
    with ZipFile(archive) as data:
        for filename in data.namelist():
            match = re.search(r"P32-14_(\d{2})\.dbf$", filename)
            if not match:
                continue
            code = match.group(1)
            if code in regions:
                raise ValueError(f"Duplicate prefecture file: {code}")
            with data.open(filename) as dbf:
                dbf_rows = struct.unpack("<I", dbf.read(8)[4:])[0]
            with data.open(filename[:-4] + ".xml") as xml:
                records = ET.parse(xml).getroot().findall(KSJ + "CulturalProperty")
            named = sum(bool((row.findtext(KSJ + "culturalPropertyName") or "").strip()) for row in records)
            if len(records) != dbf_rows:
                raise ValueError(f"DBF and GML counts disagree for {code}: {dbf_rows}, {len(records)}")
            regions[code] = {"records": dbf_rows, "with_name": named}
    if not regions:
        raise ValueError("No P32 prefecture files")
    report = {
        "prefectures": len(regions),
        "records": sum(region["records"] for region in regions.values()),
        "with_name": sum(region["with_name"] for region in regions.values()),
        "by_prefecture": regions,
    }
    if snapshot:
        with open(snapshot, encoding="utf-8") as file:
            manifest = json.load(file)
        sources = manifest["sources"]
        source = sources[SOURCE] if isinstance(sources, dict) else next(row for row in sources if row["id"] == SOURCE)
        included = []
        for layer in source.get("layers", []):
            match = re.fullmatch(r"P32-14_(\d{2})\.shp", layer)
            if match:
                included.append(match.group(1))
        report["upstream"] = {
            "snapshot": manifest["generatedAt"], "license": source.get("licenceClass"),
            "reported_features": source.get("features"), "listed_layers": included,
            "original_rows_in_listed_layers": sum(regions[code]["records"] for code in set(included)),
            "prefectures_absent_from_layer_list": sorted(regions.keys() - set(included)),
        }
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", help="MLIT P32-14_00_GML.zip")
    parser.add_argument("--snapshot", help="Heritage Watch AI snapshots.json")
    args = parser.parse_args()
    print(json.dumps(audit(args.archive, args.snapshot), ensure_ascii=False, indent=2))
