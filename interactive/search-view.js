function offsetSearch(root) {
  const search=lineSearch(arterialModel()), {shift}=search;
  const names=['A–B','B–C','C–D','D–E','E–F'];
  const label=i=>(shift(i)>0?'+':'')+shift(i)+' 秒';
  root.innerHTML=hd('双向运行指标预测')+
    ctl('<label>相邻路口<select class="pair">'+names.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+
        '</select></label>'+range('index','相位差调整',0,44))+
    legend([B,'南向'],[O,'北向'],[T,'双向加权'],[D,'竖线为当前方案'])+
    chart('response')+'<div class="numbers"></div><div class="note"></div>'+
    '<div class="controls"><button type="button" class="apply">在双向时空图中查看当前方案</button></div>'+
    '<details class="extra"><summary>贝叶斯优化对照</summary>'+
    '<p class="fine">在同一条综合代价曲线上，只向搜索程序提供已选点的代价。增加评估次数，观察下一个候选点如何变化。</p>'+
    ctl(range('budget','评估次数',3,45)+'<button type="button" class="step">下一次</button>')+
    legend([B,'代理模型均值'],['#d2e6f1','均值 ± 1 个标准差'],[T,'已评估'],[O,'下一点'])+
    chart('surrogate')+'<div class="fine result"></div></details>';
  const get=key=>root.querySelector('.'+key);
  const x=i=>66+i*13.8;
  let rows,best;
  function panel(key,title,top,selected) {
    const series=[0,1,2].map(d=>rows.map(row=>d===2?row[key]:row.paths[d][key]));
    const values=series.flat();
    const step=key==='delay'?20:.5;
    const lo=Math.floor(Math.min(...values)/step)*step;
    const hi=Math.ceil(Math.max(...values)/step)*step;
    const y=v=>top+141-105*(v-lo)/(hi-lo);
    let g=text(12,top+20,title,D,15,'start',600)+
      text(675,top+20,'双向最低点　'+label(best[key].i),T,14,'end',600);
    for(let k=0;k<=3;k++){
      const v=lo+(hi-lo)*k/3;
      g+=line(x(0),y(v),x(44),y(v))+text(x(0)-9,y(v)+4,fx(v,1),F,12,'end');
    }
    g+=line(x(22),top+34,x(22),top+142,'#bad1dd',1.3);
    g+=line(x(selected),top+34,x(selected),top+142,D,1.35,'stroke-dasharray="4 3"');
    series.forEach((list,d)=>{
      const c=[B,O,T][d];
      g+=path(list.map((v,i)=>[x(i),y(v)]),c,d===2?3.1:2.2)+dot(x(selected),y(list[selected]),4,c);
    });
    g+=dot(x(best[key].i),y(best[key][key]),5.6,T);
    for(const i of [0,7,12,17,22,27,32,37,44])g+=text(x(i),top+160,shift(i),F,13);
    return g;
  }
  function render() {
    const i=+get('index').value, row=rows[i];
    get('indexNow').textContent=label(i);
    get('index').setAttribute('aria-valuetext',label(i));
    get('response').innerHTML=svg(704,360,panel('delay','全程延误（秒/辆）',0,i)+
        panel('stops','全程停车（次/辆）',171,i)+text(370,353,'附加相对相位差（秒）',D,14),
        '两个方向和双向加权的延误、停车次数及各自的最小值');
    get('numbers').innerHTML=stats(['双向延误',row.delay.toFixed(1)+' 秒/辆'],
      ['双向停车',row.stops.toFixed(2)+' 次/辆'],['综合代价最低点',label(best.cost.i)]);
    get('note').textContent='当前综合代价 '+row.cost.toFixed(2)+' 秒/辆。'+names[+get('pair').value]+
      ' 的 45 个候选中，最低值为 '+best.cost.cost.toFixed(2)+' 秒/辆。';
  }
  function surrogate() {
    if(!get('extra').open)return;
    const budget=+get('budget').value, j=+get('pair').value;
    const s=search.bayes(i=>search.evaluate(j,i).cost,budget);
    get('budgetNow').textContent=budget+' / 45';
    get('step').disabled=budget===45;
    const hi=Math.ceil(Math.max(...s.post.map(p=>p.mu+p.sd)))+2;
    const lo=Math.floor(Math.min(...s.post.map(p=>p.mu-p.sd)))-2;
    const y=v=>175-(v-lo)*143/(hi-lo);
    let g=text(10,20,'综合代价（秒/辆）',D,14,'start',600);
    for(let i=0;i<=3;i++){
      const v=lo+i*(hi-lo)/3;
      g+=line(x(0),y(v),x(44),y(v))+text(55,y(v)+4,fx(v,1),F,12,'end');
    }
    const pts=k=>s.post.map(p=>[x(p.i),y(p.mu+k*p.sd)]);
    g+=path(pts(1).concat(pts(-1).reverse()),'none').replace('fill="none"','fill="#d2e6f1"');
    g+=path(pts(0),B,2.2);
    s.samples.forEach(p=>g+=dot(x(p.i),y(p.y),p===s.best?6:4,T));
    if(s.next!==null)g+=line(x(s.next),32,x(s.next),175,O,2,'stroke-dasharray="4 3"');
    for(const i of [0,7,12,17,22,27,32,37,44])g+=text(x(i),193,shift(i),F,13);
    get('surrogate').innerHTML=svg(704,218,g+text(370,214,'附加相对相位差（秒）'),'高斯过程代理模型与下一次采样位置');
    get('result').textContent='当前最优为 '+label(s.best.i)+'，距枚举最低代价 '+Math.max(0,s.best.y-best.cost.cost).toFixed(2)+
      ' 秒/辆。'+(s.next===null?'已评估全部候选。':'期望改进最大的下一点为 '+label(s.next)+'。');
  }
  function change(){
    const j=+get('pair').value;
    rows=search.slots.map(i=>search.evaluate(j,i));
    best={};
    for(const k of ['delay','stops','cost'])best[k]=rows.reduce((p,q)=>q[k]<p[k]-1e-9?q:p);
    get('index').value=22;get('budget').value=7;
    render();surrogate();
  }
  function reset(){get('extra').open=false;get('pair').value=3;change()}
  get('reset').onclick=reset;get('pair').onchange=change;
  get('apply').onclick=()=>{
    const ab=document.querySelector('[data-experiment=arterial]');
    ab.dispatchEvent(new CustomEvent('relative-plan',{detail:rows[+get('index').value].plan}));
    const link=document.createElement('a');link.href='#arterial';
    root.append(link);link.click();link.remove();
  };
  get('index').oninput=render;get('budget').oninput=surrogate;
  get('extra').ontoggle=surrogate;
  get('step').onclick=()=>{get('budget').stepUp();surrogate()};
  get('response').onclick=e=>{
    const rect=get('response').getBoundingClientRect();
    get('index').value=Math.round(((e.clientX-rect.left)*704/rect.width-66)/13.8);
    render();
  };
  hooks.push(reset);reset();
}
