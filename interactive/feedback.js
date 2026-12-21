// A probe reports its whole trip. Sampling is attached to the entry slot,
// so changes in demand or penetration keep the other random draws fixed.
function feedbackCase(m,cycles,phi,rate){
 const {period,green,links,order,base,mod}=m;
 const demand=m.input[1].map(p=>p?rate:0);
 const simulate=typeof pointQueue==='function'?pointQueue:require('./point-queue');
 const sim=simulate({input:[demand],seed:2027,cycles:m.cycles,period,green,links,order:[order[1]],aggregate:v=>v[0]});
 let seed=4139;
 const probes=Array.from({length:cycles*period},()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)<phi);
 const {traces}=sim.replay(base,t=>probes[t]);
 const start=4*period;
 const raw=traces.filter(({legs})=>legs[0].at-8<start+3*period && legs.at(-1).leave+8>start)
   .map(({legs})=>({legs:legs.map(l=>({...l,at:l.at-start,leave:l.leave-start}))}));
 // Fold the actual measured edges, including trajectories crossing the seam.
 const rows=order[1].map(id=>{
   const cells=id?links[id-1]*4:32;
   const mat=()=>Array.from({length:period},()=>new Float64Array(cells+1));
   return {id,out:new Float64Array(period),moves:mat(),holds:mat()};
 });
 const w=1/(cycles*phi);
 for(const {legs} of traces)for(const {id,at,leave,cells,rank} of legs){
   const {moves,holds,out}=rows[id];
   out[mod(leave)]+=w;
   for(let n=cells;n>0;n--)moves[mod(n>rank?at:leave)][n]+=w;
   for(let h=at;h<leave;h++)holds[mod(h)][rank]+=w;
 }
 // Only known entry opportunities, probe share and total reports enter the fit.
 const fit=Math.min(1,traces.length*w/green);
 const model=typeof arterialModel==='function'?arterialModel():require('./arterial')();
 model.input[1].set(demand.map(p=>p?fit:0));
 const predict=plan=>fit?model.forecast(plan).paths[1]:null;
 return {raw,rows,fit,predict,count:traces.length};
}
if(typeof module!=='undefined'&&module.exports)module.exports=feedbackCase;

function overview(root){
 const m=arterialModel(),wave=m.wave(1),paint=routePainter(m,()=>true);
 const names=['稀疏观测轨迹','周期聚合轨迹','标定后的概率时空图'];
 const tools=[
   range('share','渗透率',5,100,5)+range('demand','到达概率',10,100,5),
   range('periods','观测周期数',10,240,10),
   '<button class="apply-wave" type="button">单向绿波</button><button class="restore-plan" type="button">重置配时</button><span class="timing-status"></span>'
 ];
 const plot=k=>'<div class="corridor-step"><div class="route-key"><strong>0'+(k+1)+'　'+names[k]+'</strong><span></span></div>'+
   '<div class="probe-tools'+(k===2?' timing-tools':'')+'">'+tools[k]+'</div>'+
   '<div class="route-frame"><div class="strip"><canvas class="route" role="img" aria-label="北向 A 至 F，'+names[k]+'"></canvas>'+
   m.sites.map((pos,i)=>'<b class="cross" style="top:'+100*(1-pos/m.length)+'%">'+'ABCDEF'[i]+'</b>').join('')+
   '<div class="ticks"><span>0</span><span>90</span><span>180</span><span>270 秒</span></div></div>'+(k===2?offsetRail(m,2):'')+'</div></div>';
 root.innerHTML=hd('北向干线　A → F')+
   plot(0)+plot(1)+'<div class="estimate"></div>'+plot(2)+
   '<div class="numbers"></div><div class="note"></div>';
 const el=k=>root.querySelector('.'+k);
 el('reset').textContent='全部重置';
 const labels=root.querySelectorAll('.route-key span');
 const panels=[...root.querySelectorAll('.route')].map(c=>({plan:m.base,plain:true,source:{value:0},canvases:[null,c]}));
 let sample,base,plan,showWave=false;
 function render(k,path){
   const panel=panels[k];
   panel.prediction={paths:[null,path]};
   paint(1,panel);
 }
 function scenario(){
   const original=plan.every((v,i)=>v===m.base[i]);
   panels[2].plan=plan;
   panels[2].plain=!showWave;
   el('apply-wave').setAttribute('aria-pressed',String(showWave));
   el('timing-status').textContent=showWave?'浅绿带内可按自由流速度连续通过六个路口。':original?'原方案 · 拖动右侧滑块调整配时。':'手动调整 · 观测和标定结果保持不变。';
   const now=sample.predict(plan);
   render(2,now||{rows:[]});
   syncRail(root,plan);
   labels[2].textContent='各路口开绿时刻（秒）';
   el('numbers').innerHTML=now?stats(['原方案延误',base.delay.toFixed(1)+' 秒/辆'],['当前延误',now.delay.toFixed(1)+' 秒/辆'],['车均停车',base.stops.toFixed(2)+' → '+now.stops.toFixed(2)+' 次']):'';
   const diff=now?now.delay-base.delay:0;
   el('note').textContent=!now?'本次未采到车辆，请增加观测周期数或渗透率。':Math.abs(diff)<.05?'与原方案相比，预测车均延误基本不变。':'与原方案相比，预测车均延误'+(diff>0?'增加':'减少')+Math.abs(diff).toFixed(1)+' 秒。';
 }
 function draw(){
   panels[0].traces=sample.raw;
   render(0);render(1,{rows:sample.rows});scenario();
 }
 function collect(e){
   const n=+el('periods').value,share=+el('share').value,p=+el('demand').value;
   el('periodsNow').textContent=n;el('shareNow').textContent=share+'%';el('demandNow').textContent=p+'%';
   sample=feedbackCase(m,n,share/100,p/100);
   base=sample.predict(m.base);
   labels[0].textContent='固定 270 秒 · '+sample.raw.length+' 条上报轨迹';
   labels[1].textContent=sample.count+' 辆上报 · 聚合周期重复显示三次';
   el('estimate').textContent='每周期有 20 次来车机会。按渗透率折算，估计每周期到达 '+(20*sample.fit).toFixed(1)+' 辆，标定到达概率为 '+(100*sample.fit).toFixed(1)+'%。';
   if(e?.target===el('periods')){
     render(1,{rows:sample.rows});scenario();
   }else draw();
 }
 bindRail(root,(i,t)=>{if(plan[i]!==t){plan[i]=t;showWave=false;scenario()}});
 el('apply-wave').onclick=()=>{plan=wave.slice();showWave=true;scenario()};
 el('restore-plan').onclick=()=>{plan=m.base.slice();showWave=false;scenario()};
 const reset=()=>{showWave=false;plan=m.base.slice();el('periods').value=80;el('share').value=15;el('demand').value=60;collect()};
 root.querySelectorAll('.probe-tools input').forEach(x=>x.oninput=collect);
 el('reset').onclick=reset;hooks.push(reset);reset();
 new ResizeObserver(draw).observe(el('strip'));
}
