// Gaussian model for the merged green-start records (paper, Eqs. 11–15).
// Draw the same underlying population on every slider change.
function clockSample(coverage=.5,period=90,cycles=4000,sd=0,sigmaG=1.5){
 let seed=381;
 const uniform=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)+.5)/4294967296;
 const normal=()=>Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform());
 const records=[];
 let green=8;
 for(let i=0;i<cycles;i++){
   const seen=uniform(),distance=7.5*(1+Math.floor(uniform()*4));
   const start=green+distance/5+sigmaG*normal();
   if(seen<coverage)records.push([start,distance]);
   green+=period+sd*normal();
 }
 return {records,duration:green-8};
}
function startRecords(coverage=.5,period=90,cycles=180){
 return clockSample(coverage,period,cycles).records;
}
function varianceByLag({C,gaps}){
 const groups=Array.from({length:5},(_,i)=>({k:i+1,values:[]}));
 for(const gap of gaps){
   const k=Math.max(1,Math.round(gap/C));
   if(k<=groups.length)groups[k-1].values.push(gap);
 }
 for(const g of groups){
   g.n=g.values.length;
   if(g.n<2)continue;
   const avg=g.values.reduce((s,v)=>s+v,0)/g.n;
   g.v=g.values.reduce((s,v)=>s+(v-avg)**2,0)/(g.n-1);
 }
 // Exclude very sparse groups. This display uses equal weights across retained lags.
 const valid=groups.filter(g=>g.n>=10);
 if(valid.length<2)return {groups};
 const mean=key=>valid.reduce((s,g)=>s+g[key],0)/valid.length;
 const x=mean('k'),y=mean('v');
 const slope=valid.reduce((s,g)=>s+(g.k-x)*(g.v-y),0)/valid.reduce((s,g)=>s+(g.k-x)**2,0);
 return {groups,slope,intercept:y-slope*x};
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
   // Normalize the residual sum so KL regularization survives larger samples.
   candidates.push({C,J,G,score:J/gaps.length+120*G});
 }
 const best=candidates.sort((a,b)=>a.score-b.score)[0];
 return best?{...best,gaps,times}:null;
}
if(typeof module!=='undefined'&&module.exports)module.exports={greenTimes,startRecords,fitCycle,clockSample,varianceByLag};
function clockView(root,en=false){
 const L=(zh,eng)=>en?eng:zh;
 const narrow=window.matchMedia('screen and (max-width:650px)');
 const draw=()=>{
   const coverage=+root.querySelector('.coverage').value/100,sd=+root.querySelector('.variation').value;
   const sigmaG=+root.querySelector('.errorSD').value,base=2*sigmaG**2;
   const sample=clockSample(coverage,90,4000,sd,sigmaG);
   root.querySelector('.errorSDNow').textContent=sigmaG+' s';
   const fit=fitCycle(sample.records,sample.duration),{C,gaps}=fit;
   const {groups,slope}=varianceByLag(fit);
   const W=narrow.matches?470:840,left=49,right=W-25,f=narrow.matches?15:17;
   const X=v=>left+v*(right-left)/500;
   const bins=Array(250).fill(0);
   for(const d of gaps)if(d>=0 && d<500)bins[Math.floor(d/2)]++;
   const top=Math.max(...bins,1),Y=v=>145-85*v/top;
   let z=text(8,19,L('相邻开绿记录的间隔（秒）','Gaps between successive records (s)'),D,f,'start',600);
   for(const n of [0,Math.round(top/2),top])z+=line(left,Y(n),right,Y(n))+text(left-7,Y(n)+5,n,F,14,'end');
   z+=text(left-7,44,L('频数','Count'),F,13,'end');
   for(let i=0;i<bins.length;i++)if(bins[i])z+=box(X(i*2),Y(bins[i]),X(2)-X(0)+.15,145-Y(bins[i]),B,0,.87);
   for(let k=1;k<=5;k++){
     const x=X(C*k);
     z+=line(x,50,x,145,O,1.4,'stroke-dasharray="4 4"')+text(x,44,(k>1?k:'')+'C',O,f);
   }
   for(let d=0;d<=450;d+=90)z+=text(X(d),165,d,F,14);
   z+=text(8,201,L('间隔方差（秒²）','Gap variance (s²)'),D,f,'start',600);
   const span=Math.max(10,5*sd*sd+base,...groups.map(g=>g.n>=10?g.v:0));
   const step=Math.ceil(span/3),V=v=>330-109*v/(3*step),K=k=>left+(right-left)*(k-.5)/5;
   for(let i=0;i<=3;i++)z+=line(left,V(step*i),right,V(step*i))+text(left-7,V(step*i)+4,step*i,F,14,'end');
   z+=line(left,V(base),right,V(base),F,1.6,'stroke-dasharray="5 5"');
   z+=line(K(1),V(base+sd*sd),K(5),V(base+5*sd*sd),T,2.7);
   for(const {k,n,v} of groups){
     if(n>=10)z+=dot(K(k),V(v),5.5,B);
     z+=text(K(k),350,k,D,16,'middle',600)+text(K(k),371,'n='+n,F,13);
   }
   z+=text(W/2,395,L('相隔周期数 k','Cycles between observations k'),D,f-1);
   root.querySelector('.plot').innerHTML=svg(W,405,z,L('记录间隔与跨周期间隔方差','Observed gaps and their variance by lag'));
   root.querySelector('.coverageNow').textContent=Math.round(coverage*100)+'%';
   root.querySelector('.variationNow').textContent=sd+' s';
   root.querySelector('.numbers').innerHTML=stats([L('开绿记录','Records'),sample.records.length],
    [L('估计平均周期','Estimated mean'),C.toFixed(3)+' s'],
    [L('方差斜率估计','Fitted slope'),slope==null?'—':slope.toFixed(2)+' s²']);
   root.querySelector('.note').textContent=L('蓝点为样本方差，绿线为模型理论值，虚线为固定周期基准。每组至少 10 个间隔才画点并参与拟合。','Blue points show sample variance for groups of at least 10 gaps. Green gives the theoretical value. The dashed line is the fixed-cycle baseline. ')+
    L('两端误差贡献 ','The two endpoints contribute ')+fx(base)+' s²'+L('，每多跨一轮增加 ',' plus ')+fx(sd*sd)+L(' s²。',' s² per additional cycle.');
 };
 root.innerHTML='<div class="fine">'+L('合成 4,000 个周期，平均周期 90 秒。每个有可用轨迹的周期取一辆记录到排队起步的车。','4,000 synthetic cycles, mean 90 s. One vehicle per observed cycle.')+'</div>'+
 ctl(range('variation',L('周期标准差','Cycle SD'),0,5,.5)+range('errorSD',L('开绿时刻估计误差标准差','Green-start error SD'),0,4,.5)+range('coverage',L('每周期有可用轨迹的概率','Cycle coverage'),25,90,5))+chart()+end;
 root.querySelector('.errorSD').value=1.5;
 root.querySelector('.coverage').value=50;
 root.querySelector('.variation').value=0;
 root.oninput=draw;narrow.addEventListener('change',draw);draw();
}
