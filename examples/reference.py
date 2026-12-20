"""Reproduce the numerical examples in chapters 1 to 3."""
from ptskit import corridor
from ptskit.lesson import CASES, sample, summary, posterior


cycles = list(sample())
history = [row["reports"] for row in cycles]
for number in CASES:
    print(number, "observations (projected slot, stop cell, delay in s)", history[number-1])
fit = summary(history[:80])
print("80 cycles", fit)
for n in [20, 80, 320]:
    s = posterior(history[:n], True)
    print(n, "cycles, posterior mean and 90% interval", s["a"], s["phi"])
for g in range(9):
    print("B start", g, "mean delay in seconds",
          *[round(corridor(.65, g, i)["delay"], 3) for i in [False, True]])
