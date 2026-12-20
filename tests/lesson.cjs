const test=require('node:test');
const assert=require('node:assert/strict');
const {queueDiagram,twoCycles,carryLesson}=require('../interactive/residual.js');
const {replayReports,physicalProbe,opening}=require('../interactive/observations.js');
const total=a=>a.reduce((s,x)=>s+x,0);
function close(x,y){assert.ok(Math.abs(x-y)<1e-10,x+' != '+y)}
function checkConservation(rows) {
  let prob=[1], holds=[];
  for(const row of rows) {
    const {enter,old,transfer,wait,exit,states,g,a}=row;
    close(total(states.map(o=>o.p)),1);
    const move=enter.map((v,k)=>v+transfer[k]+exit[k]);
    const stay=old.map((v,k)=>v+wait[k]);
    close(move[1],row.b);
    close(move.at(-1),a);
    close(total(stay),row.r+row.q);
    for(let k=1;k<move.length-1;k++){
      close(move[k+1]+(holds[k]||0),move[k]+stay[k]);
    }
    holds=stay;
    const next=Array(prob.length+1).fill(0);
    prob.forEach((w,k)=>{
      next[Math.max(0,k-Number(g>0))]+=w*(1-a);
      next[k+1-Number(g>0)]+=w*a;
    });
    next.forEach((w,k)=>close(w,row.total[k]||0));
    prob=next;
  }
}
test('Fig. 1: full cycle queues, stopping cells, arrivals, transfers and departures',()=>{
  const rows=queueDiagram(4,4,twoCycles(),16);
  checkConservation(rows);
  assert.deepEqual(rows.filter(r=>r.a).map(r=>r.t),[1,2,4,5,6,8,13,16]);
  assert.deepEqual(rows.map(r=>r.r+r.q),[1,2,2,3,3,3,2,2,2,2,2,2,2,1,0,0]);
  assert.deepEqual(rows.filter(r=>r.b).map(r=>r.t),[5,6,7,8,13,14,15,16]);
  assert.deepEqual(rows.slice(7,10).map(r=>r.cycle?[r.r,r.q]:[r.q,0]),[[2,0],[1,1],[0,2]]);
  assert.equal(rows[7].wait[5]+rows[7].wait[6],2);
  assert.equal(rows[8].old[6],1);
  assert.equal(rows[8].again[1]+rows[9].again[2],2);
  assert.equal(total(rows.map(r=>total(r.again))),2);
});
test('Five segment probabilities agree with enumerating second-red trajectories',()=>{
  for(const generate of [twoCycles,carryLesson])for(const p of [0,.2,.5,.95,1]){
    const rows=queueDiagram(4,4,generate(p),17);
    checkConservation(rows);
    const paths=Array.from({length:16},(_,bits)=>{
      const a=generate();let w=1;
      for(let i=0;i<4;i++){a[8+i]=bits>>i&1;w*=a[8+i]?p:1-p}
      return {w,rows:queueDiagram(4,4,a,17)};
    });
    rows.forEach((row,i)=>{
      for(const type of ['enter','old','transfer','wait','exit','again']){
        row[type].forEach((v,n)=>close(v,total(paths.map(path=>path.w*path.rows[i][type][n]))));
      }
    });
  }
  assert.throws(()=>queueDiagram(4,4,Array(24).fill(1),30),RangeError);
});
test('Selectable cycles agree with weighted waiting time and local conservation',()=>{
  for(let r=2;r<=23;r++)for(const a of [.05,.5,.95]){
    const rows=queueDiagram(r,r+2,Array.from({length:2*r+2},(_,i)=>i<=r||i===2*r+1?a:0),r+2);
    checkConservation(rows);
    close(2*total(rows.map(v=>v.q))/((r+2)*a),r*(r+1)*(1+a)/(r+2));
    close(rows.at(-1).total[0],1);
  }
});
test('Independent enumeration of 81 complete arrival/report histories and all observed prefixes',()=>{
  const checks=new Map(),moves=Array.from({length:11},()=>Array(5).fill(0));
  const stops=moves.map(a=>a.slice());
  let vehicles=0,loss=0;
  for(let code=0;code<81;code++){
    const reports=[],cars=[];
    let w=1,idx=code;
    for(const t of [1,3,5,10]){
      const v=idx%3;idx=Math.floor(idx/3);w*=[.5,.4,.1][v];
      if(!v)continue;
      const cross=Math.max(t,5+cars.length),n=cross>t?cars.length+1:0;
      cars.push({t,cross,n});
      if(v===2)reports.push([t,n]);
    }
    for(const {t,cross,n} of cars){
      vehicles+=w;loss+=w*2*(cross-t);
      for(let k=4;k>n;k--)moves[t][k]+=w;
      for(let k=n;k>0;k--)moves[cross][k]+=w;
      for(let j=t;j<cross;j++)stops[j][n]+=w;
    }
    for(let i=1;i<=10;i++){
      const prefix=reports.filter(([t])=>t<=i);
      const key=JSON.stringify([i,prefix]);
      const count=cars.filter(c=>c.t<=i&&i<c.cross).length;
      if(!checks.has(key))checks.set(key,[0,0,0]);
      checks.get(key)[count]+=w;
    }
  }
  close(loss/vehicles,3.75);
  for(const [key,weights] of checks){
    const [t,reports]=JSON.parse(key);
    const trace=replayReports(reports,t);
    close(trace.reduce((w,r)=>w*r.likelihood,1),total(weights));
    weights.forEach((w,k)=>close(w/total(weights),trace.at(-1).p[k]||0));
  }
  const rows=queueDiagram(4,6,[.5,0,.5,0,.5,0,0,0,0,.5],4);
  for(const row of rows)for(let k=1;k<=4;k++){
    close(moves[row.t][k],row.enter[k]+row.exit[k]);close(stops[row.t][k],row.wait[k]);
  }
  const {events}=opening();
  close(total(events.map(r=>r.likelihood)),1);
  close(events[3].likelihood,16/810);
  assert.deepEqual(replayReports([[5,3]],4),replayReports([],4));
  assert.deepEqual(physicalProbe(5,3),[[4,90],[8.5,22.5],[12.5,22.5],[14,0]]);
});

