const test=require('node:test');
const assert=require('node:assert/strict');
const {queueDiagram}=require('../interactive/residual');
const factors=require('../interactive/pts-view');
const counter=require('../interactive/pts-sample')();
function close(x,y){assert.ok(Math.abs(x-y)<1e-11,x+' != '+y)}
test('At red, a car that stops at n has crossed n+1 -> n but not n -> n-1',()=>{
 const rows=queueDiagram(3,3,[.65,.65,.65,0,0,0],6);
 const move=(t,n)=>factors(rows,t,n,'move').p;
 close(move(2,2),.65*.35);
 close(move(3,4),.65);
 close(move(3,3),.65*(.35**2+2*.35*.65));
 close(move(3,2),.65*.35**2);
 close(move(3,4),move(3,3)+factors(rows,3,3,'wait').p);
 close(move(4,1),1-.35**3);
 close(move(5,2),move(5,1));
 close(move(5,2),.71825);
 close(move(6,3),.65**3);
});
test('On green the prior queue and a direct crossing are disjoint cases',()=>{
 const rows=queueDiagram(2,3,[.65,.4,.55,.9,1],5);
 const f=factors(rows,3,1,'move');
 assert.equal(f.type,'out');
 close(f.direct,.35*.6*.55);
 close(f.queued,1-.35*.6);
 close(f.p,rows[2].b);
 close(factors(rows,3,2,'move').p,f.direct);
 close(factors(rows,4,3,'move').p,.9*rows[2].total[0]);
});
test('Displayed single-cycle formulas match every FIFO edge, including empty and full arrival profiles',()=>{
 const cases=[counter.base(10),[0,.05,1,.55,.2,0,1,.9,.75,.65],Array(10).fill(.5),Array(10).fill(1),Array(10).fill(0)];
 for(let j=0;j<=20;j++)cases.push([j/20,j/20,j/20,0,0,0]);
 for(const a of cases)for(let red=1;red<a.length;red++){
  const n=a.length,rows=queueDiagram(red,n-red,a,n),h=counter.histories(a,red);
  for(const row of rows)for(let k=1;k<=n;k++)for(const kind of ['move','wait']){
   const p=factors(rows,row.t,k,kind).p;
   const q=kind==='move'?row.enter[k]+row.exit[k]:row.wait[k];
   close(p,q);
   close(p,h.reduce((s,u)=>s+(counter.hits(u,row.t,k,kind)?u.p:0),0));
   if(kind==='move'&&k<n){
    // Conservation at the single space-time vertex, independent of FIFO enumeration.
    const upstream=row.enter[k+1]+row.exit[k+1],last=rows[row.t-2];
    close(upstream+(last?last.wait[k]:0),p+row.wait[k]);
   }
  }
 }
});
test('Highlighted operands reproduce every wait, approach and discharge, in table order',()=>{
 const profiles=[[.5,.5,.5,0,0,0],counter.base(10),[1,0,1,0,0,1],Array(10).fill(0),Array(10).fill(1),[.05,0,.8,.15,.65,1,.75,.5,.9,.55]];
 for(const a of profiles)for(let red=1;red<a.length;red++){
  const rows=queueDiagram(red,a.length-red,a,a.length);
  for(const r of rows)for(let k=1;k<=a.length;k++)for(const kind of ['move','wait']){
   const {type,terms,directTerm,arrive}=factors.edgeSum(rows,r.t,k,kind);
   for(const [i,u] of terms.entries()){
     assert.ok(i===0||terms[i-1].q>u.q);
     assert.equal(u.step,kind==='wait'?r.t:r.t-1);
     assert.equal(u.step?rows[u.step-1].total[u.q]:1,u.p);
   }
   const sum=terms.reduce((s,u)=>s+u.p,0);
   if(directTerm)assert.equal(directTerm.p,rows[r.t-2].total[0]);
   const calc=type==='in'?arrive.p*sum:sum+arrive.p*(directTerm?.p||0);
   close(calc,kind==='wait'?r.wait[k]:r.enter[k]+r.exit[k]);
  }
 }
});
