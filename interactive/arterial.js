/* Six bidirectional point queues. One slot = 2 s, one cell = 7.5 m.
 * Distances in cells grow from A (south) toward F (north). */
function arterialModel(seed=2026) {
  const period = 45, green = 20, red = period - green, cycles = 1024;
  const links = [10, 8, 12, 9, 11], sites = [32];
  links.forEach(t => sites.push(sites.at(-1) + 4*t));
  const length = sites.at(-1) + 32;
  const base = [5, 12, 25, 26, 42, 4];
  const mod = t => ((t % period) + period) % period;
  const signed = t => mod(t + 22) - 22;
  const order = [[5,4,3,2,1,0], [0,1,2,3,4,5]];
  const zeros = n => new Float64Array(n);
  const sum = arr => arr.reduce((a,b)=>a+b,0);
  function demand(d) {
    const a = zeros(period);
    for (let j=0;j<green;j++) a[mod(Math.floor(j*period/green) + 3*d)] = d ? .60 : .45;
    return a;
  }
  const input = [demand(0), demand(1)];

  // A repeating set of at most G possible arrival slots per cycle, each with
  // at most one arrival. This holds after a link shift as well. Even in the
  // full-demand case the queue empties by the end of each green. Thus there
  // is a known empty cut immediately before red for every relative offset.
  function approach(a, b, cells, edges=true) {
    const p = zeros(green+2), out = zeros(period);
    p[0]=1;
    const moves = [], holds = [], mean = zeros(period);
    let stops=0;
    for (let i=0;i<period;i++) {
      const t=mod(b-red+i), rate=a[t], open=i>=red;
      const g=open ? i-red+1 : 0;
      // Summing the occupied states avoids tiny negative releases when a
      // numerically empty queue has p[0] slightly greater than one.
      let release=0;
      if(open)for(let k=1;k<=green;k++)release+=p[k];
      release=Math.min(1,release);
      const through=open ? rate*(1-release) : 0;
      out[t]=Math.min(1,release+through);
      stops+=rate-through;

      // A new arrival facing k waiting vehicles stops at cell g+k in green
      // (unless k=0), or cell k+1 in red. A previously stopped departure
      // traverses cells g..1. Direct and released traffic are disjoint.
      if(edges) {
        const move=zeros(cells+1);
        let inbound=through;
        for(let n=1;n<=cells;n++) {
          const k=n-1-(open?g:1);
          if(k>=(open?1:0) && k<p.length)inbound+=rate*p[k];
          move[n]=inbound+(n<=g?release:0);
        }
        moves[t]=move;
      }

      for(let k=green;k>0;k--)p[k]=(1-rate)*p[k]+rate*p[k-1];
      p[0]*=1-rate;
      if(open) {
        p[0]+=p[1];
        for(let k=1;k<=green;k++)p[k]=p[k+1];
      }
      const wait=edges ? zeros(cells+1) : null;
      let tail=0;
      for(let k=green;k>0;k--) {
        tail+=p[k];
        mean[t]+=tail;
        if(edges && g+k<=cells)wait[g+k]=tail;
      }
      if(edges)holds[t]=wait;
    }
    if(Math.abs(p[0]-1)>1e-8)throw Error('Green does not clear this approach');
    return {a,b,cells,out,moves,holds,mean,delay:2*sum(mean),stops};
  }

  function forecast(offsets, edges=true) {
    const paths=order.map((ids,d)=>{
      const rows=[];
      let a=input[d], delay=0, stops=0;
      for(let k=0;k<ids.length;k++) {
        const id=ids[k], travel=k ? links[Math.min(id,ids[k-1])] : 8;
        if(k) {
          const out=rows.at(-1).out;
          a=out.map((_,t)=>out[mod(t-travel)]);
        }
        const row=approach(a,offsets[id],4*travel,edges);
        delay+=row.delay;
        stops+=row.stops;
        rows.push({...row,id});
      }
      const count=sum(input[d]);
      return {rows,count,delay:delay/count,stops:stops/count};
    });
    return aggregate(paths);
  }
  function aggregate(paths) {
    const avg=key=>paths.reduce((s,p)=>s+p.count*p[key],0)/paths.reduce((s,p)=>s+p.count,0);
    return {paths,delay:avg('delay'),stops:avg('stops')};
  }

  const simulate=typeof pointQueue==='function'?pointQueue:require('./point-queue.js');
  const {streams,replay}=simulate({input,seed,cycles,period,green,links,order,aggregate});

  // Empirical two-slot table for the first stop line. Times are absolute
  // slots, including the cyclic boundary, and must be paired by period.
  function pairAtEntry(entry,first=14){
    const flags=new Uint8Array(cycles);
    for(const t of entry){
      const phase=mod(t);
      if(phase!==first && phase!==first+1)continue;
      const c=(Math.floor(t/period)%cycles+cycles)%cycles;
      flags[c]|=phase===first?2:1;
    }
    const counts=[0,0,0,0];
    for(const flag of flags)counts[flag]++;
    const n1=counts[2]+counts[3],n2=counts[1]+counts[3],both=n1*n2/cycles;
    return {counts,independent:[cycles-n1-n2+both,n2-both,n1-both,both]};
  }
  function travel(d,i) {
    return Math.abs(sites[i]-sites[order[d][0]])/4;
  }
  // Project each green back to the first stop line. The common feasible
  // interval may straddle time zero. Here G < C/2 so it is connected.
  function band(plan,d) {
    const inBand=t=>plan.every((b,i)=>mod(t+travel(d,i)-b)<green);
    let width=0, start=0;
    for(let t=0;t<period;t++)if(inBand(t)){
      if(!inBand(t-1))start=t;
      width++;
    }
    return {start,width,contains:t=>mod(t-start)<width};
  }
  // Fixed speeds, cycle and splits. Set the north band anchor first and
  // enumerate all relative south band starts. The two equal bands fit at
  // node i iff width + circular distance between their starts <= G.
  function maxBand(slack=.5) {
    let width=-1, gaps;
    for(let delta=0;delta<period;delta++) {
      const diff=sites.map((_,i)=>signed(delta+travel(0,i)-travel(1,i)));
      const possible=green-Math.max(...diff.map(Math.abs));
      if(possible>width){width=possible;gaps=diff}
    }
    if(width<=0)throw Error('No two-way green band');
    return sites.map((_,i)=>{
      const start=base[0]+travel(1,i)+Math.min(0,gaps[i]);
      const spare=green-width-Math.abs(gaps[i]);
      return mod(start-Math.round(slack*spare));
    });
  }
  function wave(d) {
    const plan=base.slice(), ids=order[d];
    for(let k=1;k<ids.length;k++){
      const i=ids[k], j=ids[k-1];
      plan[i]=mod(plan[j]+links[Math.min(i,j)]);
    }
    return plan;
  }
  // Optimize approximate two-way delay, not stops or exact replay.
  function improve(start) {
    const plan=start.slice();
    let best=forecast(plan,false).delay;
    for(let iter=0;iter<4;iter++) {
      const before=best;
      for(let i=0;i<plan.length;i++) {
        let chosen=plan[i];
        for(let t=0;t<period;t++) {
          plan[i]=t;
          const value=forecast(plan,false).delay;
          if(value<best-1e-7){best=value;chosen=t}
        }
        plan[i]=chosen;
      }
      if(best===before)break;
    }
    return plan;
  }
  return {period,green,red,links,sites,length,base,mod,signed,order,cycles,
          input,streams,approach,forecast,replay,pairAtEntry,wave,improve,travel,band,maxBand};
}
if(typeof module!=='undefined' && module.exports)module.exports=arterialModel;
