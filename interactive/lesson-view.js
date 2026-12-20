// Fixed geometry of the third car, with the free-running projection.
function newell(root){
 const X=t=>76+46*t,Y=x=>276-2.42*x;
 let g=text(29,26,'距停止线（米）',D,15,'start',600)+text(775,26,'第 22 周期 · 第三辆车',F,15,'end');
 for(let d of [0,22.5,45,67.5,90])g+=line(X(0),Y(d),X(15),Y(d))+text(64,Y(d)+5,d,F,14,'end');
 for(let t of [0,2,4,6,8,10,12,14])g+=line(X(t),Y(90),X(t),Y(0))+text(X(t),308,t,t===10?O:F,14);
 g+=box(X(0),281,46*8,5,R)+box(X(8),281,46*7,5,T);
 const A=[X(8.5),Y(22.5)],L=[X(12.5),Y(22.5)],Q=[X(10),Y(0)],C=[X(14),Y(0)];
 g+=line(...A,...Q,O,2.4,'stroke-dasharray="5 4"')+line(...L,...C,B,3.6)+line(X(4),Y(90),...A,B,3.6)+line(...A,...L,T,4.5);
 for(const pt of [A,L,C,Q])g+=dot(...pt,5,pt===Q||pt===A?O:B);
 g+=text(X(8.5)-19,Y(22.5)+8,'停车 8.5 秒',O,15,'end',600)+text(X(12.5)+10,Y(22.5)-14,'起步 12.5 秒',D,15,'start',600);
 g+=text(X(10.5),Y(22.5)-12,'等待 4 秒',T,15,'middle',600);
 g+=text(X(9.65),Y(0)-12,'自由流投影',O,14,'end')+text(X(13.5),Y(0)-12,'实际过线',B,14,'end');
 g+=text(X(10.5),98,'投影时刻  u = 8.5 + 22.5 / 15 = 10 秒',D,16)+text(X(10.5),127,'停车排位  n = 22.5 / 7.5 = 3',D,16);
 g+=text(761,308,'秒',F,14);
 root.innerHTML=chart()+'<div class="fine">橙色虚线沿原车速延伸至停止线。行驶时投影时刻不变，停车时格号不变。实际通过比自由行驶晚 4 秒。</div>';
 root.querySelector('.plot').innerHTML=svg(800,324,g,'车辆在上游 22.5 米停车，投影到第 10 秒，实际于第 14 秒过线');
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
