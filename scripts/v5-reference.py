"""Compare a synthetic isolated steady-flow case with EPA SWMM via swmm-toolkit 0.17.0."""
import json
import sys
import tempfile
from pathlib import Path
from swmm.toolkit import solver
from swmm.toolkit.shared_enum import LinkResult

case = """[TITLE]
CrisisRoute independent steady reach check
[OPTIONS]
FLOW_UNITS CMS
FLOW_ROUTING KINWAVE
START_DATE 01/01/2020
START_TIME 00:00:00
REPORT_START_DATE 01/01/2020
END_DATE 01/01/2020
END_TIME 02:00:00
REPORT_STEP 00:01:00
ROUTING_STEP 00:00:01
[JUNCTIONS]
A 1.0 2
[OUTFALLS]
B 0.5 FREE NO
[CONDUITS]
Reach A B 100 0.016 0 0 0 0
[XSECTIONS]
Reach RECT_OPEN 1 1.2 0 0 1
[INFLOWS]
A FLOW "" FLOW 1 1 0.12
[REPORT]
LINKS ALL
"""
candidate = json.loads(Path(sys.argv[1]).read_text())["uniform"]
with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp) / "test.inp"
    path.write_text(case)
    rpt = path.with_suffix(".rpt")
    try:
        solver.swmm_open(str(path), str(rpt), str(path.with_suffix(".out")))
        solver.swmm_start(False)
        while solver.swmm_step() > 0:
            pass
        final = dict(flow=solver.link_get_result(0, LinkResult.FLOW),
                     depth=solver.link_get_result(0, LinkResult.DEPTH))
        solver.swmm_end()
        solver.swmm_close()
    except Exception:
        if rpt.exists():
            print(rpt.read_text()[-1500:])
        raise
    errors = {k: abs(candidate[k]-v)/v for k, v in final.items()}
    print(json.dumps(dict(engine=solver.swmm_get_version(), routing="KINWAVE", seconds=7200,
                          reference=final, candidate=candidate, relative_error=errors), indent=2))
    if not all(v < 0.02 for v in errors.values()):
        raise ValueError("Failed 2 percent tolerance")
