"""Build field corrections for the current Heritage Watch AI tile snapshot.

Inputs are newline-delimited JSON with source, rid, id, licence_class, and
either original props or the selected columns from the documented export.
"""
import argparse
import gzip
import json
from collections import defaultdict
from pathlib import Path


PROVIDERS = {
    "bel-urban-brussels-inventaire-du-patrimoine-architectural-irismo": {"NOM_FR": "NOM_FR", "NOM_NL": "NOM_NL"},
    "che-kanton-luzern-denkmalpflege-und-archaologie-rawi-geoinformat": {"OBJEKTNAME": "OBJEKTNAME"},
    "che-kanton-glarus-denkmalpflege-fachstelle-geoinformation-ortsbi": {"bezeichnung": "bezeichnung"},
    "deu-denkmalschutzamt-hamburg-bkm-lgv-wfs-denkmalkartierung-baude": {"bezeichnung": "bezeichnung"},
    "isl-minjastofnun-islands-served-by-landm-lingar-islands-geoserve": {"serheiti": "serheiti"},
    "kor-korea-heritage-service-khs-open-api-heritage-list-and-per-it": {
        "ccmaName": "ccmaName", "ccbaMnm1": "ccbaMnm1", "ccbaMnm2": "ccbaMnm2",
        "ccbaCpno": "ccbaCpno", "ccbaKdcd": "ccbaKdcd", "ccbaCtcd": "ccbaCtcd", "ccbaAsno": "ccbaAsno",
    },
    "fin-museovirasto-finnish-heritage-agency-muinaisjaannosrekisteri": {"fi": "kohdenimi"},
    "can-city-of-vancouver-heritage-register-vancouver-heritage-regis": {"ca": "buildingnamespecifics"},
    "ita-provincia-autonoma-di-bolzano-soprintendenza-beni-culturali-": {"de": "DESCR_DE", "it": "DESCR_IT"},
    "hkg-antiquities-and-monuments-office-amo-development-bureau-via-": {"hk": "NAME_TC", "sc": "NAME_SC"},
    "hkg-antiquities-and-monuments-office-amo-development-bureau-via--2": {"hk": "NAME_TC", "sc": "NAME_SC"},
    "hkg-antiquities-and-monuments-office-amo-development-bureau-via--3": {"hk": "NAME_TC", "sc": "NAME_SC"},
    "usa-national-park-service-cultural-resources-gis-national-regist": {"NRIS_Refnum": "NRIS_Refnum"},
    "nld-rijksdienst-voor-het-cultureel-erfgoed-rce-rijksmonumenten-n": {"objectnaam": "objectnaam"},
}


def unique_dutch_names(path):
    candidates = defaultdict(set)
    if path:
        for line in path.read_text(encoding="utf-8").splitlines():
            key, separator, name = line.partition("\t")
            if separator and key.isdigit() and name.strip():
                candidates[key].add(name.strip())
    return {key: next(iter(names)) for key, names in candidates.items() if len(names) == 1}


def generate(inputs, output, usa_candidates, dutch_names):
    countries = defaultdict(lambda: defaultdict(dict))
    for path in inputs:
        with path.open(encoding="utf-8") as file:
            for line in file:
                row = json.loads(line)
                source = row["source"]
                if row["licence_class"] != "open" or source not in PROVIDERS:
                    continue
                if row["rid"] is None or row["id"] is None or str(row["id"]).strip().lower() in {"", "none", "null", "undefined", "nan", "n/a"}:
                    continue
                props = json.loads(row["props"]) if row.get("props") else row
                if source.startswith("kor-"):
                    try:
                        located = 20 < float(props.get("latitude") or 0) < 45 and 118 < float(props.get("longitude") or 0) < 140
                    except ValueError:
                        located = False
                    if not located or not props.get("ccbaMnm1"):
                        continue
                if source.startswith("usa-") and str(props.get("NRIS_Refnum")) not in usa_candidates:
                    continue
                fields = {dest: props[key].strip() for key, dest in PROVIDERS[source].items()
                          if isinstance(props.get(key), str) and props[key].strip()}
                if source.startswith("nld-") and str(props.get("rijksmonument_nummer")) == str(row["id"]):
                    name = dutch_names.get(str(row["id"]))
                    if name:
                        fields["objectnaam"] = name
                if not fields:
                    continue
                key = str(row["rid"])
                data = countries[source[:3].upper()][source]
                current = [str(row["id"]), fields]
                if key in data and data[key] != current:
                    raise ValueError(f"Conflicting records for {source}:{key}")
                data[key] = current
    output.mkdir(parents=True, exist_ok=True)
    for iso, providers in sorted(countries.items()):
        blob = json.dumps(providers, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode()
        (output / f"{iso}.json.gz").write_bytes(gzip.compress(blob, mtime=0))
        print(iso, {source: len(rows) for source, rows in providers.items()})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", type=Path, nargs="+")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--usa-candidates", type=Path)
    parser.add_argument("--dutch-names", type=Path, help="Official RCE OBJ_RIJKSNUMMER and OBJ_NAAM, tab separated")
    args = parser.parse_args()
    candidates = json.loads(args.usa_candidates.read_text()) if args.usa_candidates else []
    generate(args.inputs, args.output, {row["id"]["value"] for row in candidates}, unique_dutch_names(args.dutch_names))
