"""Build only geometric inputs from the pinned Chennai SWD release. Python 3.10+."""
import hashlib
import json
import math
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "data"
PINS = {
    "swd_conduits_as_drawn.geojson": "135ef196e7ca8fd26e2a633a0d01c0a356808d8552cf6f77e2ff4c176aef34dc",
    "swd_nodes_as_drawn.geojson": "325be7788c852bf8654c5747a4acd833efe2fe930c66947eff6685de69644042",
    "network.json": "6c11c73989e53ebde0622060295852ac2b118a23c1e50b5e114566a84d131b14",
}


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def read(folder, name):
    raw = (folder / name).read_bytes()
    check(hashlib.sha256(raw).hexdigest() == PINS[name], "Source changed " + name)
    return json.loads(raw)


geo = json.loads((ROOT / "map.json").read_text())
survey = json.loads((ROOT / "flow/survey.json").read_text())
width, height, nx, ny = (geo[k] for k in ("W", "H", "nx", "ny"))
west, south, east, north = geo["bounds"]


def inside(p):
    return west <= p[0] <= east and south <= p[1] <= north


def xy(p):
    return [round((p[0]-west)*width/(east-west), 1), round((north-p[1])*height/(north-south), 1)]


def cell(p):
    x, y = xy(p)
    return min(nx-1, int(x/(width/nx))) + nx*min(ny-1, int(y/(height/ny)))


def valid(n):
    return isinstance(n, (float, int)) and math.isfinite(n)


def prepare(sheets, connected):
    # The only outlet list comes from original sheets. Only original UIDs can be used.
    nodes = {}
    outlets = set()
    for f in read(sheets, "swd_nodes_as_drawn.geojson")["features"]:
        p = f["geometry"]["coordinates"]
        if inside(p):
            uid = f["properties"]["uid"]
            check(uid not in nodes, uid)
            nodes[uid] = p
            if f["properties"]["is_outlet"] == 1:
                outlets.add(uid)
    check(outlets == {o["name"] for o in survey["out"]}, "Outlet inventory changed")
    known = {l["name"]: l for l in survey["links"]}
    lengths = {}
    for f in read(sheets, "swd_conduits_as_drawn.geojson")["features"]:
        a = f["properties"]
        name = a["cond_id"]
        if name not in known or not known[name]["ok"]:
            continue
        u, v = a["from_uid"], a["to_uid"]
        old = known[name]
        check(name not in lengths and name == u + "->" + v, name)
        check((old["a"], old["b"]) == (cell(nodes[u]), cell(nodes[v])), name)
        check(a["length_m"] > 0 and a["us_invert"] > a["ds_invert"], name)
        check([old[k] for k in ("width", "depth", "slope")] ==
              [a[k] for k in ("width_m", "depth_m", "slope")], name)
        lengths[name] = a["length_m"]
    check(len(lengths) == sum(l["ok"] for l in known.values()), "Missing surveyed lengths")
    kinds = {"schedule_link;geometry_inferred;road_routed": "road",
             "schedule_link;geometry_inferred": "chord", "junction_link": "junction"}
    pairs = {frozenset(k.split("->")) for k in known}
    extra = []
    # Deliberately do not use web node flags, suggested outlets or outcomes.
    for x in read(connected, "network.json")["conduits"]:
        u, v = x["f"], x["t"]
        if u not in nodes or v not in nodes or frozenset((u, v)) in pairs:
            continue
        if x["src"] != "invert" or not all(valid(x[k]) and x[k] > 0 for k in ("wd", "dp", "L", "s")):
            continue
        if not valid(x["ui"]) or not valid(x["di"]) or x["ui"] <= x["di"]:
            continue
        kind = kinds.get(x["fg"], "cross" if x["x"] == 1 and not x["fg"] else None)
        if not kind or len(x["g"]) < 2 or not all(map(inside, x["g"])):
            continue
        name = u + "->" + v
        path = list(map(xy, x["g"]))
        check(math.dist(path[0], xy(nodes[u])) < 1 and math.dist(path[-1], xy(nodes[v])) < 1, name)
        extra.append(dict(name=name, a=cell(nodes[u]), b=cell(nodes[v]), width=x["wd"],
                          depth=x["dp"], length=x["L"], slope=x["s"], path=path, kind=kind))
        pairs.add(frozenset((u, v)))
    print("Eligible before excluding outgoing outlet conflicts", len(lengths), Counter(x["kind"] for x in extra))
    print("Conflicts", [n for n in [*lengths, *(x["name"] for x in extra)] if n.split("->")[0] in outlets])
    return dict(lengths=lengths, extensions=extra)


if __name__ == "__main__":
    result = prepare(Path(sys.argv[1]), Path(sys.argv[2]))
    output = Path(sys.argv[3])
    output.write_text(json.dumps(result, separators=(",", ":"), sort_keys=True, allow_nan=False) + "\n")
    print("SHA-256", hashlib.sha256(output.read_bytes()).hexdigest())
