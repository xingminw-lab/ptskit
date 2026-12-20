"""A single lane, four red and six green slots, with four arrival opportunities."""
from random import Random

from . import infer

SLOTS = (1, 3, 5, 10)
CASES = (49, 32, 8, 22)


def trajectory(t, cell, crossing):
    """Half-second position fixes from 90 m upstream through the stop line."""
    return [(i/2, max(15*(2*t-i/2), min(7.5*cell,15*(2*crossing-i/2))))
            for i in range(4*t-12, 4*crossing+1)]


def encode(points):
    """Read the first stop (or passage) from a complete, noise-free track."""
    for i, (sec, distance) in enumerate(points):
        if not distance or (i+1 < len(points) and points[i+1][1] == distance):
            t=round((sec+distance/15)/2)
            return t, round(distance/7.5), round(points[-1][0]-2*t)
    raise ValueError("Incomplete track")


def experiment_draws(n=320, seed=3635):
    """Arrival and reporting thresholds for common-random-number experiments.

    Consume original report draws only on arrivals, just as sample() does.
    An independent stream fills counterfactual report draws for missing cars.
    """
    rng, extra = Random(seed), Random(seed+1000003)
    for _ in range(n):
        row = []
        for _slot in SLOTS:
            u = rng.random()
            row.append((u, rng.random() if u < .5 else extra.random()))
        yield row


def sample(n=320, seed=3635):
    """Keep hidden arrivals separate from (projection, stop cell, delay) reports."""
    rng = Random(seed)
    for i in range(1, n+1):
        arrivals, reports = [0]*10, []
        rank = 0
        traces = []
        for t in SLOTS:
            if rng.random() < .5:
                arrivals[t-1] = 1
                rank += 1
                cross = max(t, 4+rank)
                seen = rng.random() < .2
                points = trajectory(t, rank if cross > t else 0, cross)
                traces.append(dict(seen=seen, points=points))
                if seen:
                    reports.append(encode(points))
        yield dict(id=i, arrivals=arrivals, reports=reports, traces=traces)


def observations(n=320, seed=3635):
    for row in sample(n, seed):
        yield row["reports"]


def _records(history):
    """Ranks count arrival opportunities, not elapsed slots.

    In the first three opportunities a direct pass identifies rank one.
    The last slot has no predecessor in the queue. It only informs a*phi.
    """
    records, late = [], 0
    for reports in history:
        early = [(SLOTS.index(t)+1, k or 1) for t, k, _ in reports if t <= 5]
        last, rank = early[-1] if early else (0, 0)
        records.append((len(early), last, rank))
        late += len(reports) - len(early)
    return records, late


def summary(history):
    slots = [0]*10
    delay = 0
    for reports in history:
        for t, _, d in reports:
            slots[t-1] += 1
            delay += d
    records, _ = _records(history)
    u = sum(t-m for m, t, _ in records)
    k = sum(r-m for m, _, r in records)
    h = sum(slots)/(len(history)*len(SLOTS))
    # Reparameterize by report probability h and conditional arrival q.
    a = h+(1-h)*k/u if u else None
    return dict(cycles=len(history), slots=slots, delay=delay, reports=sum(slots),
                u=u, k=k, h=h, a=a, phi=h/a if a else None)


def posterior(history, use_rank):
    records, late = _records(history)
    return infer(records, use_rank, red=3, extra=(len(history), late))
