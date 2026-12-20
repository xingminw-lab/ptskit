// An edge, a queue-length marginal, and the raw count always share a clock.
function pts(root){
 const counter=ptsCounter(),banks={};
 const exact=(p,d=2)=>p===0?'0%':p<.0001?'&lt;0.01%':p<1-1e-10&&p>.9999?'&gt;99.99%':fx(100*p,d)+'%';
 const classic=root.dataset.experiment==='six';
 root.innerHTML=hd(classic?'六步周期的轨迹与排队分布':'十步周期的轨迹与排队分布')+
  '<div class="fine">'+(classic?'前三步红灯，各有一次独立到达机会。后三步绿灯，无新车到达。':'第 1、3、5、10 步各有一次独立到达机会。其余步无车到达。')+'每步 2 秒，每个绿灯步至多放行一辆。</div>'+
  '<div class="edge-fig"></div>'+
  ctl(range('common',classic?'红灯各步到达概率':'每次机会的到达概率',0,100,5)+(classic?'':range('red','红灯步数',1,9)))+
  '<div class="readline" aria-live="polite"></div>'+
  '<div class="numbers"></div><div class="note"></div>'+
  (classic?'':'<details class="edit"><summary>按步绘制到达曲线与切换坐标</summary>'+
    '<div class="arrange">在各列拖动，单独改变这一步的到达概率。<span class="greenAt"></span></div>'+
    '<div class="profile" role="group" aria-label="每步到达概率"></div>'+
    ctl(menu('view',[[1,'物理时空图'],[0,'Newell 坐标']],'时空坐标'))+'</details>')+
  '<details class="edges"><summary>逐格核对轨迹段概率</summary>'+
  ctl(range('slot','核对第',1,10)+menu('trials',[[80,'逐车抽样 80 轮'],[4096,'逐车抽样 4,096 轮']],'抽样次数'))+
  '<div class="matrix"></div></details>'+
  '<details class="paths"><summary>展开到达历史</summary><div class="histories"></div></details>';
 const get=n=>root.querySelector('.'+n);
 let a,red,t,n,N,physical,rows,emp,K,k,kind,hist,drag;
 const prob=(r,j,key)=>key==='wait'?r.wait[j]:r.enter[j]+r.exit[j];
 const label=key=>key==='wait'?'等待':'行驶';
 function reset(len=classic?6:10){
   n=len;a=counter.base(n);red=n===10?4:3;t=red+(n===10?1:0);k=2;kind='wait';
   physical=1;N=80;if(!classic){get('edit').open=false;get('view').value='1';}get('trials').value='80';
   if(!classic)get('red').max=n-1;
   get('slot').max=n;
   get('edges').open=get('paths').open=false;
   const profile=get('profile');
   if(classic){recalculate();return}
   profile.style.setProperty('--steps',n);
   profile.innerHTML=a.map((_,i)=>'<button class="column" role="slider" type="button" data-i="'+i+
     '" aria-label="第 '+(i+1)+' 步到达概率" aria-valuemin="0" aria-valuemax="100"><small></small><span class="well"><i></i></span><span class="stepno">'+(i+1)+'</span></button>').join('');
   recalculate();
 }
 function recalculate(){
   if(!banks[n])banks[n]=counter.bank(data.uniforms,n);
   rows=queueDiagram(red,n-red,a,n);
   emp=counter.simulate(a,red,banks[n],N);
   hist=counter.histories(a,red);
   K=Math.max(4,...rows.map(r=>1+r.wait.findLastIndex(p=>p>0)));
   K=Math.min(n,K);k=Math.min(k,K);draw();
 }
 function selectEdge(time,cell,key,focus=false){
   t=time;k=cell;kind=key;draw();
   if(focus)get('matrix').querySelector('[data-cell="'+k+'"][data-kind="'+kind+'"]')?.focus({preventScroll:true});
 }
 function draw(){
   const row=rows[t-1],sample=emp[t-1],values=row.total;
   if(!classic)value(get,'red',red,red+' / '+n);value(get,'slot',t,t+' 步');
   const base=counter.base(n),v=a[0],custom=a.some((p,i)=>p!==(base[i]?v:0));
   value(get,'common',Math.round(v*100),custom?'自定':fx(100*v)+'%');
   root.querySelector('.fine').textContent=(custom?'到达概率采用下方逐步指定的曲线。拖动统一概率滑杆可恢复四次机会。':classic?'前三步红灯，各有一次独立到达机会。后三步绿灯，无新车到达。':'第 1、3、5、10 步各有一次独立到达机会。其余步无车到达。')+'每步 2 秒，每个绿灯步至多放行一辆。';
   if(!classic){
   get('greenAt').textContent='第 '+2*red+' 秒开绿';
   get('profile').querySelectorAll('.column').forEach((el,i)=>{
     const v=Math.round(100*a[i]);
     el.setAttribute('aria-valuenow',v);el.setAttribute('aria-valuetext',v+'%');
     el.classList.toggle('selected',i+1===t);
     el.querySelector('small').textContent=v+'%';
     el.querySelector('i').style.height=v+'%';
     el.querySelector('.stepno').style.borderColor=i<red?R:T;
   });
   }
   const denom=physical?2:1,begin=physical?Math.min(0,2-K*.5):0;
   const residual=1-(rows.at(-1).total[0]||0);
   const stop=denom*(n+(rows.at(-1).wait.some(p=>p>0)?1:0));
   const W=525,H=364,x0=52,x1=502,Y=j=>290-j*225/K;
   const S=u=>x0+(x1-x0)*(u-begin)/(stop-begin);
   const X=(i,j=0)=>S(i*denom-(physical?j*.5:0));
   let g=text(27,30,physical?'上游距离（米）':'上游格号',D,18,'start',600);
   g+=line(192,24,213,24,B,5)+text(222,30,'行驶',F,17,'start')+line(275,24,296,24,T,5)+text(305,30,'等待',F,17,'start');
   g+=text(508,30,'深色表示高概率',F,15,'end');
   for(let j=0;j<=K;j++)g+=line(x0,Y(j),x1,Y(j))+text(40,Y(j)+4,physical?j*7.5:j,F,16,'end');
   for(let i=0;i<=n;i++){
     g+=line(X(i),60,X(i),290,'#e2ebef',.9)+text(X(i),320,i*denom,i===t?T:F,16,'middle',i===t?700:400);
     if(i)g+=box(X(i-1)+.7,296,X(i)-X(i-1)-1.4,5,i<=red?R:T,1);
   }
   if(begin<-1)g+=text(x0,320,begin,F,14);
   g+=text(275,351,physical?'物理时刻（秒）':'投影步号',D,16);
   g+='<path d="M'+X(t)+' 294l-5 -8h10z" fill="'+D+'"/>';
   let hit='',mark='';
   for(const r of rows)for(let j=1;j<=K;j++)for(const key of ['move','wait']){
     const p=prob(r,j,key),on=t===r.t&&j===k&&key===kind;
     if(!p)continue;
     const move=key==='move',c=move?B:T;
     const seg=[X(r.t,j),Y(j),move?X(r.t,j-1):X(r.t+1,j),Y(move?j-1:j)];
     g+=line(...seg,c,7,'opacity="'+p+'"');
     if(on)mark=line(...seg,O,10,'opacity=".38"')+line(...seg,c,5,'opacity="'+p+'"')+
       dot(seg[0],seg[1],3.4,O)+dot(seg[2],seg[3],3.4,O);
     hit+=line(...seg,'transparent',16,'style="cursor:pointer" data-t="'+r.t+'" data-cell="'+j+'" data-kind="'+key+'"');
   }
   const plot=svg(W,H,g+mark+hit,'点击任意行驶或等待段查看概率。底端为停止线，灯带上方的三角形标出选中步。');
   const maxQ=Math.max(3,...rows.map(r=>r.total.length-1));
   const equal=hist.every(item=>Math.abs(item.p-1/hist.length)<1e-10);
   const fmt=p=>p===0||p===1?String(p):equal&&hist.length<=16?Math.round(p*hist.length)+'/'+hist.length:p<.001?'&lt;.001':p>.999?'&gt;.999':fx(p,3).replace(/^0\./,'.');
   const h=212/(1+maxQ),dx=446/n,top=72;
   let table=text(264,30,'每一步末的排队概率',D,19,'middle',600);
   table+=text(58,58,'步号',F,16,'end')+text(58,318,'均值',T,17,'end',600);
   for(let j=0;j<=maxQ;j++)table+=text(58,top+h*(j+.5)+6,j+' 辆',F,17,'end');
   for(const r of rows){
     const x=70+dx*(r.t-1),mid=x+dx/2,chosen=r.t===t;
     table+=text(mid,58,r.t,chosen?D:F,17,'middle',chosen?700:500);
     for(let j=0;j<=maxQ;j++){
       const value=r.total[j]||0,y=top+j*h;
       const shade='rgb('+[238,245,249].map((a,i)=>Math.round(a+([19,95,148][i]-a)*value)).join(',')+')';
       const highlight=value>0&&(kind==='wait'?
         chosen&&k>row.g&&j>=k-row.g:
         r.t===t-1&&(k<=row.g?j===0:j<k-row.g-(row.g?0:1)));
       table+=box(x+1.4,y+1.4,dx-2.8,h-2.8,shade,2);
       if(highlight)table+='<rect x="'+(x+1.6)+'" y="'+(y+1.6)+'" width="'+(dx-3.2)+'" height="'+(h-3.2)+'" rx="2" fill="none" stroke="'+O+'" stroke-width="2.4"/>';
       table+=text(mid,y+h*.5+6,fmt(value),value>.64?'white':D,Math.min(n===6?20:fmt(value).length>=5?13.3:15.8,h*.78),'middle',highlight?700:450);
       table+='<rect x="'+x+'" y="'+y+'" width="'+dx+'" height="'+h+'" fill="transparent"><title>第 '+r.t+' 步末，'+j+' 辆，概率 '+exact(value)+'，抽样 '+(emp[r.t-1].queue[j]||0)+' / '+N+'</title></rect>';
     }
     table+=text(mid,318,n===6?fx(r.q,3):fx(r.q,3).replace(/^0\./,'.'),T,n===6?19:14.1,'middle',600);
   }
   table+=text(280,351,'每列合计为 1，均值单位为辆',F,16);
   get('edge-fig').innerHTML='<div class="edgeSpace">'+plot+'</div><div class="qdist">'+svg(525,364,table,'逐步排队概率，按列读取，底部为期望排队车辆数')+'</div>';
   const p=prob(row,k,kind),count=sample[kind][k],f=count/N;
   const step='第 '+t+' 步',edge=kind==='wait'?'第 '+k+' 格等待':'从第 '+k+' 格驶至'+(k===1?'停止线':'第 '+(k-1)+' 格');
   const hits=hist.filter(item=>counter.hits(item,t,k,kind));
   const proof=equal?'（'+hits.length+' / '+hist.length+'）':'';
   let reasoning;
   if(kind==='wait'){
     const need=k-row.g;
     reasoning=need>0?'第 '+k+' 格有车等待，意味着步末至少有 '+need+' 辆车排队。'+(p?'表中第 '+t+' 列的橙框对应 '+values.slice(need).filter(x=>x>0).map(fmt).join(' + ')+'。':'此时达不到这一队长。'):
       '启动波已通过第 '+k+' 格，本步该格不能继续停车。';
   }else{
     const a0=fx(100*a[t-1],1)+'%',prior=t===1?[1]:rows[t-2].total;
     const limit=k-row.g-(row.g?1:2);
     const prev=t===1?'初始空队。':'橙框标出上一步用到的排队概率。';
     if(k<=row.g){
       reasoning='启动波已通过该格。若上一步队空且本步无车，就没有车辆驶过。该段概率为 1 − '+fmt(prior[0])+' × (1 − '+a0+')。'+(prior[0]&&t>1?prev:'');
     }else if(limit<0){
       reasoning='红灯不允许车辆通过停止线。';
     }else{
       const bounds=sum(prior.slice(0,limit+1));
       reasoning='本步有车到达，且此前最多排 '+limit+' 辆，来车才会经过该段。概率为 '+a0+' × '+fmt(bounds)+'。'+(bounds?prev:'');
     }
   }
   if(!p)reasoning+=' 该段概率为零，因此图中没有这条线。';
   get('readline').innerHTML='<b>'+step+' · '+edge+'</b>　出现概率 '+exact(p)+proof+'。<br>'+reasoning;
   const number=sum(a),delay=number?fx(2*sum(rows.map(r=>r.q))/number,3)+' 秒/辆':'无来车';
   get('numbers').innerHTML=stats(['第 '+t+' 步平均排队',fx(row.q,3)+' 辆'],['空队概率',exact(values[0]||0)],residual>1e-12?['周期末未清空',exact(residual)]:['车均延误',delay]);
   get('note').textContent=(residual>1e-12?'本轮可能未清空。末步等待段延伸到下一步，不推算下一轮。':'')+
     (begin<0?'负时刻代表车辆在周期开始前已驶入图示范围。':'')+
     '点选任一蓝色行驶段或绿色等待段，核对它的概率。'+(physical?'横轴每 2 秒对应表中一步。':'横轴与表中步号一致。');
   get('edges').querySelector('summary').textContent=step+' · 逐格核对与蒙特卡洛抽样';
   get('paths').querySelector('summary').textContent='到达历史 · '+hist.length+' 种中有 '+hits.length+' 种经过所选线段';
   let matrix='<div class="fine">固定随机数，逐车确定首次停车与过线时刻。所选线段在 '+N+' 轮中出现 '+count+' 次，频率 '+exact(f)+'，理论概率 '+exact(p)+'。</div><table><thead><tr><th>格号</th><th>行驶段概率</th><th>逐车频率</th><th>等待段概率</th><th>逐车频率</th></tr></thead><tbody>';
   for(let j=K;j>=1;j--){
     matrix+='<tr><th scope="row">'+j+'</th>';
     for(const key of ['move','wait']){
       const pr=prob(row,j,key),num=sample[key][j];
       matrix+='<td><button type="button" data-kind="'+key+'" data-cell="'+j+'" aria-label="第 '+j+' 格'+label(key)+'概率 '+exact(pr)+'" aria-pressed="'+(key===kind&&j===k)+'">'+exact(pr)+'</button></td><td>'+exact(num/N)+'</td>';
     }
     matrix+='</tr>';
   }
   get('matrix').innerHTML=matrix+'</tbody></table><div class="fine">行驶段从该格向停止线前进一格。等待段在该格停留一步。每一项表示整轮中该段出现的概率。</div>';
   function fillPaths(){
     if(!get('paths').open)return;
     const bits=hist.map(item=>{
       const ok=counter.hits(item,t,k,kind);
       const q=item.cars.filter(c=>c.arrive<=t&&c.pass>t).length;
       return '<tr class="'+(ok?'included':'')+'"><td>'+item.arr.join(' ')+'</td><td>'+exact(item.p,4)+'</td><td>'+q+' 辆</td><td>'+(ok?'✓':'—')+'</td></tr>';
     });
     get('histories').innerHTML='<div class="fine">每位对应一步，1 表示来车，0 表示没有来车。浅绿色行的概率之和为 '+exact(p)+'。</div><div class="records"><table><thead><tr><th>到达序列</th><th>概率</th><th>步末排队</th><th>经过</th></tr></thead><tbody>'+bits.join('')+'</tbody></table></div>';
   }
   get('paths').ontoggle=fillPaths;fillPaths();
 }
 function edgeClick(e){
   const el=e.target.closest('[data-cell]');if(!el)return;
   selectEdge(+el.dataset.t||t,+el.dataset.cell,el.dataset.kind,e.detail===0);
 }
 get('matrix').onclick=get('edge-fig').onclick=edgeClick;
 get('slot').oninput=e=>{t=+e.target.value;draw()};
 get('trials').onchange=e=>{N=+e.target.value;recalculate()};
 get('common').oninput=e=>{a=counter.base(n).map(p=>p?+e.target.value/100:0);recalculate()};
 get('reset').onclick=()=>reset();hooks.push(()=>reset());reset();
 if(classic)return;
 get('red').oninput=e=>{red=+e.target.value;recalculate()};
 get('view').onchange=e=>{physical=+e.target.value;draw()};
 const profile=get('profile');
 function paint(event){
    const rect=profile.getBoundingClientRect(),well=profile.querySelector('.well').getBoundingClientRect();
    const i=Math.max(0,Math.min(n-1,Math.floor(n*(event.clientX-rect.left)/rect.width)));
    const v=Math.max(0,Math.min(20,Math.round(20*(well.bottom-event.clientY)/well.height)));
    const first=drag?.i??i,steps=Math.abs(i-first);
    for(let u=0;u<=steps;u++)a[first+Math.sign(i-first)*u]=Math.round(steps?drag.v+(v-drag.v)*u/steps:v)/20;
    drag={i,v};recalculate();
 }
 profile.onpointerdown=e=>{if(e.button!==0)return;profile.setPointerCapture(e.pointerId);paint(e)};
 profile.onpointermove=e=>{if(drag&&profile.hasPointerCapture(e.pointerId))paint(e)};
 profile.onpointerup=profile.onpointercancel=profile.onlostpointercapture=()=>{drag=null};
 profile.onkeydown=e=>{
   const col=e.target.closest('.column');if(!col)return;
   const i=+col.dataset.i,keys={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,Home:-20,End:20};
   if(!(e.key in keys))return;
   e.preventDefault();a[i]=Math.max(0,Math.min(20,Math.round(a[i]*20)+keys[e.key]))/20;recalculate();
 };
}
