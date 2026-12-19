#!/usr/bin/env python3
import json,sys
from pathlib import Path
p=Path(sys.argv[1] if len(sys.argv)>1 else "training/dataset/fundfy_sft.jsonl")
rows=[json.loads(l) for l in p.read_text(encoding="utf-8").splitlines() if l.strip()]
bad=0
for i,r in enumerate(rows):
    m=r.get("messages",[])
    if [x.get("role") for x in m]!=["system","user","assistant"] or any(not x.get("content","").strip() for x in m):
        bad+=1; print("bad row",i)
print(f"{len(rows)} examples, {bad} bad")
sys.exit(1 if bad or len(rows)<300 else 0)
