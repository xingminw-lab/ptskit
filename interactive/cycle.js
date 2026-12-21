// Synthetic departure waves. The estimator never receives the generator's clock.
function startRecords(coverage=.5,period=90,cycles=180){
 let seed=381;
 const uniform=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const obs=[];
 for(let i=0;i<cycles;i++){
  const seen=uniform(),two=uniform()<.4,j=uniform(),bias=(uniform()-.5)*3;
  if(seen>=coverage)continue;
  const d=7.5*(1+Math.floor(j*3));
  obs.push([i*period+30+d/5+bias,d]);
  if(two)obs.push([i*period+30+(d+15)/5+.6*bias,d+15]);
 }
 return obs;
}
function greenTimes(records,w=5){
 const points=records.map(([s,d])=>[s-d/w,1/d]).sort((a,b)=>a[0]-b[0]);
 const groups=[];
 for(const [t,weight] of points){
  if(!groups.length||t-groups.at(-1).last>=10)groups.push({sum:0,mass:0});
  const g=groups.at(-1);g.last=t;g.sum+=t*weight;g.mass+=weight;
 }
 return groups.map(g=>g.sum/g.mass);
}
function fitCycle(records,duration){
 const times=greenTimes(records);
 const gaps=times.slice(1).map((s,i)=>s-times[i]);
 if(gaps.length<2)return null;
 const M=6,candidates=[];
 for(let start=40;start<=150;start+=2){
   let C=start;
   const assign=d=>Math.max(1,Math.round(d/C));
   for(let k=0;k<40;k++){
     let seconds=0,cycles=0;
     for(const d of gaps){const n=assign(d);if(n<M){seconds+=d;cycles+=n}}
     if(!cycles){C=NaN;break}
     const next=seconds/cycles,done=Math.abs(next-C)<1e-7;
     C=next;if(done)break;
   }
   if(!(C>=40&&C<=150))continue;
   const hist=Array(M).fill(0);
   let J=0;
   for(const d of gaps){
     const h=assign(d);if(h<=M)hist[h-1]++;
     if(h<M)J+=(d-C*h)**2;
   }
   const count=hist.reduce((s,n)=>s+n,0);
   const alpha=Math.min(.999,times.length*C/duration);
   const G=hist.reduce((s,n,i)=>{
     const q=alpha*(1-alpha)**i/(1-(1-alpha)**M);
     return n?s+n/count*Math.log(n/count/q):s;
   },0);
   candidates.push({C,J,G,score:J+1200*G});
 }
 const best=candidates.sort((a,b)=>a.score-b.score)[0];
 return best?{...best,gaps,times}:null;
}
if(typeof module!=='undefined'&&module.exports)module.exports={greenTimes,startRecords,fitCycle};

function clockView(root,en=false){
 const label=(a,b)=>en?b:a;
 const draw=()=>{
   const coverage=+root.querySelector('input').value/100;
   const records=startRecords(coverage),out=fitCycle(records,180*90);
   const {C,gaps,times}=out;
   const small=window.matchMedia('screen and (max-width:650px)').matches;
   const W=small?460:810,r=W-24,L=43,x=t=>L+(r-L)*t/480;
   const f=small?14:16;
   let z=text(16,24,label('同一流向的开绿时刻 · 前 480 秒','Inferred green starts · first 480 s'),D,f,'start',600);
   z+=line(L,84,r,84,F,1.2);
   for(let n=0;n<=480;n+=small?120:60)z+=text(x(n),107,n,F,f-1);
   times.forEach((v,i)=>{
    if(v>480)return;
    z+=line(x(v),64,x(v),85,B,2.5)+dot(x(v),65,5,B);
    if(i){const last=times[i-1];z+=line(x(last),65,x(v),65,B,1)+text(x((v+last)/2),55,Math.round(v-last)+' s',B,f)}
   });
   const bins=Array(48).fill(0);
   for(const d of gaps)if(d<480)bins[Math.floor((d+5)/10)]++;
   const top=Math.max(...bins,1),Y=c=>282-114*c/top;
   z+=text(16,142,label('相邻记录的时间差 · 频数','Gaps between records · count'),D,f,'start',600);
   for(const n of [0,Math.ceil(top/2),top])z+=line(L,Y(n),r,Y(n))+text(L-8,Y(n)+4,n,F,13,'end');
   for(let n=0;n<=480;n+=small?120:60)z+=text(x(n),303,n,F,f-1);
   bins.forEach((c,i)=>{if(c)z+=box(x(i*10-5),Y(c),x(10)-L,282-Y(c),B,2,.84)});
   for(let h=1;h*C<=474;h++){
     const v=x(C*h);
     z+=line(v,164,v,282,O,1.7,'stroke-dasharray="5 3"')+text(v,160,(h>1?h:'')+'C',O,f-1);
   }
   z+=text(W/2,330,label('时间差（秒）','Time gap (seconds)'),D,f);
   root.querySelector('.plot').innerHTML=svg(W,340,z,label('开绿记录和相邻记录的时间差','Green starts and histogram of time gaps'));
   root.querySelector('output').textContent=Math.round(coverage*100)+'%';
   root.querySelector('.numbers').innerHTML=stats([label('起步记录 → 合并后','Starts → merged'),records.length+' → '+times.length],[label('估计周期','Estimate'),C.toFixed(2)+' s'],[label('生成真值','Simulated truth'),'90 s']);
   root.querySelector('.note').textContent=label('虚线是估计周期的整数倍。','Dashed lines are multiples of the estimate. ')+
      label('共得到 ','Of ')+gaps.length+label(' 个间隔，其中 ',' gaps, ')+gaps.filter(v=>v>1.5*C).length+
      label(' 个跨越至少两个周期。超过 480 秒的间隔未画出。',' span two or more cycles. Gaps above 480 s are off the chart.');
 };
 root.innerHTML='<div class="fine">'+label('固定周期，180 轮。每轮独立抽样，若观测到起步，记录一辆或两辆车。','180 fixed cycles. An observed cycle yields one or two start records.')+'</div>'+
 ctl(range('coverage',label('每周期有起步记录的概率','Cycle coverage'),25,90,5))+chart()+end;
 const input=root.querySelector('input');input.value=50;input.oninput=draw;
 window.matchMedia('screen and (max-width:650px)').addEventListener('change',draw);draw();
}
