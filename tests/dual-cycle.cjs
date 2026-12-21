const test=require('node:test'), assert=require('node:assert/strict');
const {uniformCycles}=require('../interactive/residual');
function close(x,y){assert.ok(Math.abs(x-y)<1e-10,x+' vs '+y)}
test('Uniform arrivals: both cycles share the slider, including green and saturation',()=>{
 for(const a of [0,.2,.45,.5,.55,.65,.95,1]){
  const rows=uniformCycles(a);
  assert.equal(rows.length,16);
  rows.forEach((r,i)=>{
   assert.equal(r.a,a);close(r.enter[18],a);
   close(r.g>0?1:0,+(i%8>=4));
   close(r.total.reduce((x,y)=>x+y),1);
  });
 }
 const full=uniformCycles(1);
 close(full[7].r+full[7].q,4);close(full[15].r+full[15].q,8);
 close(full[15].old[16],1);close(full[15].enter[17],1);
 close(uniformCycles(.5)[7].total[0],163/256);
 assert.ok(uniformCycles(.4)[7].total[0]<1);
});
test('All 65,536 histories: FIFO vehicle paths, double stops and joint queue law by arrival count',()=>{
 // Schedule cars directly. Treat the first discharge stream after step 8
 // as a virtual approach to the second signal, whose green begins at 13.
 const kinds=['enter','old','transfer','wait','exit','again'];
 const stats=Array.from({length:17},()=>Array.from({length:16},()=>({
   ...Object.fromEntries(kinds.map(k=>[k,new Uint32Array(19)])),joint:new Uint32Array(25)
 })));
 const R=new Uint8Array(17),Q=new Uint8Array(17);
 for(let mask=0;mask<65536;mask++){
  const count=mask.toString(2).replaceAll('0','').length,rows=stats[count];
  R.fill(0);Q.fill(0);
  let first=4,second=12;
  for(let t=1;t<=16;t++)if(mask&(1<<(t-1))){
   first=Math.max(t,first+1);
   const n=first-4;
   for(let k=n+1;k<=18;k++)rows[t-1].enter[k]++;
   for(let j=t;j<first&&j<=16;j++){
    if(j<=8){Q[j]++; rows[j-1].wait[n]++}
    else {R[j]++; rows[j-1].old[n]++}
   }
   if(first<=8){
    for(let k=1;k<=n;k++)rows[first-1].exit[k]++;
   }else if(first<=16){
    second=Math.max(first,second+1);
    const m=second-12;
    for(let k=m+1;k<=n;k++)rows[first-1].transfer[k]++;
    if(first>t&&second>first)rows[first-1].again[m]++;
    for(let j=first;j<second&&j<=16;j++){Q[j]++;rows[j-1].wait[m]++}
    if(second<=16)for(let k=1;k<=m;k++)rows[second-1].exit[k]++;
   }
  }
  for(let t=1;t<=16;t++)rows[t-1].joint[5*R[t]+Q[t]]++;
 }
 for(let d=0;d<=20;d++){
  const a=d/20,weights=stats.map((_,c)=>a**c*(1-a)**(16-c));
  uniformCycles(a).forEach((r,i)=>{
   const expected=(kind,j)=>stats.reduce((s,rows,c)=>s+weights[c]*rows[i][kind][j],0);
   for(const kind of kinds)for(let k=1;k<=18;k++)close(r[kind][k],expected(kind,k));
   const joint=Array(25).fill(0);
   for(const {r:x,q:y,p} of r.states)joint[5*x+y]=p;
   joint.forEach((p,j)=>close(p,expected('joint',j)));
  });
 }
});

test('Annotated PTS reads the five terms of the two conservation equations from the edges',()=>{
 const {cycleSlice,queueDiagram,carryLesson}=require('../interactive/residual');
 const example=queueDiagram(4,4,carryLesson(),7);
 assert.deepEqual(example.slice(7,10).map(r=>r.meanX),[[2,0],[1,1],[0,2]]);
 for(let d=0;d<=20;d++){
   const rows=uniformCycles(d/20);
   for(let t=9;t<=16;t++){
     const row=rows[t-1],prev=rows[t-2].meanX;
     const parts=cycleSlice(row);
     assert.deepEqual(parts.map(p=>p.kind),['enter','old','transfer','wait','exit']);
     const [A,U,Y,D,B]=parts.map(p=>p.value);
     [A,U,Y,D,B].forEach((v,i)=>close(v,[row.a,row.r,row.y,row.q,row.b][i]));
     close(U,prev[0]+A-Y); close(D,prev[1]+Y-B);
     close(U+D,row.total.reduce((s,p,k)=>s+k*p,0));
     if(t<13)close(B,0);
     for(const {value,cell,kind} of parts)if(value>0)assert.ok(row[kind][cell]>0);
   }
 }
});
