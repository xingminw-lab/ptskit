// One common signal clock, plan and canvas. Switching directions retains offsets.
function arterial(root){
 const m=arterialModel(),letters='ABCDEF',T=m.period;
 const presets=[m.base,m.maxBand(),m.maxBand(0),m.wave(0),m.wave(1),m.improve(m.base)];
 const options=[[0,'原方案'],[1,'最大绿波带 Ⅰ'],[2,'最大绿波带 Ⅱ'],[5,'PTS 配时'],[3,'南向绿波'],[4,'北向绿波'],[6,'手动调整']];
 const sites=Array.from(letters,(name,i)=>[i,name+' 路口']);
 const keys=sites.map(([i])=>'<span class="cross" style="top:'+100*(1-m.sites[i]/m.length)+'%">'+letters[i]+'</span>').join('');
 root.innerHTML=hd('北向车队　A → F')+
  ctl(menu('direction',[[1,'北向 A → F'],[0,'南向 F → A']],'行驶方向')+menu('preset',options,'信号方案')+
   '<label class="wavecheck"><input type="checkbox" class="bands">绿波带</label>')+
  '<div class="strip">'+keys+'<canvas class="route" role="img"></canvas>'+
  '<div class="ticks"><span>0</span><span>90</span><span>180</span><span>270 秒</span></div></div>'+
  ctl(menu('site',sites,'调整路口')+range('adjust','相位差',-44,44,2))+
  '<div class="observation" aria-live="polite"></div><div class="note"></div>'+
  '<details class="compare"><summary>逐车核对</summary><p class="direct-result"></p>'+
  '<button type="button" class="layer">查看逐车聚合图</button></details>';
 const get=key=>root.querySelector('.'+key);
 const fmt=x=>x.toFixed(1);
 const width=795,height=510,x=t=>width*t/(3*T),y=position=>height*(1-position/m.length);
 const trial=m.forecast(m.base,false);
 let plan,prediction,observed,layer=0,showBand=false;
 get('preset').querySelector('[value="6"]').disabled=true;
  function draw(d) {
    const canvas=get('route');
    const viewport=window.matchMedia('print').matches?{width,height}:canvas.getBoundingClientRect();
    canvas.width=Math.max(1,Math.round(viewport.width*2));
    canvas.height=Math.max(1,Math.round(viewport.height*2));
    const ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/width,canvas.height/height);
    ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
    const up=d?1:-1, rows=(layer===3?observed:prediction).paths[d].rows;
    function stroke(x1,y1,x2,y2,color,size,weight=1) {
      if(weight<.001 || x2<0 || x1>width)return;
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=size;
      ctx.globalAlpha=Math.min(1,weight);
      ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    }
    for(let i=1;i<3;i++)stroke(x(i*T),0,x(i*T),height,'#acc0c9',1.3);
    const ink='#12334b';
    const band=m.band(plan,d);
    if(band.width && showBand) {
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
          stroke(x(a-end/4),y(site-up*end),x(a-(n-1)/4),y(site-up*(n-1)),ink,1.65,p);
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
      for(let j=-1;j<3;j++)stroke(x(t+j*T),y(m.sites[last.id]),x(t+j*T+8),y(m.sites[last.id]+up*32),ink,1.65,p);
    });
    plan.forEach((b,i)=>{
      const yy=y(m.sites[i]);
      stroke(0,yy,width,yy,'#ce5752',4.4);
      for(let j=-1;j<3;j++)stroke(x(b+j*T),yy,x(b+j*T+m.green),yy,'#008368',4.6);
    });
    ctx.globalAlpha=1;
  }


 function refresh(){
   const d=+get('direction').value,i=+get('site').value,off=2*m.signed(plan[i]-m.base[i]);
   const dir=d?'北向':'南向',other=d?'南向':'北向';
   showBand=get('bands').checked;
   const bands=2*m.band(plan,d).width;
   const name=dir+(d?'　A → F':'　F → A')+(layer?'　逐车聚合':'　概率时空图');
   root.querySelector('.labhead strong').textContent=name;
   get('route').setAttribute('aria-label',name+'，横轴为干线时钟，纵轴为沿线六个路口');
   root.querySelectorAll('.cross').forEach((el,k)=>el.classList.toggle('chosen',i===k));
   value(get,'adjust',off,(off>0?'+':'')+off+' 秒');
   get('adjust').setAttribute('aria-label',letters[i]+' 路口相位差（秒）');
   const key=presets.findIndex(a=>a.every((t,k)=>t===plan[k]));
   get('preset').value=String(key===-1?6:key);
   if(layer&&!observed.paths[0].rows.length)observed=m.replay(plan,0,true);
   draw(d);
   const point=letters[i]+' 在第 '+plan[i]*2+' 秒开绿。';
   const current=layer?observed:prediction;
   const affected=dir+'全程车均延误为 <b>'+fmt(current.paths[d].delay)+' 秒</b>，'+other+'为 '+fmt(current.paths[1-d].delay)+' 秒。';
   const both='双向加权平均延误为 '+fmt(current.delay)+' 秒/辆。';
   const band=showBand?(bands?dir+'连续绿波带宽 '+bands+' 秒。':dir+'没有贯穿全线的绿波带。'):'';
   get('observation').innerHTML=point+affected+band+both;
   const delta=prediction.paths[d].delay-trial.paths[d].delay;
   get('note').textContent=key===0?'斜线表示行驶，横线表示停车。沿线红绿灯每 90 秒重复一次。把 C 调到 +8 秒，再换方向看同一次调整。':
     key===1||key===2?'两套方案的双向等宽绿波带都达到 8 秒。切换 Ⅰ、Ⅱ，观察落在绿波带外的车队。':
     '与原方案相比，'+dir+'车均延误'+(Math.abs(delta)<.05?'基本不变。':(delta<0?'减少 ':'增加 ')+fmt(Math.abs(delta))+' 秒。');
   get('layer').textContent=layer?'返回概率时空图':'查看逐车聚合图';
   const pair=m.pairAtEntry(observed.paths[1].entry);
   get('direct-result').textContent='逐车传递 1,024 轮合成车队，双向延误为 '+fmt(observed.delay)+' 秒/辆。只传放行概率，得到 '+fmt(prediction.delay)+' 秒/辆。'+
      (d?'B 在第 48、50 秒接连来车的有 '+pair.counts[3]+' 轮。若将两次到达视为独立，期望为 '+fx(pair.independent[3],1)+' 轮。':'');
 }
 function sharePlan(){
   document.querySelector('[data-experiment=fullCycle]')?.dispatchEvent(new CustomEvent('timing',{detail:plan.slice()}));
 }
 root.closest('section')?.querySelector('a[href="#fullCycle"]')?.addEventListener('click',sharePlan);
 function update(p){
   plan=p.slice();
   prediction=m.forecast(plan);
   observed=m.replay(plan,0,layer===3);
   if(!document.querySelector('#wr-outline'))sharePlan();
   refresh();
 }
 function choose(k){get('bands').checked=!!k;update(presets[k])}
 function reset(){
   get('direction').value='1';get('site').value='2';get('compare').open=false;layer=0;choose(0);
 }
 get('adjust').oninput=e=>{const i=+get('site').value,next=plan.slice();next[i]=m.mod(m.base[i]+Number(e.target.value)/2);update(next)};
 get('site').onchange=get('direction').onchange=get('bands').onchange=refresh;
 get('preset').onchange=e=>choose(+e.target.value);
 get('layer').onclick=()=>{layer=layer===3?0:3;refresh()};
 get('compare').ontoggle=()=>{if(!get('compare').open&&layer){layer=0;refresh()}};
 get('reset').onclick=reset;
 root.addEventListener('relative-plan',e=>{get('bands').checked=true;update(e.detail)});
 new ResizeObserver(()=>{if(plan)draw(+get('direction').value)}).observe(get('strip'));
 hooks.push(reset);reset();
}
