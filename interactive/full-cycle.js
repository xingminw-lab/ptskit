// These detail views use the same six intersection entry profiles, link times
// and offset plan as the mirrored diagrams. Time zero is the start of red.
function fullCycle(root){
 const network=arterialModel(),period=network.period;
 let plan=network.base.slice(),prediction=network.forecast(plan);
 const s=setup(root,hd('单个进口道的概率时空图')+
   '<div class="fine">六路口干线中的同一进口道。周期 90 秒，红灯 50 秒，绿灯 40 秒。以第 0 秒为第 1 步的计算时刻。选择观察方向和步号，查看该步放行后的排队分布。</div>'+
   ctl('<label>路口<select class="pair">'+[...'ABCDEF'].map((l,i)=>'<option value="'+i+'">'+l+'</option>').join('')+'</select></label>'+
    buttons('choice',[[0,'南向'],[1,'北向']])+buttons('span',[[1,'45 步'],[2,'90 步']]))+
   ctl(player+range('slot','投影步号',1,45))+
   legend([B,'行驶概率'],[T,'停车概率'])+chart()+end,
   {pair:2,choice:1,slot:25,span:1},(m,get,put)=>{
     select(root,'choice',m.choice);select(root,'span',m.span);
     const row=prediction.paths[m.choice].rows.find(r=>r.id===m.pair);
     const a=seq(period,i=>row.a[network.mod(row.b-network.red+i)]);
     const rows=queueDiagram(network.red,network.green,a,row.cells);
     const len=m.span*period,index=(m.slot-1)%period,now=rows[index],n=row.cells;
     const X=(i,k=0)=>42+616*(i-k/4+n/4)/(len+n/4+1),Y=k=>328-276*k/n;
     get('pair').value=m.pair;get('slot').max=len;
     value(get,'slot',m.slot,m.slot+' / '+len);
     let z=text(42,24,'距停止线（米）',D,14,'start',600)+text(658,24,'从红灯起点计时',F,12,'end');
     for(let i=0;i<=4;i++)z+=line(42,Y(n*i/4),658,Y(n*i/4))+text(34,Y(n*i/4)+4,n*7.5*i/4,F,11.5,'end');
     const tick=m.span*5;
     for(let j=0;j<=len;j+=tick)z+=line(X(j),46,X(j),328,'#e4edf1',.85)+text(X(j),357,j*2,F,11.5);
     for(let j=1;j<=len;j++){
       const t=j-1,r=rows[t%period],w=m.span===1?3.6:2.1;
       for(let k=1;k<=n;k++){
         const move=r.enter[k]+r.exit[k],stay=r.wait[k];
         if(move>.001)z+=line(X(t,k),Y(k),X(t,k-1),Y(k-1),B,w,'opacity="'+move+'"');
         if(stay>.001)z+=line(X(t,k),Y(k),X(t+1,k),Y(k),T,w,'opacity="'+stay+'"');
       }
       z+=box(X(j-1),331,X(j)-X(j-1)+.1,5,r.g?T:R);
     }
     z+='<path d="M'+X(m.slot-1)+' 336l-4 7h8z" fill="'+D+'"/>';

     z+=text(350,382,'物理时刻（秒）');
     const high=Math.max(3,now.total.findLastIndex(p=>p>1e-5)),h=276/(high+1);
     let bars=text(176,24,'第 '+m.slot+' 步末的排队分布',D,18,'middle',600);
     const peak=Math.max(...now.total);
     for(let j=0;j<=high;j++){
       const p=now.total[j]||0,yy=328-(j+1)*h,barHeight=Math.min(38,h*.8);
       bars+=box(50,yy+(h-barHeight)/2,206*p/peak,barHeight,B,1.5);
       if(high<=10||j%2===0)bars+=text(40,yy+h/2+5,j,F,16,'end');
       if(p>.0005&&(high<=12||j%2===0||p===peak))bars+=text(265,yy+h/2+5,percent(p),D,16,'start');
     }
     bars+=text(176,382,'排队车辆数（辆）与概率',F,15);
     put('plot',svg(704,395,z,'所选路口的行驶与停车概率')+svg(352,395,bars,'第 '+m.slot+' 步末的排队分布'));
     put('numbers',stats(['步末平均排队',fx(now.q)+' 辆'],['步末空队概率',percent(now.total[0])],['本进口平均延误',fx(row.delay/sum(a))+' 秒/辆']));
     put('note','路口 '+'ABCDEF'[m.pair]+' 在干线时钟第 '+2*row.b+' 秒开绿。图内按本地红灯起点对齐。当前为第 '+m.slot+' 步的放行时刻（本地第 '+(m.slot-1)*2+' 秒）。每轮绿灯末均能清空。');
   });
 const reset=()=>{plan=network.base.slice();prediction=network.forecast(plan);s.set({pair:2,choice:1,slot:25,span:1})};
 s.get('reset').onclick=reset;hooks.push(reset);
 s.get('pair').onchange=()=>s.set({pair:+s.get('pair').value});
 root.querySelectorAll('[data-span]').forEach(b=>b.onclick=()=>s.set({span:+b.dataset.span,slot:(s.m.slot-1)%period+1}));
 s.sequence(m=>{m.slot=m.slot%(period*m.span)+1;return m.slot===period*m.span},330);
 root.addEventListener('timing',e=>{
   if(plan.every((x,i)=>x===e.detail[i]))return;
   plan=e.detail.slice();prediction=network.forecast(plan);
   if(!root.closest('.study-off'))s.draw();
 });
 root.addEventListener('redraw',s.draw);
}
