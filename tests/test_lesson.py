import unittest
from itertools import product
from math import prod

from ptskit.lesson import SLOTS, sample, summary, posterior


def exact_likelihood(history, a, phi):
    """Marginalize over all four-slot vehicle and reporting outcomes."""
    weights = {}
    for config in product(range(3), repeat=4):
        rank, records = 0, []
        for t, kind in zip(SLOTS, config):
            if kind:
                rank += 1
            if kind == 2:
                records.append((t, rank if t < 5 or (t == 5 and rank > 1) else 0))
        prob = prod((1-a, a*(1-phi), a*phi)[kind] for kind in config)
        key = tuple(records)
        weights[key] = weights.get(key, 0) + prob
    return prod(weights[tuple((t, n) for t, n, _ in row)] for row in history)


class Lesson(unittest.TestCase):
    def setUp(self):
        self.cycles = list(sample())
        self.history = [c["reports"] for c in self.cycles[:80]]

    def test_samples(self):
        self.assertEqual(self.history[21], [(5, 3, 4)])
        self.assertEqual(self.history[48], [])
        self.assertEqual(self.history[31], [(5, 0, 0)])
        self.assertEqual(self.history[7], [(5, 2, 2)])
        s = summary(self.history)
        self.assertEqual(s["slots"], [7, 0, 10, 0, 9, 0, 0, 0, 0, 6])
        self.assertEqual((s["reports"], s["k"], s["u"]), (32, 9, 25))
        self.assertAlmostEqual(s["a"], .424)
        self.assertAlmostEqual(s["phi"], .1/.424)

    def test_likelihood_ratio(self):
        # An independent sum over hidden histories must reproduce both factors.
        def reduced(a, phi):
            v = a * phi
            q = a * (1-phi)/(1-v)
            return v**32 * (1-v)**288 * q**9 * (1-q)**16
        for a, phi in [(.3, .25), (.424, .1/.424), (.6, .2), (.25, .4)]:
            self.assertAlmostEqual(
                exact_likelihood(self.history, a, phi) / exact_likelihood(self.history, .5, .2),
                reduced(a, phi)/reduced(.5, .2), places=10)

    def test_credible_intervals(self):
        self.assertEqual(posterior(self.history, True)["a"], [.4184, .28, .56])
        self.assertEqual(posterior(self.history, True)["phi"], [.2519, .16, .36])
        self.assertEqual(posterior([c["reports"] for c in self.cycles], True)["a"],
                         [.5061, .44, .58])
        self.assertEqual(posterior(self.history, False)["a"],
                         posterior(self.history, False)["phi"])
