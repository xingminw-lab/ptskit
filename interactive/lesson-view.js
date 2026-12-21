const exampleCars=[[1,1,5],[3,2,6],[5,3,7],[10,0,10]];
// Transform each physical trajectory, then read the two endpoints of its wait.
function trajectoryPanel(svgKit,english=false,small=false,step=5){
 const {text,line,dot,box,path,svg,B,T,O,D,F,R}=svgKit;
 const cars=exampleCars,L=(zh,en)=>english?en:zh;
 const x0=small?62:53,width=small?540:370,H=small?217:166;
 const size=small?21:15,W=small?632:900;
 let z='';
 for(const mode of [0,1]){
  const X=t=>x0+(!small&&mode?450:0)+width*t/10;
  const Y=n=>H+(small?64+mode*337:58)-n*H/4;
  z+=text(X(0),Y(4)-24,mode?L('Newell 坐标 · 格号','Newell coordinates · cell'):L('物理时空 · 上游距离（米）','Physical space · distance (m)'),D,size+2,'start',650);
  for(let n=0;n<=4;n++)
   z+=line(X(0),Y(n),X(10),Y(n))+text(X(0)-9,Y(n)+5,mode?n:7.5*n,F,size,'end');
  for(let t=0;t<=10;t++){
   z+=line(X(t),Y(0),X(t),Y(4))+text(X(t),Y(0)+31,mode?t:2*t,t===step?O:F,size);
   if(t)z+=box(X(t-1)+1,Y(0)+6,width/10-2,5,t<=4?R:T,1);
  }
  const pos=(t,n)=>[X(t-(mode?0:n/4)),Y(n)];

  for(const [a,k,b] of cars){
    const c=a===5?O:B;
    z+=path([pos(a,4),pos(a,k)],c,4);
    if(k){
     z+=path([pos(a,k),pos(b,k)],a===5?O:T,4)+path([pos(b,k),pos(b,0)],c,4);
     for(const v of [a,b])z+=dot(...pos(v,k),5,c);
    }
    z+=dot(...pos(b,0),4,c);
  }
  z+=line(...pos(step,4),...pos(step,0),'#73331a',2,'stroke-dasharray="4 4"');
  z+=text(X(5),Y(0)+60,mode?L('投影步 t','Projected step t'):L('物理时刻 s（秒）','Time s (seconds)'),F,size);
 }
 const start=small?712:318,dx=(W-108)/10;
 const rows=[L('步 t','Step t'),L('到达 A','In A'),L('排队 X','Queue X'),L('过线 B','Out B')];
 for(let i=0;i<4;i++){
  const y=start+i*34;
  z+=text(88,y+6,rows[i],i===2?T:D,small?18:16,'end',600);
  for(let t=1;t<=10;t++){
   const x=96+dx*(t-1),v=[t,cars.filter(([a])=>a===t).length,cars.filter(([a,k,b])=>a<=t&&t<b).length,cars.filter(([a,k,b])=>b===t).length][i];
   z+=box(x,y-16,dx-2,31,t===step?'#fbe8d9':i===2?'#d8efee':i===0?'#e2edf5':'#fff',2);
   z+=text(x+dx/2-1,y+6,v,t===step?O:i===2?T:D,small?21:17,'middle',t===step||i===2?650:400);
  }
 }
 return svg(W,start+133,z,L('四辆车在物理时空和 Newell 坐标中的轨迹与逐步排队表','Four trajectories, their projected coordinates and the queue ledger'));
}
function newell(root){
 const mobile=window.matchMedia('screen and (max-width:650px)');
 root.innerHTML=ctl(range('now','投影步',1,10))+chart()+'<div class="observation" aria-live="polite"></div>';
 const draw=()=>{
   const t=+root.querySelector('.now').value;
   root.querySelector('.nowNow').textContent=t+' / 10';
   root.querySelector('.plot').innerHTML=trajectoryPanel({text,line,dot,box,path,svg,B,T,O,D,F,R},false,mobile.matches,t);
   const q=i=>exampleCars.filter(([a,n,b])=>a<=i&&i<b).length;
   const a=exampleCars.filter(([i])=>i===t).length, b=exampleCars.filter(([i,n,j])=>j===t).length;
   const green=t>4;
   if(q(t)!==q(t-1)+a-b||b!==Math.min(+green,q(t-1)+a))throw Error('FIFO');
   root.querySelector('.observation').innerHTML='<b>第 '+t+' 步 · '+(green?'绿灯':'红灯')+'</b>　上一步排队 '+q(t-1)+' 辆，本步到达 '+a+' 辆、过线 '+b+' 辆。<br>步末排队　<b>'+q(t-1)+' + '+a+' − '+b+' = '+q(t)+' 辆</b>。'+(a&&b?(q(t-1)?'一辆加入队尾，另一辆从队首离开。':'同一辆车直接通过。'):'')+'橙色虚线是投影到 '+(2*t)+' 秒的同一截面。';
 };
 root.querySelector('.now').value=5;root.oninput=draw;mobile.addEventListener('change',draw);draw();
}
function pool(root){
 const sim=ptsCounter(),a=sim.base(10);
 const trials=sim.bank(data.uniforms,10,80).map((r,i)=>{
   const cars=sim.pathOf(r.map((u,j)=>u<a[j]),4);
   return cars.map(c=>({...c,u:data.uniforms[i][[1,3,5,10].indexOf(c.arrive)][1]}));
 });
 const small=window.matchMedia('screen and (max-width:650px)');
 const app=setup(root,hd('单个周期与相位对齐后的轨迹')+
   ctl(range('cycles','聚合周期数',1,80)+range('phi','车辆渗透率',0,100,5))+chart()+end,
   {cycles:20,phi:20},({cycles,phi},get,put)=>{
    value(get,'cycles',cycles,cycles+' 轮');value(get,'phi',phi,phi+'%');
    const picked=trials.slice(0,cycles).map(list=>list.filter(c=>c.u<phi/100));
    const all=picked.flat(), W=small.matches?444:890,H=small.matches?614:315;
    let z='';
    for(let i=0;i<2;i++){
      const x0=55+(!small.matches?i*442:0),y0=245+(small.matches?i*300:0);
      const x=t=>x0+t*18,y=n=>y0-n*45,pt=(t,n)=>[x(2*t-.5*n),y(n)];
      const n=i?cycles:1, shown=i?all:picked[0];
      z+=text(x0,y0-216,i?'按相位叠加 · '+n+' 轮':'首轮 · 单个车队',D,18,'start',650);
      for(let k=0;k<=4;k++)z+=line(x(0),y(k),x(20),y(k))+text(x(0)-8,y(k)+5,k*7.5,F,14,'end');
      for(let t=0;t<=20;t+=4)z+=text(x(t),y0+28,t,F,14);
      z+=line(x(0),y0+6,x(8),y0+6,R,5)+line(x(8),y0+6,x(20),y0+6,T,5);
      const pen=({arrive:t,cell:k,pass:b},visible)=>{
       const opt='opacity="'+(visible?Math.max(.09,Math.min(1,4/n)):.72)+'"';
       z+=path([pt(t,4),pt(t,k),pt(b,k),pt(b,0)],visible?B:'#b6c7d0',3.5,opt);
       if(visible&&k)z+=path([pt(t,k),pt(b,k)],T,4,opt);
      };
      if(!i)trials[0].filter(c=>!shown.includes(c)).forEach(c=>pen(c,false));
      shown.forEach(c=>pen(c,true));
      if(i&&!shown.length)z+=text(x(10),y(2)+6,'尚无上报轨迹',F,17);
      z+=text(x(10),y0+57,'周期内时刻（秒）',F,15);
    }
    put('plot',svg(W,H,z,'上游距离（米）与周期内时刻'));
    put('numbers',stats(['首轮上报',picked[0].length+' 辆'],['累计上报',all.length+' 辆'],['其中停车',all.filter(c=>c.cell>0).length+' 辆']));
    put('note','纵轴为上游距离（米）。首轮灰线标出未上报的车，叠图只保留上报轨迹。蓝色为行驶，绿色为等待。两图共用首轮记录。');
   });
 small.addEventListener('change',app.draw);
}
function likelihood(root){
 const h=data.history;
 const logLike=(a,phi,rank)=>{
   const v=a*phi,q=a*(1-phi)/(1-v);
   return h.reports*Math.log(v)+(4*h.cycles-h.reports)*Math.log1p(-v)
      +(rank?h.k*Math.log(q)+(h.u-h.k)*Math.log1p(-q):0);
 };
 const s=setup(root,hd('到达概率与渗透率的极大似然估计')+
   '<div class="fine">80 个周期共 320 次可能来车。第 1、3、5、10 步分别收到 '+opportunities.map(t=>h.slots[t-1]).join('、')+' 份报告。报告数相同的两种解释，能否用停车位置区分？</div>'+
   ctl(buttons('choice',[[0,'仅报告数量'],[1,'加入停车与直通记录']]))+
   chart()+ctl(range('candidate','候选到达概率',11,98,.1)+'<button class="fit" type="button">极大似然解</button>')+end,
   {choice:1,candidate:60},(m,get,put)=>{
     select(root,'choice',m.choice);
     const a=m.candidate/100,phi=h.h/a,best=logLike(h.a,h.phi,m.choice);
     const rel=x=>Math.exp(logLike(x,h.h/x,m.choice)-best);
     const X=f=>49+611*f,Y=p=>258-203*p;
     let g=text(48,24,'相对似然',D,14,'start',600)+text(660,24,'每种解释的报告概率均为 10%',F,13,'end');
     for(let i=0;i<=4;i++)g+=line(49,Y(i/4),660,Y(i/4))+text(42,Y(i/4)+4,fx(i/4),F,12,'end');
     for(let i=0;i<=10;i++)g+=text(X(i/10),279,i*10+'%',F,12);
     g+=box(49,55,61,203,'#e9eff2')+path(seq(301,i=>{const x=.1001+i*.8998/300;return [X(x),Y(rel(x))]}),B,3.2);
     if(m.choice)g+=line(X(h.a),Y(0),X(h.a),Y(1),T,1.6,'stroke-dasharray="4 3"')+dot(X(h.a),Y(1),5,T);
     g+=line(X(a),Y(0),X(a),Y(rel(a)),O,1.6)+dot(X(a),Y(rel(a)),5,O)+text(355,303,'候选到达概率 a',D,13);
     put('plot',svg(704,311,g,'沿报告概率为 10% 的参数组合，比较加入位置证据前后的相对似然'));
     value(get,'candidate',m.candidate,percent(a));
     get('fit').disabled=!m.choice;
     put('numbers',stats(['对应渗透率 φ',percent(phi,2)],['候选组合的相对似然',fx(rel(a),3)],['极大似然估计 a',m.choice?percent(h.a):'无法唯一确定']));
     put('note',m.choice?'停车排位在 25 个未上报的到达机会中揭示了 9 辆车。峰值对应到达概率 42.4%、渗透率 23.58%。橙点是当前选择。':'沿这条曲线，到达概率越低，渗透率越高。仅凭报告数量无法区分这些组合。');
 });
 s.get('fit').onclick=()=>s.set({candidate:100*h.a});
}

