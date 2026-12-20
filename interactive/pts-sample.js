// An independent path counter. The timing convention is the end of a slot.
// Construct each vehicle's first stop and crossing from its FIFO predecessor.
// No calls to the distribution recursion or access to the hidden probe labels.
function ptsCounter(){
 const zeros=k=>Array(k+1).fill(0);
 const base=n=>Array.from({length:n},(_,i)=>n===6?Number(i<3)/2:[0,2,4,9].includes(i)?.5:0);
 function pathOf(arr,red){
   let previous=red;
   const cars=[];
   arr.forEach((yes,index)=>{
     if(!yes)return;
     const arrive=index+1,pass=Math.max(arrive,previous+1);
     cars.push({arrive,pass,cell:pass===arrive?0:pass-red});
     previous=pass;
   });
   return cars;
 }
 function counts(arrivals,red,n){
   const rows=Array.from({length:n},()=>({move:zeros(n),wait:zeros(n),queue:zeros(n)}));
   for(const a of arrivals){
     const q=zeros(n);
     for(const {arrive,pass,cell} of pathOf(a,red)){
       for(let k=cell+1;k<=n;k++)rows[arrive-1].move[k]++;
       for(let t=arrive;t<pass&&t<=n;t++){rows[t-1].wait[cell]++;q[t]++}
       if(pass<=n)for(let k=1;k<=cell;k++)rows[pass-1].move[k]++;
     }
     rows.forEach((r,i)=>r.queue[q[i+1]]++);
   }
   return rows;
 }
 function bank(draws,n,N=4096){
   // The PTS and inverse problems share actual arrival draws, including
   // under changes to the common arrival rate. Populate other slots separately.
   let seed=3635+n;
   const u=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed+.5)/4294967296};
   const template=base(n);
   return Array.from({length:N},(_,c)=>{
     let j=0;
     return template.map(p=>n===10&&draws[c]&&p ? draws[c][j++][0] : u());
   });
 }
 function simulate(a,red,draws,N){
   return counts(draws.slice(0,N).map(sample=>sample.map((u,i)=>+(u<a[i]))),red,a.length);
 }
 function histories(a,red){
   let list=[{p:1,arr:[]}];
   for(const p of a){
     const next=[];
     for(const u of list)for(const bit of [0,1]){
       const w=u.p*(bit?p:1-p);
       if(w)next.push({p:w,arr:[...u.arr,bit]});
     }
     list=next;
   }
   for(const item of list)item.cars=pathOf(item.arr,red);
   return list;
 }
 function hits(h,t,k,kind){
   return h.cars.some(c=>kind==='wait'?c.arrive<=t&&c.pass>t&&c.cell===k:
      (c.arrive===t&&c.cell<k)||(c.pass===t&&c.cell>=k));
 }
 return {base,counts,bank,simulate,histories,hits,pathOf};
}
if(typeof module!=='undefined'&&module.exports)module.exports=ptsCounter;