// No trajectory encoded by the filter is fabricated from an assumed queue.
// Verify every prefix against the separate generator and FIFO service times.
const {observe}=require('../interactive/observations.js');
const {execFileSync}=require('node:child_process');
const network=require('../interactive/arterial.js');
const returnOptions=require('../interactive/coordination.js');
test('Every sampled track, every time prefix, without future fixes',()=>{
  const cycles=JSON.parse(execFileSync('python3',['-c',
    'import json,sys;sys.path.insert(0,"src");from ptskit.lesson import sample;print(json.dumps(list(sample())))'],
    {cwd:require('node:path').join(__dirname,'..'),maxBuffer:4*1024*1024}));
  let events=0;
  for(const cycle of cycles){
    let previous=0,index=0;
    for(const [j,a] of cycle.arrivals.entries()){
      if(!a)continue;
      const t=j+1,cross=Math.max(t,5,previous+1);
      previous=cross;
      const track=cycle.traces[index++];
      const expected=[t,cross>t?index:0];
      assert.equal(track.points.at(-1)[0],2*cross);
      if(!track.seen)continue;
      events++;
      for(let i=1;i<=10;i++){
        const partial=observe(track.points,i);
        assert.deepEqual(partial,observe(track.points.filter(([s,x])=>s<=i*2),i));
        assert.deepEqual(partial.event,i>=t?expected:null);
      }
    }
    assert.equal(index,cycle.traces.length);
  }
  assert.equal(events,134);
  assert.deepEqual(cycles[21].arrivals,cycles[48].arrivals);
  const p=cycles[21].traces.find(r=>r.seen).points;
  assert.deepEqual(observe(p,4).fixes.at(-1),[8,30]);
  assert.deepEqual(observe(p,5).event,[5,3]);
  assert.deepEqual(observe(p,5).fixes.at(-1),[10,22.5]);
  assert.deepEqual(observe(p.slice(0,10),5).event,null);
  assert.deepEqual(observe(p.slice(0,11),5).event,[5,3]);
});
test('Calibrated 80-cycle likelihood by enumeration, including every prefix and missing report',()=>{
  const a=.424,phi=.1/a,cases=new Map();
  for(let code=0;code<81;code++){
    let prob=1,prev=0;
    const obs=[],times=[];
    for(const [j,t] of [1,3,5,10].entries()){
      const type=Math.floor(code/3**j)%3;
      prob*=[1-a,a*(1-phi),a*phi][type];
      if(type){
        const cross=Math.max(5,t,prev+1);
        prev=cross;times.push([t,cross]);
        if(type===2)obs.push([t,cross===t?0:times.length]);
      }
    }
    for(let t=1;t<=10;t++){
      const key=JSON.stringify([t,obs.filter(([s])=>s<=t)]);
      if(!cases.has(key))cases.set(key,[0,0,0]);
      cases.get(key)[times.filter(([s,u])=>s<=t&&u>t).length]+=prob;
    }
  }
  for(const [key,w] of cases){
    const [t,reports]=JSON.parse(key);
    const rows=replayReports(reports,t,a,phi);
    close(rows.reduce((z,r)=>z*r.likelihood,1),total(w));
    w.forEach((value,k)=>close(rows.at(-1).p[k]||0,value/total(w)));
  }
  const {prior,events}=opening(a,phi);
  [.4096,.4608,.1296].forEach((v,k)=>close(v,prior[k]));
  [.9,.04096,.04608,.01296].forEach((v,k)=>close(v,events[k].likelihood));
  close(replayReports([],5,a,phi).at(-1).y,.342144);
});
test('Local PTS and corridor edges share a clock at all 12 approaches',()=>{
  const m=network();
  for(const plan of [m.base,m.base.map((v,i)=>v+(i===2?4:0)),m.maxBand()]){
    for(const dir of m.forecast(plan).paths)for(const r of dir.rows){
      const local=j=>m.mod(r.b-m.red+j);
      const a=Array.from(r.a,(_,j)=>r.a[local(j)]);
      const rows=queueDiagram(m.red,m.green,a,r.cells);
      close(rows.at(-1).total[0],1);
      close(2*total(rows.map(row=>row.q)),r.delay);
      for(const [j,row] of rows.entries()){
        const t=local(j);
        assert.equal(row.g>0,m.mod(t-r.b)<m.green);
        close(row.b,r.out[t]);
        for(let k=1;k<=r.cells;k++){
          close(row.enter[k]+row.exit[k],r.moves[t][k]);
          close(row.wait[k],r.holds[t][k]);
        }
      }
    }
  }
});
test('Conditional early return at C holds end of green fixed',()=>{
  const m=network(),p=opening(.424,.1/.424).prior.slice(0,3);
  const rows=returnOptions(m,queueDiagram,p);
  [46,48,50].forEach((s,i)=>assert.equal(2*rows[i].start,s));
  close(rows[1].clear,.8704);
  close(rows.at(-1).delay,total(m.forecast(m.base).paths.map(p=>p.rows.find(r=>r.id===2).delay))/21);
  const reported=returnOptions(m,queueDiagram,[0,0,1]);
  assert.deepEqual(reported.map(o=>o.clear),[0,0,1]);
});

