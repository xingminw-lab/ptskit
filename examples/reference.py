from ptskit import cycle, update, corridor, simulate, infer

print("Six slots, E[X]",[r["mean"] for r in cycle(3,.5)])
print("Two silences and one noisy position",update(.5,.5))
for n in [20,80,320]:
    s = infer(list(simulate(n)),True)
    print(n,"cycles, posterior mean and 90% interval",s["a"],s["phi"])
for g in range(9):
    print("B start",g,"mean delay in seconds",*[round(corridor(.65,g,i)["delay"],3) for i in [False,True]])
