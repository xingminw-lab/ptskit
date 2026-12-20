// Mirrored physical time-space diagrams share the same six signal clocks.
function arterial(root) {
  const m=arterialModel(), letters='ABCDEF', T=m.period;
  const trial=m.forecast(m.base), baseline=m.replay(m.base);
  const presets=[m.base,m.maxBand(),m.maxBand(0),m.wave(0),m.wave(1)];
  const row=i=>'<label class="shift" style="top:'+100*(1-m.sites[i]/m.length)+'%">'+
    '<span>'+letters[i]+'　<output></output></span><input type="range" class="offset'+i+
    '" min="-44" max="44" step="2" aria-label="'+letters[i]+' 附加相位差（秒）"></label>';
  function panel(d) {
    return '<div class="side side'+d+'"><canvas role="img" aria-label="'+
      (d?'北向':'南向')+'概率时空图，显示三个周期"></canvas>'+
      '<div class="ticks"><span>0</span><span>90</span><span>180</span><span>270 s</span></div></div>';
  }
  root.innerHTML=
    '<div class="switcher">'+buttons('layer',[[0,'PTS 预测'],[3,'逐车仿真']])+
    '<button type="button" class="expand">放大</button><button type="button" class="reset">重置</button></div>'+
    '<div class="split-labels"><b>南向　F ↓ A</b><span>相位差调整</span><b>北向　A ↑ F</b></div>'+
    '<div class="paired">'+panel(0)+'<div class="sliders">'+[5,4,3,2,1,0].map(row).join('')+'</div>'+panel(1)+'</div>'+
    '<div class="legend density"><span><i></i>边概率　0 → 1</span><span><i style="background:#008368"></i>绿灯</span>'+
    '<span class="bandkey"><i style="background:#b7eec8"></i>绿波带</span><span><i style="background:#ca5b54"></i>红灯</span><span class="samplekey">橙色为单轮样本</span></div>'+
    '<div class="comparison"></div><div class="note"></div>'+
    '<details class="extra"><summary>方案对照与图层</summary>'+
    '<div class="settings controls"><label>配时<select class="preset">'+
    '<option value="0">原方案</option><option value="5">PTS 双向延误搜索</option>'+
    '<option value="1">最大等宽绿波 Ⅰ</option><option value="2">最大等宽绿波 Ⅱ</option>'+
    '<option value="3">南向绿波</option><option value="4">北向绿波</option>'+
    '<option value="6" disabled>手动调整</option></select></label>'+
    '<label>图层<select class="overlay"><option value="0">完整时空图</option>'+
    '<option value="1">仅停车</option><option value="2">叠加单轮轨迹</option></select></label>'+
    '<label><input type="checkbox" class="bands">绿波带</label>'+
    '<button type="button" class="play">演示</button></div>'+
    '<div class="bandinfo"></div><div class="fine foot"></div></details>';
  const get=key=>root.querySelector('.'+key);
  const toggles=(key,n)=>root.querySelectorAll('[data-'+key+']').forEach(b=>{
    b.setAttribute('aria-pressed',String(+b.dataset[key]===n));
  });
  const fmt=x=>x.toFixed(1);
  const bias=x=>(x>.049?'+':'')+fmt(Math.abs(x)<.05?0:x);
  const width=510,height=580;
  const x=t=>width*t/(3*T);
  const y=position=>height*(1-position/m.length);
  let plan, prediction, observed, layer=0, timer, showBand=false;

  function draw(d) {
    const canvas=get('side'+d).querySelector('canvas');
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
        ctx.fillStyle='#c2f0cd';ctx.fill();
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
        if(get('overlay').value!=='1')bundle(t,row.moves[t],site);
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
    if(get('overlay').value!=='1')last.out.forEach((p,t)=>{
      for(let j=-1;j<3;j++)stroke(x(t+j*T),y(m.sites[last.id]),x(t+j*T+8),y(m.sites[last.id]+up*32),ink,1.65,p);
    });
    plan.forEach((b,i)=>{
      const yy=y(m.sites[i]);
      stroke(0,yy,width,yy,'#ce5752',2.6);
      for(let j=-1;j<3;j++)stroke(x(b+j*T),yy,x(b+j*T+m.green),yy,'#008368',2.8);
    });
    if(get('overlay').value==='2') {
      for(const {legs} of observed.paths[d].traces){
        ctx.beginPath();
        const first=legs[0];
        ctx.moveTo(x(first.at-first.cells/4),y(m.sites[first.id]-up*first.cells));
        for(const {id,at,leave,rank} of legs){
          const pos=m.sites[id];
          ctx.lineTo(x(at-rank/4),y(pos-up*rank));
          ctx.lineTo(x(leave-rank/4),y(pos-up*rank));
          ctx.lineTo(x(leave),y(pos));
        }
        ctx.lineTo(x(legs.at(-1).leave+8),y(m.sites[last.id]+up*32));
        ctx.globalAlpha=.83;ctx.strokeStyle='#d0631d';ctx.lineWidth=1.8;ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }

  function refresh(){
    if(layer===3 && !observed.paths[0].rows.length)observed=m.replay(plan,0,true);
    toggles('layer',layer);
    get('samplekey').hidden=get('overlay').value!=='2';
    get('bandkey').hidden=!showBand;
    get('bandinfo').hidden=!showBand;
    draw(0);draw(1);
  }
  function update(p) {
    plan=p.slice();
    prediction=m.forecast(plan);
    observed=m.replay(plan,0,layer===3);
    const key=presets.findIndex(arr=>arr.join()===plan.join());
    get('preset').value=String(key<0?6:key);
    plan.forEach((b,i)=>{
      const off=2*m.signed(b-m.base[i]), el=get('offset'+i);
      el.value=off;
      el.parentNode.querySelector('output').textContent=(off>0?'+':'')+off+' 秒';
      el.setAttribute('aria-valuetext',off+' 秒，实际开绿时刻 '+2*b+' 秒');
    });
    refresh();
    let info='<div class="bydir"><span>绿波带</span><span>带宽</span><span>带内出发</span><span>途中不停</span>';
    observed.paths.forEach((path,d)=>{
      const band=m.band(plan,d), inside=path.entry.filter(band.contains).length;
      info+='<b>'+(d?'北向 ↑':'南向 ↓')+'</b><b>'+2*band.width+' 秒</b><span>'+
        percent(inside/path.entry.length)+'</span><span>'+percent(path.nonstop)+'</span>';
    });
    get('bandinfo').innerHTML=info+'</div>';
    let html='<div class="bydir"><span>延误（秒/辆）</span><span>原方案 PTS</span><span>PTS 预测</span><span>逐车仿真</span>';
    for(const d of [0,1,2]){
      const value=r=>fmt(d===2?r.delay:r.paths[d].delay);
      html+='<b>'+['南向 ↓','北向 ↑','双向加权'][d]+'</b><span>'+value(trial)+'</span><b>'+
        value(prediction)+'</b><span>'+value(observed)+'</span>';
    }
    get('comparison').innerHTML=html+'</div>';
    const delta=prediction.delay-trial.delay;
    get('note').textContent=key===0?
      '拖动中间的滑杆，两个方向的停车分布将同步更新。上方可切换至相同配时下的逐车仿真。':
      '双向平均延误变化为 '+bias(delta)+' 秒/辆（PTS）和 '+bias(observed.delay-baseline.delay)+' 秒/辆（逐车仿真）。';
    get('foot').textContent='双向平均停车次数为 '+prediction.stops.toFixed(2)+' 次/辆（PTS）和 '+
      observed.stops.toFixed(2)+' 次/辆（逐车仿真）。'+(showBand?'带内出发与途中不停均按逐车仿真中首个路口放行的车辆统计。':'');
  }
  function stop(){
    clearInterval(timer);timer=null;get('play').textContent='演示';
  }
  function reset(){
    stop();layer=0;showBand=false;get('bands').checked=false;get('overlay').value='0';
    get('extra').open=false;update(m.base);
  }
  get('bands').onchange=e=>{showBand=e.target.checked;update(plan)};
  get('overlay').onchange=refresh;
  presets.push(m.improve(m.base));
  get('preset').onchange=e=>{
    stop();
    const index=+e.target.value;
    showBand=get('bands').checked=index>=1 && index<=4;
    update(presets[index]);
  };
  root.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{layer=+b.dataset.layer;refresh()});
  get('reset').onclick=reset;
  get('play').onclick=()=>{
    if(timer){stop();return}
    update(m.base);
    get('play').textContent='暂停';
    const seq=[[5,10],[4,4],[3,-13],[0,10],[1,-19],[2,8]];
    let j=0;
    timer=setInterval(()=>{
      const [id,target]=seq[j], next=plan.slice(), delta=m.signed(plan[id]-m.base[id]);
      next[id]=m.mod(next[id]+Math.sign(target-delta));update(next);
      if(m.signed(plan[id]-m.base[id])===target && ++j===seq.length)stop();
    },170);
  };
  for(let i=0;i<6;i++)get('offset'+i).oninput=e=>{
    stop();const next=plan.slice();next[i]=m.mod(m.base[i]+Number(e.target.value)/2);update(next);
  };
  function expand(large){
    root.classList.toggle('large',large);
    get('expand').textContent=large?'收起':'放大';
    get('expand').setAttribute('aria-expanded',String(large));
  }
  get('expand').onclick=()=>expand(!root.classList.contains('large'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && root.classList.contains('large'))expand(false)});
  new ResizeObserver(()=>{if(plan)refresh()}).observe(get('paired'));
  hooks.push(()=>{expand(false);reset()});
  reset();
}
