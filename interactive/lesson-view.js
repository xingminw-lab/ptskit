// Transform each physical trajectory, then read the two endpoints of its wait.
function trajectoryPanel(svgKit,english=false,small=false){
 const {text,line,dot,box,path,svg,B,T,O,D,F,R}=svgKit;
 const cars=[[1,1,5],[3,2,6],[5,3,7],[10,0,10]],L=(zh,en)=>english?en:zh;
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
   z+=line(X(t),Y(0),X(t),Y(4))+text(X(t),Y(0)+31,mode?t:2*t,t===5?O:F,size);
   if(t)z+=box(X(t-1)+1,Y(0)+6,width/10-2,5,t<=4?R:T,1);
  }
  const pos=(t,n)=>[X(t-(mode?0:n/4)),Y(n)];
  z+=line(...pos(5,4),...pos(5,0),O,1.7,'stroke-dasharray="4 4"');
  for(const [a,k,b] of cars){
    const c=a===5?O:B;
    z+=path([pos(a,4),pos(a,k)],c,4);
    if(k){
     z+=path([pos(a,k),pos(b,k)],a===5?O:T,4)+path([pos(b,k),pos(b,0)],c,4);
     for(const v of [a,b])z+=dot(...pos(v,k),5,c);
    }
    z+=dot(...pos(b,0),4,c);
  }
  z+=text(X(5),Y(0)+60,mode?L('投影步 t','Projected step t'):L('物理时刻 s（秒）','Time s (seconds)'),F,size);
 }
 const start=small?712:318,dx=(W-108)/10;
 const rows=[L('步 t','Step t'),L('到达 A','In A'),L('排队 X','Queue X'),L('过线 B','Out B')];
 for(let i=0;i<4;i++){
  const y=start+i*34;
  z+=text(88,y+6,rows[i],i===2?T:D,small?18:16,'end',600);
  for(let t=1;t<=10;t++){
   const x=96+dx*(t-1),v=[t,cars.filter(([a])=>a===t).length,cars.filter(([a,k,b])=>a<=t&&t<b).length,cars.filter(([a,k,b])=>b===t).length][i];
   z+=box(x,y-16,dx-2,31,t===5?'#fbe8d9':i===2?'#d8efee':i===0?'#e2edf5':'#fff',2);
   z+=text(x+dx/2-1,y+6,v,t===5?O:i===2?T:D,small?21:17,'middle',t===5||i===2?650:400);
  }
 }
 return svg(W,start+133,z,L('四辆车在物理时空和 Newell 坐标中的轨迹与逐步排队表','Four trajectories, their projected coordinates and the queue ledger'));
}
function newell(root){
 const mobile=window.matchMedia('screen and (max-width:650px)');
 root.innerHTML=chart()+'<div class="fine">第 22 周期。橙色标出第三辆车。第 5 步，车 3 投影到达，车 1 过线，步末仍有车 2 和车 3 等待。第 10 步，车 4 直接通过。</div>';
 const draw=()=>root.querySelector('.plot').innerHTML=trajectoryPanel({text,line,dot,box,path,svg,B,T,O,D,F,R},false,mobile.matches);
 mobile.addEventListener('change',draw);draw();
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