test('Two cycles in Appendix B preserve both transfers and all departures',()=>{
  const rows=queueDiagram(4,4,carryLesson(),16);
  checkConservation(rows);
  assert.deepEqual(rows.filter(r=>r.a).map(r=>r.t),[1,3,4,5,6,7,14,16]);
  assert.deepEqual(rows.slice(7,10).map(r=>r.cycle?[r.r,r.q]:[r.q,0]),[[2,0],[1,1],[0,2]]);
  assert.equal(rows[7].wait[5]+rows[7].wait[6],2);
  assert.equal(rows[8].again[1]+rows[9].again[2],2);
  assert.equal(total(rows.map(r=>r.b)),8);
  assert.equal(rows.at(-1).total[0],1);
});
test('Two consecutive discharges at A keep their marginal counts and lose dependence if resampled',()=>{
  const m=network(), entries=m.replay(m.base).paths[1].entry;
  assert.equal(m.input[1][15],0);
  const result=m.pairAtEntry(entries);
  assert.deepEqual(result,{counts:[256,0,440,328],independent:[174,82,522,246]});
  for(const c of [result.counts,result.independent]){
    assert.equal(total(c),1024);
    assert.equal(c[2]+c[3],768);
    assert.equal(c[1]+c[3],328);
  }
});
