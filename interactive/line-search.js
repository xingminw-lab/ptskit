// One coordinate is an adjacent relative offset. Move the complete suffix
// of the arterial by the same amount so all other relative offsets are fixed.
function lineSearch(model) {
  const n=model.period;
  const slots=Array.from({length:n},(_,i)=>i);
  const shift=i=>2*(i-Math.floor(n/2));
  function evaluate(link,i) {
    const plan=model.base.map((b,j)=>model.mod(b+(j>link?shift(i)/2:0)));
    const f=model.forecast(plan,false);
    return {i,plan,paths:f.paths.map(p=>({delay:p.delay,stops:p.stops})),
            delay:f.delay, stops:f.stops, cost:f.delay+10*f.stops};
  }
  // GP posterior with a periodic covariance and a small diagonal nugget.
  function posterior(samples) {
    const size=samples.length;
    const mean=samples.reduce((s,p)=>s+p.y,0)/size;
    const scale=Math.max(1,Math.sqrt(samples.reduce((s,p)=>s+(p.y-mean)**2,0)/size));
    const cov=(i,j)=>Math.exp(-2*Math.sin(Math.PI*(i-j)/n)**2/.68**2);
    const L=samples.map(()=>new Float64Array(size));
    for(let i=0;i<size;i++)for(let j=0;j<=i;j++){
      let v=cov(samples[i].i,samples[j].i)+(i===j?1e-6:0);
      for(let k=0;k<j;k++)v-=L[i][k]*L[j][k];
      L[i][j]=i===j?Math.sqrt(v):v/L[j][j];
    }
    function solve(x) {
      for(let i=0;i<size;i++) {
        for(let j=0;j<i;j++)x[i]-=L[i][j]*x[j];
        x[i]/=L[i][i];
      }
      return x;
    }
    const residual=solve(samples.map(p=>(p.y-mean)/scale));
    return slots.map(i=>{
      const v=solve(samples.map(p=>cov(i,p.i)));
      const mu=mean+scale*v.reduce((s,vj,j)=>s+vj*residual[j],0);
      const sd=scale*Math.sqrt(Math.max(0,1-v.reduce((s,x)=>s+x*x,0)));
      return {i,mu,sd};
    });
  }
  function improvement(mu,sd,best) {
    if(sd<1e-9)return Math.max(0,best-mu);
    const z=(best-mu)/sd, pdf=Math.exp(-.5*z*z)/Math.sqrt(2*Math.PI);
    const t=1/(1+.2316419*Math.abs(z));
    const tail=pdf*t*(.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
    const cdf=z>=0?1-tail:tail;
    return Math.max(0,(best-mu)*cdf+sd*pdf);
  }

  // Only the callback for the selected point is evaluated. The exhaustive
  // plot is a separate reference and never enters the surrogate.
  function bayes(query,budget) {
    if(!Number.isInteger(budget)||budget<3||budget>n)throw RangeError('Invalid budget');
    const samples=[], seen=new Set();
    const take=i=>{samples.push({i,y:query(i)});seen.add(i)};
    [7,22,37].forEach(take);
    while(true) {
      const best=samples.reduce((a,b)=>a.y<=b.y?a:b);
      const post=posterior(samples);
      let next=null, high=-1;
      for(const p of post)if(!seen.has(p.i)){
        const value=improvement(p.mu,p.sd,best.y);
        if(value>high){high=value;next=p.i}
      }
      if(samples.length===budget)return {samples,best,post,next};
      take(next);
    }
  }
  return {slots,shift,evaluate,bayes,improvement};
}
if(typeof module!=='undefined'&&module.exports)module.exports=lineSearch;
