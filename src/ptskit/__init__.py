"""Small reference models for a single-lane signal. Synthetic teaching data only."""
from math import comb, exp, log, log1p
from random import Random


def mean(p):
    return sum(i * v for i, v in enumerate(p))


def normalize(p):
    s = sum(p)
    if s <= 0:
        raise ValueError("Observation has zero probability")
    return [v / s for v in p]


def step(p, a, green):
    """One Bernoulli arrival, then at most one departure. Index = queue size."""
    if not 0 <= a <= 1:
        raise ValueError("Arrival probability outside [0,1]")
    z = [0.] * (len(p) + 1)
    for k, v in enumerate(p):
        z[k] += (1-a)*v
        z[k+1] += a*v
    if not green:
        return z, 0.
    return [z[0]+z[1]]+z[2:], 1-z[0]


def cycle(red, rate):
    """Empty start, red then equally long green, no new arrivals on green."""
    p, frames = [1.], []
    for t in range(1, 2*red+1):
        p, departure = step(p, rate if t <= red else 0., t > red)
        g = max(0, t-red)
        # Space cell n=1 is nearest to stop line. Occupancy after service.
        hold = [sum(p[n-g:]) if n > g else 0. for n in range(1,red+1)]
        frames.append(dict(p=p, hold=hold, leave=departure, mean=mean(p)))
    return frames


def update(a, phi, likelihood=(.2, .8, .2)):
    """Two silences then one arrival report. Likelihood conditional on queue rank."""
    if not (0 <= a <= 1 and 0 <= phi <= 1 and 0 < a*phi < 1):
        raise ValueError("Incompatible observation pattern")
    q = a*(1-phi)/(1-a*phi)
    prior = [0., (1-q)**2, 2*q*(1-q), q*q]
    post = normalize([0.]+[w*v for w,v in zip(prior[1:], likelihood, strict=True)])
    return q, prior, post


def simulate(n=320, seed=2026, red=12, a=.5, phi=.15):
    """Return only (number of reports, last reported slot, rank of last probe)."""
    rng = Random(seed)
    for _ in range(n):
        rank = reports = last = position = 0
        for t in range(1,red+1):
            if rng.random() < a:
                rank += 1
                if rng.random() < phi:
                    reports += 1
                    last, position = t, rank
        yield reports, last, position


def infer(records, use_rank, red=12, *, extra=(0, 0)):
    """Rank data plus optional (opportunities, reports) with no rank information."""
    n, m, k, unseen = len(records)*red + extra[0], extra[1], 0, 0
    for reports, last, position in records:
        m += reports
        k += position-reports
        unseen += last-reports
    grid = [i/50 for i in range(1,50)]
    logp = []
    for a in grid:
        for phi in grid:
            v = m*log(a*phi)+(n-m)*log1p(-a*phi)
            if use_rank:
                q = a*(1-phi)/(1-a*phi)
                v += k*log(q)+(unseen-k)*log1p(-q)
            logp.append(v)
    mx = max(logp)
    density = [exp(v-mx) for v in logp]
    p = normalize(density)
    size = len(grid)
    def summary(marginal):
        def quantile(q):
            return next(x for j,x in enumerate(grid) if sum(marginal[:j+1]) >= q)
        return [round(sum(x*y for x,y in zip(grid,marginal)),4),quantile(.05),quantile(.95)]
    return dict(reports=m, a=summary([sum(p[i*size:(i+1)*size]) for i in range(size)]),
                phi=summary([sum(p[j::size]) for j in range(size)]),
                heat=[round(255*x) for x in density])


def platoons(rate, independent=False):
    """Four independent potential red arrivals at A, four successive discharge slots."""
    counts = [comb(4,k)*rate**k*(1-rate)**(4-k) for k in range(5)]
    if not independent:
        return [([int(i<k) for i in range(4)],p) for k,p in enumerate(counts)]
    rows = [([], 1.)]
    for j in range(1,5):
        marginal = sum(counts[j:])
        rows = [(a+[b], p*(marginal if b else 1-marginal)) for a,p in rows for b in (0,1)]
    return rows


def corridor(rate, start, independent=False):
    """B sees A's four departure slots shifted by three. Non-wrapping green at B.

    At most four arrivals per cycle, over four slots. One previous cycle from
    empty suffices: the end-of-cycle backlog is exactly the post-green suffix.
    """
    if not 0 < rate <= 1 or start not in range(9):
        raise ValueError("Check demand and offset")
    rows = platoons(rate, independent)
    total, residual = 0., 0.
    curve = [0.]*12
    for previous,w in rows:
        for current,v in rows:
            queue = sum(previous[max(0,start+4-3):])
            for t,incoming in enumerate([0]*3+current+[0]*5):
                queue = max(0,queue+incoming-int(start<=t<start+4))
                curve[t] += w*v*queue
                total += w*v*queue
            residual += w*v*(queue>0)
    return dict(delay=2*total/(4*rate), residual=residual, mean=curve)



def moments(reports, delay):
    """Exact inverse for three red arrival slots and three clear green slots."""
    a = (delay-4)/2
    if not 0 < reports <= a <= 1:
        raise ValueError("No feasible interior-demand estimate")
    return a, reports/a


def project(physical_time, upstream_distance, speed=15., spacing=7.5):
    """Physical seconds/metres -> projected seconds and a dimensionless cell."""
    if speed <= 0 or spacing <= 0:
        raise ValueError("Positive speed and spacing required")
    return physical_time + upstream_distance/speed, upstream_distance/spacing


def unproject(projected_time, cell, speed=15., spacing=7.5):
    if speed <= 0 or spacing <= 0:
        raise ValueError("Positive speed and spacing required")
    return projected_time - cell*spacing/speed, cell*spacing


def filter_red(reports, a=.55, phi=.1):
    """Known arrival rate, initially empty. None = silence, integer = exact new tail.

    Yield posterior distributions at successive red slots. Consume subsequent
    green slots using step(p, 0, True) when there are no more arrivals.
    """
    if not 0 <= a <= 1 or not 0 <= phi <= 1:
        raise ValueError("Check probabilities")
    p = [1.]
    for rank in reports:
        if rank is None:
            if a*phi==1:
                raise ValueError("Silence is impossible")
            p,_ = step(p,a*(1-phi)/(1-a*phi),False)
        else:
            if type(rank) is not int or not 1 <= rank <= len(p) or not p[rank-1]*a*phi:
                raise ValueError("Rank observation incompatible with earlier evidence")
            p = [0.] * rank + [1.]
        yield p
