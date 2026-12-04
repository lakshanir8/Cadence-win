#!/usr/bin/env python3
"""Stand-in for `cadence` used to test the UI on Linux, where the real CLI is not available
to this workstream. Output shape copied from upstream DayRendering.swift / PlanTask.swift.
State lives in $CADENCE_MOCK_STATE (a JSON file). NOT the real CLI: it proves the UI's
process and JSON handling only, not the CLI's behaviour."""
import json, os, sys, datetime

path = os.environ.get("CADENCE_MOCK_STATE", "/tmp/cadence-mock.json")
today = "2026-12-05"
if os.path.exists(path):
    st = json.load(open(path))
else:
    st = {"tasks": [], "entries": [], "sealed": None, "n": 0}

args = sys.argv[1:]
if "--json" not in args:
    print("cadence-mock: --json required", file=sys.stderr); sys.exit(1)
args.remove("--json")
text = None
if "--" in args:
    i = args.index("--"); text = " ".join(args[i + 1:]); args = args[:i]

def nid(p):
    st["n"] += 1
    return f"{p}_{st['n']:04d}"

def now():
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")

def save():
    json.dump(st, open(path, "w"))

def task(t):
    return {"id": t["id"], "day": today, "position": t["pos"], "title": t["title"], "ticket": None,
            "estimate_min": None, "origin": "self", "carried_from": None, "status": t["status"],
            "reason": t.get("reason"), "reason_note": None, "linked_entries": [], "planned_at": t["at"],
            "resolved_at": None, "after_seal": False}

cmd = args[:2] if args[:1] in (["plan"], ["day"]) else args[:1]
if cmd == ["today"]:
    out = {"day": {"date": today, "kind": "workday", "sealed_at": st["sealed"]},
           "tasks": [task(t) for t in st["tasks"]],
           "entries": [{"id": e["id"], "title": e["title"], "kind": "work.done", "status": "accepted",
                        "occurred_at": e["at"], "ticket": None} for e in st["entries"]],
           "presence": []}
elif cmd == ["log"]:
    if not text:
        print("cadence: empty text", file=sys.stderr); sys.exit(2)
    e = {"id": nid("ent"), "title": text, "at": now()}
    st["entries"].append(e); out = {"entry": {"id": e["id"]}}
elif cmd == ["plan", "add"]:
    t = {"id": nid("tsk"), "title": text, "status": "open", "pos": len(st["tasks"]) + 1, "at": now()}
    st["tasks"].append(t); out = {"task": task(t)}
elif cmd == ["plan", "done"] or cmd == ["plan", "slip"] or cmd == ["plan", "drop"]:
    tid = args[2]
    for t in st["tasks"]:
        if t["id"] == tid:
            t["status"] = {"done": "done", "slip": "slipped", "drop": "dropped"}[cmd[1]]
            if cmd[1] == "slip":
                if "--reason" not in args:
                    print("cadence: a reason is required", file=sys.stderr); sys.exit(2)
                t["reason"] = args[args.index("--reason") + 1]
            out = {"task": task(t)}; break
    else:
        print("cadence: no such task", file=sys.stderr); sys.exit(4)
elif cmd == ["day", "seal"]:
    st["sealed"] = now(); out = {"day": today, "sealed_at": st["sealed"]}
else:
    print("cadence-mock: unsupported " + " ".join(args), file=sys.stderr); sys.exit(1)
save()
print(json.dumps(out))
