// All views share the same synthetic sample. The physical animation reveals
// all vehicles. The estimator sees only the retained observation tuples.
function newell(root){
  const cars=opportunities.map((t,i)=>physicalProbe(t,i===3?0:i+1));
  const colors=['#5585a2','#506e8b',O,'#467e87'];
  const s=setup(root,hd('第 22 周期的车辆运动与坐标变换')+
    '<div class="fine">四辆车中只有橙色车上报。信号前 8 秒为红灯，随后放行至第 20 秒。下图同步显示上报车的两种坐标。</div>'+
    ctl(player+range('clock','物理时刻',0,20,.1))+chart('lane')+
    '<div class="plotpair">'+chart('space')+chart('coord')+'</div>'+end,{clock:8.5},(m,get,put)=>{
    const t=m.clock;
    value(get,'clock',t,fx(t,1)+' 秒');
    const pos=([a,b,c,d])=>t<b[0]?15*(a[0]-t)+90:t<=c[0]?b[1]:15*(d[0]-t);
    const scale=v=>572-5.5*v;
    let road=box(8,34,688,42,'#e7edef',5)+line(8,55,695,55,'white',1.8,'stroke-dasharray="10 6"');
    const open=t>=8&&t<=20;
    road+=line(572,34,572,76,'white',4)+box(554,28,36,9,open?T:R,4)+text(572,20,'停止线',D,13);
    road+=text(26,20,'行驶方向 →',D,13,'start')+text(668,22,open?'绿灯':'红灯',open?T:R,13,'end',600);
    for(const d of [0,22.5,45,67.5,90])road+=text(scale(d),95,d+' m',F,12);
    cars.forEach((path,j)=>{
      const x=scale(pos(path));if(x<24||x>693)return;
      road+=box(x-25,45,25,20,colors[j],4)+box(x-9,48,4,14,'#d4e5e9',1)+text(x-17,59,j+1,'white',11,'middle',600);
    });
    put('lane',svg(704,103,road,'第 22 周期全体车辆位置，距停止线按行驶方向递减'));
    const d=pos(cars[2]),n=d/7.5,u=t+d/15;
    function plot(right){
      const X=x=>41+x*17.5,Y=k=>184-11*k;
      let g=text(16,22,right?'Newell 坐标 · 上游格号':'物理坐标 · 上游距离（米）',D,14,'start',600);
      for(let j=0;j<=12;j+=3)g+=line(41,Y(j),321,Y(j))+text(34,Y(j)+4,right?j:j*7.5,F,12,'end');
      for(let i=0;i<=16;i+=4)g+=line(X(i),43,X(i),184)+text(X(i),203,i,F,12);
      const xy=cars[2].map(([sec,m])=>[X(sec+(right?m/15:0)),Y(m/7.5)]);
      if(!right)g+=line(...xy[1],X(10),Y(0),F,1.2,'stroke-dasharray="4 3"');
      for(let j=0;j<3;j++)g+=path(xy.slice(j,j+2),j===1?T:B,3.6);
      g+=text(xy[1][0]-11,167,'A',O,13)+text(xy[2][0]+9,139,'B',O,13);
      if(d>=0&&d<=90)g+=dot(X(right?u:t),Y(n),5.5,O);
      g+=box(41,186,140,3,R)+box(181,186,140,3,T);
      return svg(344,231,g+text(180,224,right?'投影时刻（秒）':'物理时刻（秒）',F,12),'上报车辆从进入观测区至通过停止线的轨迹');
    }
    put('space',plot(false));put('coord',plot(true));
    const active=d>=0&&d<=90;
    put('numbers',stats(['第三辆车',d>90?'尚未驶入':d<0?'已过线':fx(d,1)+' 米'],['投影时刻',active?fx(u,1)+' 秒':'—'],['上游格号',active?fx(n,1):'—']));
    put('note',t<4?'第三辆车在第 4 秒进入上游 90 米的观测范围。':t<8.5?'接近队尾时，第三辆车的自由流到达时刻保持为第 10 秒。':t<=12.5?'A 点停车，B 点起步。上游 22.5 米对应第 3 格。等待期间，投影时刻随物理时间同步增加。':'第三辆车在第 14 秒过线，较自由行驶晚 4 秒。第四辆车在绿灯末直接通过。');
  });
  s.animate((m,dt)=>{m.clock=(m.clock+dt/1000)%20});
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
     const X=f=>49+611*f,Y=p=>216-161*p;
     let g=text(48,24,'相对似然',D,14,'start',600)+text(660,24,'每种解释的报告概率均为 10%',F,13,'end');
     for(let i=0;i<=4;i++)g+=line(49,Y(i/4),660,Y(i/4))+text(42,Y(i/4)+4,fx(i/4),F,12,'end');
     for(let i=0;i<=10;i++)g+=text(X(i/10),237,i*10+'%',F,12);
     g+=box(49,55,61,161,'#e9eff2')+path(seq(301,i=>{const x=.1001+i*.8998/300;return [X(x),Y(rel(x))]}),B,3.2);
     if(m.choice)g+=line(X(h.a),Y(0),X(h.a),Y(1),T,1.6,'stroke-dasharray="4 3"')+dot(X(h.a),Y(1),5,T);
     g+=line(X(a),Y(0),X(a),Y(rel(a)),O,1.6)+dot(X(a),Y(rel(a)),5,O)+text(355,261,'候选到达概率 a',D,13);
     put('plot',svg(704,269,g,'沿报告概率为 10% 的参数组合，比较加入位置证据前后的相对似然'));
     value(get,'candidate',m.candidate,percent(a));
     get('fit').disabled=!m.choice;
     put('numbers',stats(['对应渗透率 φ',percent(phi,2)],['候选组合的相对似然',fx(rel(a),3)],['极大似然估计 a',m.choice?percent(h.a):'无法唯一确定']));
     put('note',m.choice?'停车排位在 25 个未上报的到达机会中揭示了 9 辆车。峰值对应到达概率 42.4%、渗透率 23.58%。橙点是当前选择。':'沿这条曲线，到达概率越低，渗透率越高。仅凭报告数量无法区分这些组合。');
 });
 s.get('fit').onclick=()=>s.set({candidate:100*h.a});
}
