#!/usr/bin/env python3
"""Exporta os números usados nos slides (dados.json) a partir de results/."""
import csv
import json
import os
import statistics as st
import sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from summarize import BKV  # noqa: E402

sa = defaultdict(list)
for r in csv.DictReader(open(os.path.join(ROOT, "results", "sa_calibrada.csv"))):
    sa[r["instance"]].append(r)
mip = {r["instance"]: r for r in csv.DictReader(open(os.path.join(ROOT, "results", "mip", "mip.csv")))}

rows = []
for inst in sorted(sa):
    g = sa[inst]
    sf = [int(r["best"]) for r in g]
    m = mip[inst]
    rows.append({
        "inst": inst,
        "n": int(g[0]["n"]),
        "sa_mean": st.mean(sf),
        "sa_max": max(sf),
        "bkv": BKV[inst],
        "dev": 100 * (BKV[inst] - st.mean(sf)) / BKV[inst],
        "sa_pct": 100 * st.mean(sf) / BKV[inst],
        "highs": int(m["value"]),
        "highs_pct": 100 * int(m["value"]) / BKV[inst],
        "bound": float(m["bound"]),
        "gap": float(m["gap"]),
        "t_sa": st.mean(float(r["time_total"]) for r in g),
    })

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dados.json")
json.dump(rows, open(out, "w"), indent=1)
print(f"gerado {out}", file=sys.stderr)
