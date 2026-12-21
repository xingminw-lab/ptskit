// Permanent slider nodes preserve focus and pointer capture during redraw.
function offsetRail(m,k){
  const en=document.documentElement.lang==='en';
  return '<div class="offset-rail">'+m.sites.map((site,i)=>{
    const name='ABCDEF'[i];
    const label=(en?['Upper','Lower','Northbound'][k]+' '+name+' green onset (s)':['上排','下排','北向'][k]+name+' 开绿时刻（秒）');
    return '<label style="top:'+100*(1-site/m.length)+'%"><b>'+name+'</b><input type="range" min="0" max="'+2*(m.period-1)+'" step="2" aria-label="'+label+'"><output></output></label>';
  }).join('')+'</div>';
}
function syncRail(row,plan){
  row.querySelectorAll('.offset-rail input').forEach((el,i)=>{
    el.value=2*plan[i];el.nextElementSibling.value=el.value;
  });
}
function bindRail(row,change){
  row.querySelectorAll('.offset-rail input').forEach((el,i)=>{
    el.oninput=()=>{el.nextElementSibling.value=el.value;change(i,+el.value/2)};
  });
}
// Both language editions reuse the same plotter and data.
function thresholdLabel(t) {
  return t?(document.documentElement.lang==='en'?'Wait > '+t+' s. ':'仅计超过 '+t+' 秒的等待。'):'';
}
function mountBenchmark({m,strip,presets,options,draw,fmt,root}){
  // One timing plan, with the same geometry, demand and scales in both rows.
  // This comparison is independent of the two-plan control above.
  function benchmark(host) {
    const en=document.documentElement.lang==='en', tr=(zh,eng)=>en?eng:zh;
    const units=tr(' 秒',' s'), stopUnit=tr(' 次/辆',' stops/veh');
    const label=[tr('PTS 边际递推','PTS marginals'),tr('蒙特卡洛','Monte Carlo')];
    const menuItems=options;
    const row=i=>'<div class="plan-row"><div class="plan-title"><strong>'+label[i]+'</strong><span class="plan-avg"></span></div><div class="route-grid">'+strip(0,i)+offsetRail(m,i)+strip(1,i)+'</div></div>';
    host.innerHTML=hd(tr('同一配时下的双向车队','Two-way traffic under one timing plan'))+
      ctl(menu('test-plan',menuItems,tr('两种方法共用的配时','Common timing plan'))+
          range('cutoff',tr('停车须超过','Count waits over'),0,90,2))+
      '<div class="fine trial-settings"></div>'+row(0)+row(1)+
      '<figure class="stop-figure"><div class="dist-title"><i class="key-0"></i> PTS　<i class="key-1"></i> '+label[1]+
      '</div><div class="stops-by-site"></div><div class="delay-by-site"></div>'+
      '<figcaption class="trial-result"></figcaption></figure>';
    const el=k=>host.querySelector('.'+k);
    const rows=[...host.querySelectorAll('.plan-row')];
    const plans=rows.map((r,i)=>({source:{value:i},canvases:[...r.querySelectorAll('canvas')],plain:true}));
    let chosen, forecast, sample, plan;
    el('test-plan').querySelector('[value="6"]').disabled=true;
    rows.forEach(row=>bindRail(row,(i,b)=>{
      if(plan[i]===b)return;
      plan=plan.slice();plan[i]=b;
      el('test-plan').value='6';chosen=null;render();
    }));

    function render(){
      const key=+el('test-plan').value,limit=+el('cutoff').value;
      if(chosen!==key){
        chosen=key;
        if(key!==6)plan=presets[key].slice();
        forecast=m.forecast(plan);
        sample=m.replay(plan,0,true,true);
        plans.forEach(o=>Object.assign(o,{plan,prediction:forecast,observed:sample}));
      }
      el('cutoffNow').textContent=limit+units;
      el('trial-settings').textContent=tr('两排共用开绿时刻（秒） · ','Linked green onset (s) · ')+el('test-plan').selectedOptions[0].textContent+
        tr(' · 1,024 周期 · 共 ',' · 1,024 cycles · ')+
        sample.paths.reduce((n,p)=>n+p.waits[0].length,0).toLocaleString('en-US')+
        tr(' 辆。连续等待超过 ',' cars. One stop for a continuous wait over ')+limit+units+tr(' 计一次。','.');
      const data=[forecast,sample],stats=data.map(d=>m.stopStats(d,limit));
      rows.forEach((row,i)=>{
        const s=stats[i];syncRail(row,plan);
        row.querySelector('.plan-avg').innerHTML=tr('双向车均延误 ','Delay ')+'<b>'+fmt(data[i].delay)+units+'</b>　'+tr('停车 ','')+'<b>'+s.stops.toFixed(2)+stopUnit+'</b>';
        row.querySelectorAll('.route-caption span').forEach((caption,d)=>{
          caption.textContent=fmt(data[i].paths[d].delay)+units+' · '+s.byDirection[d].toFixed(2)+stopUnit;
          draw(d,plans[i]);
        });
      });
      // Put the two methods on one axis for each metric. The six
      // volume-weighted contributions sum to the corridor mean.
      for(const metric of ['stops','delay']){
        const stops=metric==='stops';
        const title=stops?tr('车均停车次数（次/辆）','Stops per vehicle'):tr('车均延误（秒/辆）','Delay (s/vehicle)');
        const peak=stops?1:Math.max(5,5*Math.ceil(Math.max(...stats.flatMap(s=>[...s.perSite.delay]))/5));
        const groups=Array.from('ABCDEF',(name,j)=>{
          const bars=stats.map((s,i)=>{
            const v=s.perSite[metric][j],vText=v.toFixed(stops?2:1);
            return '<span class="key-'+i+'" aria-label="'+name+' '+label[i]+' '+vText+'" data-value="'+v+'"><i style="height:'+100*v/peak+'%"></i><b>'+vText+'</b></span>';
          });
          return '<div class="site-pair">'+bars.join('')+'<strong>'+name+'</strong></div>';
        });
        el(metric+'-by-site').innerHTML='<div class="stat-heading">'+title+'</div><div class="stat-axis" role="group" aria-label="'+title+'"><span class="axis-ticks"><b>'+peak+'</b><b>'+peak/2+'</b><b>0</b></span>'+groups.join('')+'</div>';
      }
      const signed=(v,n)=>(v>0?'+':'')+v.toFixed(n);
      el('trial-result').textContent=tr('蒙特卡洛减 PTS，车均延误 ','MC minus PTS per vehicle, delay ')+signed(sample.delay-forecast.delay,1)+units+
        tr('，停车 ', ', stops ')+signed(stats[1].stops-stats[0].stops,2)+stopUnit+
        tr('。按双向车数加权，六个路口的贡献相加得到全程均值。','. Sum the six contributions for the route mean. Both directions are weighted by volume.');
      root.dispatchEvent(new CustomEvent('cutoff',{detail:limit}));
    }
    el('test-plan').onchange=render;el('cutoff').oninput=render;
    const init=()=>{el('test-plan').value='5';el('cutoff').value=0;render()};
    el('reset').onclick=init;hooks.push(init);init();
    new ResizeObserver(()=>plans.forEach(plan=>{draw(0,plan);draw(1,plan)})).observe(host.querySelector('.strip'));
  }
  const testHost=document.querySelector('[data-experiment="benchmark"]');
  if(testHost)benchmark(testHost);
}
