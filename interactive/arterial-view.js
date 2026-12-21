// Each row owns its signal plan. Both directions and both rows use the same axes.
function arterial(root){
 const m=arterialModel(),letters='ABCDEF',T=m.period;
 const presets=[m.base,m.maxBand(),m.maxBand(0),m.wave(0),m.wave(1),m.improve(m.base)];
 const options=[[0,'原方案'],[1,'最大绿波带 Ⅰ'],[2,'最大绿波带 Ⅱ'],[5,'PTS 配时'],[3,'南向绿波'],[4,'北向绿波'],[6,'手动调整']];
 const sites=Array.from(letters,(name,i)=>[i,name+' 路口']);
 const keys=sites.map(([i])=>'<span class="cross" style="top:'+100*(1-m.sites[i]/m.length)+'%">'+letters[i]+'</span>').join('');
 const dirs=['南向 F → A','北向 A → F'];
 const strip=(d,i)=>'<div class="direction-panel"><div class="route-caption"><b>'+dirs[d]+'</b><span></span></div>'+
   '<div class="strip">'+keys+'<canvas class="route" role="img" aria-label="'+(i?'下排':'上排')+'，'+dirs[d]+'，干线时钟 0 至 270 秒"></canvas>'+
   '<div class="ticks"><span>0</span><span>90</span><span>180</span><span>270 秒</span></div></div></div>';
 const row=i=>'<div class="plan-row '+(i?'bottom-plan':'top-plan')+'">'+
  '<div class="plan-title"><b class="paper-name"></b>'+
  menu(i?'preset':'reference',options,(i?'下排':'上排')+'信号方案')+
  menu('source',[[0,'概率时空图'],[1,'逐车聚合图']],(i?'下排':'上排')+'计算方式')+
  '<span class="plan-avg"></span></div>'+
  '<div class="route-grid">'+strip(0,i)+strip(1,i)+'</div></div>';
 root.innerHTML=hd('双向干线配时方案对比')+
  '<div class="fine">两排共用入口需求和行程时间。浅绿带表示连续绿波。每个路口连续等待计一次停车，双向均值按车数加权。滑块显示相对原方案的调整量。</div>'+
  row(0)+row(1)+
  ctl(menu('site',sites,'调整下排方案的路口')+range('adjust','下排相位差调整',-44,44,2)+
   '<label class="wavecheck"><input type="checkbox" class="bands" checked>绿波带</label>')+
  '<div class="observation" aria-live="polite"></div>'+
  '<details class="compare"><summary>下排方案的逐车核对</summary><p class="direct-result"></p></details>';
 const get=key=>root.querySelector('.'+key);
 const fmt=x=>x.toFixed(1);
 const width=795,height=510,x=t=>width*t/(3*T),y=position=>height*(1-position/m.length);
 const panels=[...root.querySelectorAll('.plan-row')].map(el=>({
   el,selector:el.querySelector('select'),source:el.querySelector('.source'),
   canvases:[...el.querySelectorAll('.route')]
 }));
 let showBand=true;
 function draw(d,panel){
    const {plan,prediction,observed}=panel;
    const layer=+panel.source.value;
    const canvas=panel.canvases[d];
    const viewport=window.matchMedia('print').matches?{width,height}:canvas.getBoundingClientRect();
    canvas.width=Math.max(1,Math.round(viewport.width*2));
    canvas.height=Math.max(1,Math.round(viewport.height*2));
    const ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/width,canvas.height/height);
    ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
    const up=d?1:-1, rows=(layer?observed:prediction).paths[d].rows;
    function stroke(x1,y1,x2,y2,color,size,weight=1) {
      if(weight<.001 || x2<0 || x1>width)return;
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=size;
      ctx.globalAlpha=Math.min(1,weight);
      ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    }
    for(let i=1;i<3;i++)stroke(x(i*T),0,x(i*T),height,'#acc0c9',1.3);
    const ink='#12334b';
    const band=m.band(plan,d);
    if(band.width && showBand && !panel.plain) {
      const a=m.order[d][0], b=m.order[d].at(-1);
      const run=m.travel(d,b), y1=y(m.sites[a]), y2=y(m.sites[b]);
      for(let j=-2;j<3;j++) {
        const start=band.start+j*T, end=start+band.width;
        ctx.beginPath();
        ctx.moveTo(x(start),y1);ctx.lineTo(x(end),y1);
        ctx.lineTo(x(end+run),y2);ctx.lineTo(x(start+run),y2);ctx.closePath();
        ctx.globalAlpha=1;ctx.fillStyle='#96e6b7';ctx.fill();
        for(const t of [start,end])stroke(x(t),y1,x(t+run),y2,'#48ae71',1.55);
      }
    }
    // Consecutive edges of identical mass are one physical line segment.
    function bundle(t,series,site) {
      let n=1;
      while(n<series.length) {
        const p=series[n];
        let end=n;
        while(end+1<series.length && Math.abs(series[end+1]-p)<1e-8)end++;
        if(p>.001)for(let j=-1;j<=3;j++){
          const a=t+j*T;
          stroke(x(a-end/4),y(site-up*end),x(a-(n-1)/4),y(site-up*(n-1)),ink,2,p);
        }
        n=end+1;
      }
    }
    for(const row of rows) {
      const site=m.sites[row.id];
      for(let t=0;t<T;t++) {
        bundle(t,row.moves[t],site);
        // Merge consecutive time slots of the same occupancy at a fixed cell.
        for(let n=1;n<=m.green;n++) {
          const p=row.holds[t][n];
          if(p<.001 || (t && Math.abs(p-row.holds[t-1][n])<1e-8))continue;
          let end=t+1;
          while(end<T && Math.abs(row.holds[end][n]-p)<1e-8)end++;
          for(let j=-1;j<=3;j++){
            stroke(x(t+j*T-n/4),y(site-up*n),x(end+j*T-n/4),y(site-up*n),ink,2.05,p);
          }
        }
      }
    }
    // Continue discharges beyond the last stop line to the edge of the view.
    const last=rows.at(-1);
    last.out.forEach((p,t)=>{
      for(let j=-1;j<3;j++)stroke(x(t+j*T),y(m.sites[last.id]),x(t+j*T+8),y(m.sites[last.id]+up*32),ink,2,p);
    });
    plan.forEach((b,i)=>{
      const yy=y(m.sites[i]);
      stroke(0,yy,width,yy,'#ce5752',4.4);
      for(let j=-1;j<3;j++)stroke(x(b+j*T),yy,x(b+j*T+m.green),yy,'#008368',4.6);
    });
    ctx.globalAlpha=1;
  }



 function sharePlan(){
   document.querySelector('[data-experiment=fullCycle]')?.dispatchEvent(new CustomEvent('timing',{detail:panels[1].plan.slice()}));
 }
 root.closest('section')?.querySelector('a[href="#fullCycle"]')?.addEventListener('click',sharePlan);
 let threshold=0;
 root.addEventListener('cutoff',e=>{threshold=e.detail;refresh()});
 function refresh(){
   const site=+get('site').value,bottom=panels[1],plan=bottom.plan;
   const off=2*m.signed(plan[site]-m.base[site]);
   showBand=get('bands').checked;
   value(get,'adjust',off,(off>0?'+':'')+off+' 秒');
   get('adjust').setAttribute('aria-label','下排 '+letters[site]+' 路口相对原方案的调整量（秒）');
   for(const panel of panels){
     const {el,selector,source,plan,prediction}=panel;
     const sample=+source.value;
     if(sample&&!panel.observed.paths[0].rows.length)panel.observed=m.replay(plan,0,true);
     panel.current=sample?panel.observed:prediction;
     panel.metric=m.stopStats(panel.current,threshold);
     const key=presets.findIndex(a=>a.every((t,k)=>t===plan[k]));
     selector.value=String(key===-1?6:key);
     el.querySelector('.paper-name').textContent=selector.selectedOptions[0].textContent+' · '+source.selectedOptions[0].textContent;
     el.querySelector('.plan-avg').innerHTML='双向车均延误 <b>'+fmt(panel.current.delay)+' 秒</b>　停车 <b>'+panel.metric.stops.toFixed(2)+' 次/辆</b>';
     el.querySelectorAll('.cross').forEach((c,j)=>c.classList.toggle('chosen',j%6===site));
     el.querySelectorAll('.route-caption span').forEach((cap,d)=>{
       const bandwidth=2*m.band(plan,d).width;
       const path=panel.current.paths[d];
       cap.innerHTML='<i>延误 '+fmt(path.delay)+' 秒</i><i>停车 '+panel.metric.byDirection[d].toFixed(2)+' 次/辆</i>'+(showBand?'<i>带宽 '+bandwidth+' 秒</i>':'');
       draw(d,panel);
     });
   }
   const delta=bottom.current.delay-panels[0].current.delay;
   const change=Math.abs(delta)<.05?'两行双向车均延误相同。':'下排双向车均延误比上排'+(delta<0?'低 ':'高 ')+'<b>'+fmt(Math.abs(delta))+' 秒</b>。';
   const diff=bottom.metric.stops-panels[0].metric.stops;
   const stopChange=Math.abs(diff)<.005?'两行车均停车次数相近。':'车均停车'+(diff<0?'减少 ':'增加 ')+'<b>'+Math.abs(diff).toFixed(2)+' 次</b>。';
   get('observation').innerHTML=thresholdLabel(threshold)+'下排 '+letters[site]+' 在第 '+plan[site]*2+' 秒开绿。'+change+stopChange+'差值按未舍入数值计算。';
   const pair=m.pairAtEntry(bottom.observed.paths[1].entry);
   get('direct-result').textContent='逐车传递 1,024 轮合成车队，双向延误为 '+fmt(bottom.observed.delay)+ ' 秒/辆，停车 '+m.stopStats(bottom.observed,threshold).stops.toFixed(2)+' 次/辆。只传放行概率，得到 '+fmt(bottom.prediction.delay)+' 秒/辆，停车 '+m.stopStats(bottom.prediction,threshold).stops.toFixed(2)+' 次/辆。北向 B 在第 48、50 秒接连来车的有 '+pair.counts[3]+' 轮。若两次到达独立，期望为 '+fx(pair.independent[3],1)+' 轮。';
 }
 function compute(panel,p){
   panel.plan=p.slice();
   panel.prediction=m.forecast(p);
   panel.observed=m.replay(p,0,!!+panel.source.value);
 }
 function update(panel,p){
   compute(panel,p);
   if(panel===panels[1]&&!document.querySelector('#wr-outline'))sharePlan();
   refresh();
 }
 function reset(){
   get('site').value='2';get('compare').open=false;get('bands').checked=true;
   for(const panel of panels)panel.source.value='0';
   compute(panels[0],presets[1]);update(panels[1],presets[5]);
 }
 for(const panel of panels){
   panel.selector.querySelector('[value="6"]').disabled=true;
   panel.selector.onchange=()=>update(panel,presets[+panel.selector.value]);
   panel.source.onchange=refresh;
 }
 get('adjust').oninput=e=>{
   const i=+get('site').value,next=panels[1].plan.slice();
   next[i]=m.mod(m.base[i]+Number(e.target.value)/2);
   update(panels[1],next);
 };
 get('site').onchange=get('bands').onchange=refresh;
 get('reset').onclick=reset;
 root.addEventListener('relative-plan',e=>{get('bands').checked=true;update(panels[1],e.detail)});
 const resize=new ResizeObserver(()=>{for(const panel of panels)if(panel.plan)for(const d of [0,1])draw(d,panel)});
 resize.observe(get('strip'));
 hooks.push(reset);reset();
 mountBenchmark({m,strip,presets,options,draw,fmt,root});
}
