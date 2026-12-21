// Independent Monte Carlo reference. One draw per potential arrival.
// A route is an ordered array of individual vehicles, not a flow curve.
// The same seeded arrivals are reused when comparing alternative timings.
function pointQueue({input, seed=2026, cycles, period, green, links, order, aggregate}) {
  const mod=t=>((t%period)+period)%period;
  const zeros=n=>new Float64Array(n);
  const freeTime=links.reduce((a,b)=>a+b,0);
  function synthetic(a, seed) {
    const cars=[];
    for(let c=0;c<cycles;c++)for(let j=0;j<period;j++){
      if(!a[j])continue;
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      if(seed/4294967296<a[j])cars.push(c*period+j);
    }
    return cars;
  }
  const streams=input.map((a,d)=>synthetic(a,seed+d));
  // Newell's translated leader trajectory in inverse (passage-time) form.
  // R[n] is the last time the car is at cell n upstream. A stopped car can
  // occupy a cell for an interval. A cell takes 0.25 slots to traverse and
  // the leader's trajectory is shifted upstream one cell and later by 0.75.
  function newell(arrivals, b, cells) {
    const size=arrivals.length, span=cycles*period;
    const R=zeros(cells+1).fill(-Infinity);
    const rank=new Uint16Array(size), leave=zeros(size);
    // At most one arrival per step. Two full cycles include an empty cut.
    for(let j=-Math.min(size,2*period);j<size;j++) {
      const a=j<0?arrivals[size+j]-span:arrivals[j];
      let stop=0;
      // Descending order reads the preceding car's times at n-1.
      for(let n=cells;n>=1;n--){
        const free=a-.25*n;
        R[n]=Math.max(free,R[n-1]+.75);
        if(n===1) {
          const phase=mod(R[1]+.25-b);
          if(phase>=green)R[1]+=period-phase;
        }
        if(!stop && R[n]>free)stop=n;
      }
      R[0]=R[1]+.25;
      if(stop>=cells)throw Error('This trajectory needs physical spillback');
      if(j>=0) {
        // In this experiment queues clear every cycle. Each delayed car
        // has one stop, with free-running segments on both sides of it.
        if(stop && (R[stop]+stop*.25!==R[0] || R[stop+1]+(stop+1)*.25!==a))
          throw Error('Single-stop representation violated');
        rank[j]=stop;
        leave[j]=R[0];
      }
    }
    return {rank,leave};
  }
  // Slot-wise conservation from an empty cut. Start a full cycle before
  // the first retained vehicle and use the preceding sample as warm-up.
  // The nth departure belongs to the nth arrival, including direct passes.
  function byStep(arrivals,b) {
    const n=arrivals.length, span=cycles*period;
    const start=arrivals[0]-period-mod(arrivals[0]-b-green);
    const at=j=>j<0?arrivals[j+n]-span:arrivals[j];
    let j=0;
    while(j>-n && at(j-1)>=start)j--;
    let x=0, served=j;
    const result=zeros(n);
    for(let t=start;served<n;t++){
      if(t>arrivals[n-1]+2*period)throw Error('Insufficient green');
      if(j<n && at(j)===t){x++;j++}
      if(x && mod(t-b)<green){
        if(served>=0)result[served]=t;
        served++;x--;
      }
    }
    return result;
  }
  function replay(offsets, index=0, empirical=false, fifoOnly=false) {
    const paths=order.map((ids,d)=>{
      const first=streams[d], count=first.length;
      let times=first, delay=0, stops=0, entry;
      const traces=[], rows=[], waits=[], arrivalSlots=[];
      for(let j=0;j<count;j++)if(typeof index==="function"?index(first[j]):Math.floor(first[j]/period)===index)traces.push({j,legs:[]});
      ids.forEach((id,k)=>{
        const travel=k?links[Math.min(id,ids[k-1])]:8;
        const arrivals=k?times.map(t=>t+travel):times;
        const b=offsets[id], span=cycles*period;
        // Cars are ordered by their original, unwrapped entry times. One
        // warm-up pass includes a waiting tail from the last observed cycle.
        let last=-Infinity;
        function pass(){
          return arrivals.map(at=>{
            const ready=Math.max(last+1,at);
            const phase=mod(ready-b);
            return last=ready+(phase<green?0:period-phase);
          });
        }
        pass();
        last-=span;
        const boundary=last;
        const queue=pass();
        const samples=empirical&&!fifoOnly?byStep(arrivals,b):null;
        // With at most G arrivals and a clearing green, every departure
        // before a delayed car in this green is a leader. Its waiting
        // cell is thus the 1-based slot in that green. The interactive
        // view skips the two redundant verifiers during a drag.
        const follower=fifoOnly?{
          leave:Float64Array.from(queue),
          rank:Uint16Array.from(queue,(t,j)=>t===arrivals[j]?0:1+mod(t-b))
        }:newell(arrivals,b,4*travel);
        times=follower.leave;
        if(!k)entry=times;
        if(last-span!==boundary)throw Error('Missing periodic boundary');
        // Preserve the same vehicle index at every junction. Unlike the
        // periodic clock, elapsed waiting time must not wrap at 90 seconds.
        waits.push(times.map((t,j)=>t-arrivals[j]));
        arrivalSlots.push(Uint8Array.from(arrivals,mod));
        for(let j=0;j<count;j++) {
          if(queue[j]!==times[j])throw Error('Newell and FIFO disagree on departure');
          if(samples && samples[j]!==times[j])throw Error('Cumulative departures disagree with vehicle IDs');
          delay+=times[j]-arrivals[j];
          stops+=+(times[j]>arrivals[j]);
        }
        if(empirical) {
          // Accumulate edge counts in projected coordinates, before shear.
          const cells=4*travel;
          const matrix=()=>Array.from({length:period},()=>zeros(cells+1));
          const moves=matrix(), holds=matrix(), out=zeros(period);
          for(let j=0;j<count;j++){
            const t=mod(arrivals[j]), u=mod(times[j]);
            const rank=follower.rank[j];
            out[u]+=1/cycles;
            for(let n=cells;n>rank;n--)moves[t][n]+=1/cycles;
            for(let n=rank;n>0;n--)moves[u][n]+=1/cycles;
            for(let h=arrivals[j];h<times[j];h++)holds[mod(h)][rank]+=1/cycles;
          }
          rows.push({id,cells,out,moves,holds});
        }
        for(const {j,legs} of traces) {
          const shift=typeof index==="function"?0:index*period;
          const at=arrivals[j]-shift, leave=times[j]-shift;
          // A stop's spatial rank is the position of its eventual service
          // slot in the green. An empty queue permits immediate passage.
          const rank=follower.rank[j];
          legs.push({id,at,leave,rank,cells:4*travel});
        }
      });
      const nonstop=times.filter((t,i)=>t-entry[i]===freeTime).length;
      return {count:count/cycles,delay:2*delay/count,stops:stops/count,waits,arrivalSlots,traces,rows,
              nonstop:nonstop/count, entry};

    });
    return aggregate(paths);
  }
  return {streams,replay,newell,byStep};
}
if(typeof module!=='undefined' && module.exports)module.exports=pointQueue;