// Conditional waiting law from the state before each arrival vs. independent FIFO samples.
function validateLaw(a,N,bank,sim,rows){
 const weights=[Array(5).fill(0),Array(5).fill(0)];
 for(let t=1;t<=10;t++){
  const pre=t===1?[1]:rows[t-2].total;
  pre.forEach((p,k)=>{if(a[t-1]*p)weights[0][Math.max(0,5-t)+k]+=a[t-1]*p});
 }
 for(const draw of bank.slice(0,N)){
   const arrivals=draw.map((v,j)=>+(v<a[j]));
   const cars=sim.pathOf(arrivals,4);
   let x=0,j=0;
   for(let i=0;i<10;i++){
     x+=arrivals[i];
     if(i>=4&&x){
       const car=cars[j++];
       if(car.pass!==i+1)throw Error('FIFO crossing mismatch');
       weights[1][car.pass-car.arrive]++;x--;
     }
   }
   if(x||j!==cars.length)throw Error('Unexpected carryover');
 }
 return weights.map(w=>{
   const count=w.reduce((s,p)=>s+p,0);
   const pdf=w.map(p=>count?p/count:0);
   return {count,pdf,mean:pdf.reduce((s,p,i)=>s+2*i*p,0)};
 });
}
function validation(root){
 const sim=ptsCounter(),bank=sim.bank(data.uniforms,10),small=window.matchMedia('screen and (max-width:650px)');
 const app=setup(root,hd('同一进口道的两种计算')+
 '<div class="fine">20 秒一轮，前 8 秒红灯。第 1、3、5、10 步可能来车，每次独立。各图共用到达概率与配时。</div>'+
 ctl(range('rate','到达概率',10,100,5)+menu('runs',[[80,'抽样 80 轮'],[320,'抽样 320 轮'],[4096,'抽样 4,096 轮']],'蒙特卡洛周期数'))+
 chart()+end,{rate:50,runs:80},({rate,runs},get,put)=>{
   value(get,'rate',rate,rate+'%');get('runs').value=runs;
   const a=sim.base(10).map(v=>v?rate/100:0);
   const rows=queueDiagram(4,6,a,10),mc=sim.simulate(a,4,bank,runs);
   const laws=validateLaw(a,runs,bank,sim,rows);
   const mobile=small.matches,W=mobile?440:900;
   let s='';
   for(let j=0;j<=1;j++){
     const y0=j*(mobile?352:189),Y=n=>y0+135-22*n,X=t=>52+17*t,pt=(t,k)=>[X(t*2-k*.5),Y(k)];
     s+=text(10,y0+20,j?'蒙特卡洛 · '+runs+' 轮':'PTS · 概率递推',D,17,'start',650);
     s+=text(395,y0+20,'距停止线（米）',F,14,'end');
     for(let k=0;k<=4;k++)s+=line(X(0),Y(k),X(20),Y(k))+text(45,Y(k)+5,k*7.5,F,13,'end');
     const x1=mobile?63:520,y1=y0+(mobile?291:125);
     s+=text(x1-49,y1-104,'步末排队概率 · 颜色越深，概率越大',D,15,'start',600);
     for(let k=0;k<4;k++)s+=text(x1-8,y1+4-k*23,k+' 辆',F,14,'end');
     for(let t=1;t<=10;t++){
       const row=rows[t-1],r=mc[t-1];
       for(let n=1;n<=4;n++){
         const m=j?r.move[n]/runs:row.enter[n]+row.exit[n],w=j?r.wait[n]/runs:row.wait[n];
         if(m)s+=path([pt(t,n),pt(t,n-1)],B,4,'opacity="'+m+'"');
         if(w)s+=path([pt(t,n),pt(t+1,n)],T,4,'opacity="'+w+'"');
       }
       for(let k=0;k<=3;k++){
         const p=j?r.queue[k]/runs:row.total[k]||0,x=x1+(t-1)*36,y=y1-k*23;
         s+=box(x,y-12,34,21,B,2,.04+.96*p)+text(x+17,y+4,p?fx(p,2).replace(/^0\./,'.'):'0',p>.6?'white':D,13);
       }
       s+=text(x1+17+(t-1)*36,y1+27,t,F,14);
     }
     s+=line(X(0),Y(0)+5,X(8),Y(0)+5,R,4)+line(X(8),Y(0)+5,X(20),Y(0)+5,T,4);
     for(let i=0;i<=20;i+=4)s+=text(X(i),Y(0)+24,i,F,14);
     s+=text(220,y0+178,'物理时刻（秒）',F,13)+text(x1+180,y1+46,'投影步',F,13);
   }
   const y0=mobile?715:388,dx=(W-28)/7;
   s+=text(12,y0+18,'停车次数（次/辆）',D,mobile?13:16,'start',650)+text(18+2*dx,y0+18,'延误（秒/辆）',D,mobile?13:16,'start',650);
   for(let i=0;i<7;i++){
     const x=14+dx*(i+.5);
     s+=text(x,y0+143,['0 次','1 次','0 秒','2 秒','4 秒','6 秒','8 秒'][i],D,14);
     laws.forEach(({pdf},j)=>{
       const p=i===0?pdf[0]:i===1?1-pdf[0]:pdf[i-2];
       const x0=x+(j?1:-.32*dx),y=y0+119-p*77;
       s+=box(x0,y,dx*.31,p*77,j?T:B,2);
       if(!mobile)s+=text(x0+.155*dx,y-6,fx(p*100,1)+'%',j?T:B,13,'middle',600);
       else s+=text(x,y0+166+j*17,fx(p*100,1)+'%',j?T:B,14,'middle',600);
     });
   }
   s+=line(14+dx*2,y0+27,14+dx*2,y0+150,G,1.5);
   put('plot',svg(W,y0+(mobile?196:156),s,'两种方法的概率时空图、队长分布、停车与延误直方图'));
   put('numbers',laws.map(({pdf,mean},j)=>'<span><i style="color:'+(j?T:B)+'">■ </i>'+(j?'蒙特卡洛':'PTS')+'　停车 '+percent(1-pdf[0])+'　延误 '+fx(mean,2)+' 秒/辆</span>').join(''));
   put('note','上方蓝线表示行驶，绿线表示停车。下方蓝柱为 PTS，绿柱为抽样频率。'+runs+' 轮共生成 '+laws[1].count+' 辆车，按全部车辆统计，含直接通过的车。');
 });
 small.addEventListener('change',app.draw);
}
if(typeof module!=='undefined'&&module.exports)module.exports={validateLaw};
