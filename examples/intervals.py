"""Repeated-sample calibration for the ten-slot synthetic lesson.

Run with PYTHONPATH=src python3 examples/intervals.py. Each repetition uses
one new stream; the 20, 80 and 320-cycle experiments use nested prefixes.
"""
import json
from statistics import mean
from ptskit.lesson import observations, posterior


def trial(first_seed=12000, repeats=400):
    sizes = (20, 80, 320)
    rows = {n: [] for n in sizes}
    for seed in range(first_seed, first_seed + repeats):
        history = list(observations(max(sizes), seed))
        for n in sizes:
            p = posterior(history[:n], True)
            rows[n].append({name: p[name][1:] for name in ("a", "phi")})
    result = {}
    for size, records in rows.items():
        result[size] = {}
        for name, truth in (("a", .50), ("phi", .20)):
            intervals = [r[name] for r in records]
            result[size][name] = dict(
                covered=sum(left <= truth <= right for left, right in intervals),
                width=round(mean(right-left for left, right in intervals), 6),
                trials=repeats,
                intervals=intervals,
            )
    return result


if __name__ == "__main__":
    print(json.dumps(trial(), separators=(",", ":")))
