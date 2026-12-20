/* A forward implementation of Supplementary Note 3, Wang et al. (2024),
 * doi:10.1038/s41467-024-45427-4. Indices t start at 1. The state is
 * (R, Q), after service. A waiting edge starts at (t, n), while a
 * moving edge ends at (t, n-1). N is a display crop only.
 */
function queueDiagram(red, green, arrivals, N) {
  const period=red+green;
  if (![red,green,N].every(n=>Number.isInteger(n)&&n>0) ||
      !Array.isArray(arrivals)||!arrivals.length||arrivals.length%period||
      arrivals.some(a=>!Number.isFinite(a)||a<0||a>1))
    throw new RangeError('Supply whole cycles and valid Bernoulli probabilities');
  const zero=()=>Array(N+1).fill(0);
  function accumulate(map,r,q,p) {
    const key=r+','+q;
    if(!map.has(key))map.set(key,{r,q,p:0});
    map.get(key).p+=p;
  }
  let states=new Map();
  accumulate(states,0,0,1);
  return arrivals.map((a,i)=>{
    const t=i+1, step=i%period+1, cycle=Math.floor(i/period);
    const g=Math.max(0,step-red), split=green+step;
    const row={t,cycle,step,a,g,split,enter:zero(),old:zero(),transfer:zero(),
      wait:zero(),exit:zero(),again:zero(),r:0,q:0,y:0,b:0,total:[0]};
    const next=new Map();
    const add=(edge,lo,hi,p)=>{
      for(let n=Math.max(1,lo);n<=Math.min(hi,N);n++) edge[n]+=p;
    };
    for(const state of states.values()){
      const boundary=step===1 && cycle>0;
      if(boundary && state.r>0)throw new RangeError('An older queue persists beyond the two-queue assumption');
      const R=boundary?state.q:state.r, Q=boundary?0:state.q;
      for(const A of [0,1]){
        const p=state.p*(A?a:1-a);
        if(!p)continue;
        // S3–S7. Never factor the joint state into marginal distributions.
        const Y=Number(R+A>0), B=Number(g>0 && Q+Y>0);
        const r=R+A-Y, q=Q+Y-B;
        accumulate(next,r,q,p);
        row.r+=p*r;row.q+=p*q;row.y+=p*Y;row.b+=p*B;
        while(row.total.length<=r+q)row.total.push(0);
        row.total[r+q]+=p;
        // S1 and the five types in Fig. 3. Weight complete events before
        // marginalizing, including direct transit through an empty queue.
        if(A)add(row.enter,cycle?split+r+1:g+q+1,N,p);
        add(row.old,split+1,split+r,p);
        if(cycle && Y)add(row.transfer,g+q+1,split,p);
        add(row.wait,g+1,g+q,p);
        if(B)add(row.exit,1,g,p);
        if(R && Y && q && g+q<=N)row.again[g+q]+=p;
      }
    }
    row.states=Array.from(next.values());
    states=next;
    return row;
  });
}

// Arrival slots transcribed from the synthetic trajectory diagram, Fig. 1a.
function twoCycles(extra=0) {
  const slots=[1,2,4,5,6,8,13,16];
  return Array.from({length:16},(_,i)=>slots.includes(i+1)?1:
    (i>=8 && i<12?extra:0));
}

// Synthetic two-cycle variation. Keep the original Fig. 1 sequence available
// separately in twoCycles() for comparison with the supplement.
function carryLesson(extra=0){
  const fixed=[1,3,4,5,6,7,14,16];
  return Array.from({length:16},(_,i)=>fixed.includes(i+1)?1:i>=8&&i<12?extra:0);
}
if(typeof module!=='undefined' && module.exports)module.exports={queueDiagram,twoCycles,carryLesson};
