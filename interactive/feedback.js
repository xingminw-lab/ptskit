// Single lane. Slots end at 2t seconds. The three queues clear before the
// end of their greens, including at the extreme settings of the slider.
function feedbackCase(propagate){
 const T=36,L=6,base=18,phi=.2,lengths=[12,12,15];
 const sum=v=>v.reduce((a,b)=>a+b,0);
 function arrivals(N,seed){
   const next=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)+.5)/4294967296;
   return Array.from({length:N},()=>[.18,.4,.62,.78,.72,.6,.39,.16].flatMap((p,t)=>
     next()<p?[{t:t+1,seen:next()<phi}]:[]));
 }
 const signals=g=>[4,g,19];
 function trace(cohort,g){
   const last=signals(g);
   return cohort.map(({t,seen})=>{
     const points=[];
     for(let i=0;i<3;i++){
       const b=Math.max(t,last[i]+1);
       if(b>signals(g)[i]+lengths[i])throw Error('Signal end');
       points.push([t,b]);last[i]=b;t=b+L;
     }
     return {seen,points,delay:2*sum(points.map(([u,v])=>v-u))};
   });
 }
 function fit(observed){
   const hits=Array(8).fill(0);
   for(const cycle of observed)for(const c of cycle)hits[c.points[0][0]-1]++;
   return hits.map(n=>Math.min(1,n/(observed.length*phi)));
 }
 function predict(demand,g){
   const flow=sum(demand);
   let input=Array.from({length:T},(_,i)=>demand[i]||0);
   const rows=signals(g).map((red,i)=>{
     const row=propagate(red,T-red,input,8);
     if(row[red+lengths[i]-1].q>1e-9||Math.abs(sum(row.map(x=>x.b))-flow)>1e-8)throw Error('Unserved demand');
     input=row.map((_,k)=>k<L?0:Math.min(1,row[k-L].b));
     return row;
   });
   return {rows,flow,delay:2*sum(rows.map(r=>sum(r.map(x=>x.q))))/flow};
 }
 const obs=arrivals(80,722).map(c=>trace(c,base).filter(v=>v.seen)),demand=fit(obs);
 const fresh=arrivals(1024,1988);
 const verify=g=>sum(fresh.map(c=>sum(trace(c,g).map(v=>v.delay))))/sum(fresh.map(c=>c.length));
 return {T,L,base,phi,lengths,signals,obs,demand,fit,predict,verify,trace};
}
if(typeof module!=='undefined'&&module.exports)module.exports=feedbackCase;
function overview(root){
 const f=feedbackCase(queueDiagram),cars=f.obs.flat(),before=f.predict(f.demand,f.base);
 const observed=meanDelay(cars),initial=f.verify(f.base);
 function meanDelay(list){return sum(list.map(c=>c.delay))/list.length}
 const options=seq(11,i=>({g:i+9,...f.predict(f.demand,i+9)}));
 const best=options.reduce((a,b)=>b.delay<a.delay?b:a);
 const small=window.matchMedia('screen and (max-width:650px)');
 function panel(x0,y,w,h,cycles,title,g,groups,rows){
   const X=t=>x0+28+(w-48)*t/(36*cycles),Y=i=>y+h-38-i*(h-96)/2;
   let z=text(x0+6,y+20,title,D,17,'start',650);
   for(let c=0;c<cycles;c++){
     const pos=t=>X(t+36*c);
     if(c)z+=line(pos(0),Y(2)-18,pos(0),Y(0)+11,F,1,'stroke-dasharray="4 4"');
     f.signals(g).forEach((start,i)=>{
       z+=line(pos(0),Y(i)+8,pos(36),Y(i)+8,'#ebbcbb',5)+line(pos(start),Y(i)+8,pos(start+f.lengths[i]),Y(i)+8,T,5);
       if(!c)z+=text(x0+7,Y(i)+6,'ABC'[i],D,16,'start',600);
     });
     if(groups)for(const car of groups[c]){
       const pts=car.points.flatMap(([u,v],i)=>[[pos(u),Y(i)],[pos(v),Y(i)]]);
       z+=path(pts,B,cycles>1?2.4:2,'opacity="'+(cycles>1?1:.14)+'"');
       car.points.forEach(([u,v],i)=>{if(v>u)z+=path([[pos(u),Y(i)],[pos(v),Y(i)]],O,3,'opacity="'+(cycles>1?1:.18)+'"')});
       z+=dot(pos(car.points[0][0]),Y(0),2.6,B);
     }
   }
   if(rows)rows.forEach((row,i)=>row.forEach(({b,t,q})=>{
      if(i<2&&b>0)z+=path([[X(t),Y(i)],[X(t+6),Y(i+1)]],B,3,'opacity="'+b+'"');
      if(q>1e-7)z+=line(X(t),Y(i),X(t+1),Y(i),O,.35+q*1.7);
   }));
   for(let i=0;i<=3;i++)z+=text(X(i*12*cycles),Y(0)+31,i*24*cycles+(i===3?' 秒':''),F,14);
   return z;
 }
 const first=f.obs.findIndex((c,i)=>c.length&&f.obs[i+1]?.length&&f.obs[i+2]?.length);
 root.innerHTML=hd('单向干线 A → B → C')+
   '<div class="fine">周期 72 秒，路口间行驶 12 秒。蓝线为行驶，橙线为等待，红绿灯带标出各路口的信号。</div>'+
   chart('raw')+'<div class="fit"></div>'+ctl(range('offset','B 路口开绿时刻（秒）',18,38,2))+
   chart()+ '<div class="numbers"></div><div class="note" aria-live="polite"></div>';
 const el=n=>root.querySelector('.'+n);
 function draw(){
   const g=+el('offset').value/2,now=options[g-9],check=f.verify(g);
   el('offsetNow').textContent=2*g+' 秒';
   let s=panel(0,0,438,227,3,'① 连续三个周期的上报轨迹',f.base,f.obs.slice(first,first+3));
   s+=panel(small.matches?0:450,small.matches?235:0,438,227,1,'② 全部 80 个周期按红灯起点对齐',f.base,[cars]);
   el('raw').innerHTML=svg(small.matches?438:888,small.matches?469:233,s,'稀疏观测和周期聚合');
   el('fit').innerHTML='<b>③ 用聚合轨迹标定原方案</b>　已知每辆车有 20% 的概率上报。按 A 口的投影到达时刻将 '+cars.length+' 条轨迹分组。每组车数除以（80 × 20%），得到对应时刻的到达概率，上限为 1。平均每轮 '+fx(before.flow)+' 辆。上报车平均延误 '+fx(observed,1)+' 秒，模型估计 '+fx(before.delay,2)+' 秒。';
   el('fit').innerHTML+='<div class="arrivals">'+f.demand.map((a,j)=>'<span>'+(2*j+2)+' 秒 · '+Math.round(a*16)+' 辆<b style="box-shadow:inset 0 -'+Math.round(26*a)+'px #ccebe6">'+fx(100*a,1)+'%</b></span>').join('')+'</div>';
   const w=small.matches?438:885;
   el('plot').innerHTML=svg(w,217,panel(0,0,w,213,1,'④ B 口 '+2*g+' 秒开绿 · 橙线越粗，平均排队越长',g,null,now.rows),'调整后的行驶概率与等待');
   const delta=(v,r)=>Math.abs(v-r)<.05?'基本不变':(v<r?'减少 ':'增加 ')+fx(Math.abs(v-r),2)+' 秒';
   el('numbers').innerHTML=stats(['原方案 · B 在 36 秒开绿',fx(before.delay,2)+' 秒/辆'],['调整后 · 模型估计',fx(now.delay,2)+' 秒/辆'],['车均延误变化',delta(now.delay,before.delay)]);
   el('note').textContent='在 11 个候选时刻中，模型估计 '+2*best.g+' 秒开绿时车均延误最低。用另一批 1,024 轮合成车队逐车复核，原方案 '+fx(initial,2)+' 秒/辆，当前方案 '+fx(check,2)+' 秒/辆，'+delta(check,initial)+'。';
 }
 const reset=()=>{el('offset').value=2*best.g;draw()};
 hooks.push(reset);el('reset').onclick=reset;el('offset').oninput=draw;
 small.addEventListener('change',draw);reset();
}
