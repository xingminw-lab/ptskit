// Keep one instance of each calculation. On screen related views share a
// single figure. Restore linear reading order for printing and deep links.
function connectStudies(){
 const byName=name=>document.querySelector('[data-experiment="'+name+'"]');
 const article=!!document.querySelector('#wr-outline');
 const onStudyChange=id=>{if(id==='arterial')requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))};
 const panels=new Map(),studies=[];
 const add=(title,labels,ids,initial=0)=>{
   const views=ids.map(byName);
   if(!views.every(Boolean))return;
   const pages=views.map(v=>article?v.closest('section'):v);
   const keys=pages.map(v=>v.id);
   const dock=document.createElement('div');
   dock.className='study';
   dock.innerHTML='<div class="study-title">'+title+'</div><div class="study-menu">'+
     keys.map((k,j)=>'<a href="#'+k+'">'+labels[j]+'</a>').join('')+'</div>';
   if(article)pages.forEach((page,j)=>{
     const row=document.createElement('div');
     row.className='study-next';
     const dest=i=>'<a href="#'+keys[i]+'">'+(i<j?'← '+labels[i]:labels[i]+' →')+'</a>';
     row.innerHTML=(j?dest(j-1):'')+(j+1<keys.length?dest(j+1):'');
     const footer=page.querySelector('footer');
     if(footer)footer.before(row);else page.append(row);
   });
   const anchor=pages[initial];
   const parent=anchor.parentElement;
   const slots=pages.map(el=>{
     const place=document.createComment('print position');
     parent.insertBefore(place,el);
     return place;
   });
   const home=slots[initial],tabs=dock.querySelectorAll('a');
   let current=initial;
   function activate(i){
     current=i;
     for(let j=0;j<pages.length;j++){
       const page=pages[j],on=i===j;
       if(!on&&views[j].querySelector('.play')?.textContent==='暂停')views[j].querySelector('.play').click();
       page.classList.toggle('study-off',!on);
       page.classList.add('study-page');
       if(on)tabs[j].setAttribute('aria-current','page');
       else tabs[j].removeAttribute('aria-current');
     }
     onStudyChange(ids[i]);views[i].dispatchEvent(new Event("redraw"));
     if(article)pages[i].querySelector('header').after(dock);
     else pages[i].before(dock);
   }
   function screen(){
     for(const page of pages)home.before(page);
     activate(current);
   }
   function paper(){
     dock.remove();
     pages.forEach((page,j)=>{slots[j].after(page);page.classList.remove('study-page','study-off')});
   }
   screen();
   keys.forEach((key,i)=>panels.set(key,()=>{activate(i);return article?pages[i]:dock}));
   studies.push({screen,paper});
 };
 add('实验一　单路口的交通状态估计',['轨迹观测与似然','极大似然估计','贝叶斯参数估计','实时排队长度'],['filter','likelihood','uq','realtime']);
 add('实验二　双向干线信号协调',['单路口完整周期','双向干线时空图','相位差响应曲线'],['fullCycle','arterial','offsetSearch']);
 add('跨周期排队与二次停车',['逐车轨迹与排队车辆数','联合分布与概率时空图'],['carry','residual']);
 if(article && byName('newell')){
   const demo=byName('newell'), page=demo.closest('section');
   const holder=document.createElement('section');
   holder.id='single';
   holder.innerHTML='<header></header><p>第 22 周期的第三辆车在第 3 格停车。左图沿物理时间读取轨迹，右图保留同一个停车事件，改用投影时间。</p>';
   const mark=document.createComment('original projection');
   demo.before(mark);
   const snapshot=demo.querySelector('.plotpair').cloneNode(true);
   snapshot.className='projection-static';
   const see=document.createElement('a');
   see.href='#single';see.className='follow';see.textContent='查看坐标变换与概率时空图 →';
   function screen(){
     mark.after(snapshot,see);holder.querySelector('p').after(demo);
     byName('pts').closest('section').before(holder);
   }
   function paper(){mark.after(demo);holder.remove();snapshot.remove();see.remove()}
   screen();
   studies.push({screen,paper});
 }
 add('实验一　单路口的车辆运动与排队',['车辆轨迹','概率时空图'],['newell','pts'],1);
 function focus(key){
   if(key==="moment")key="likelihood";
   if(key==="six")key="pts";
   if(!panels.has(key))return;
   const el=panels.get(key)();
   el.scrollIntoView({block:'start'});
   window.dispatchEvent(new Event('scroll'));
 }
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="#"]');
   if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   const key=a.hash.slice(1);
   if(!panels.has(key))return;
   e.preventDefault();
   if(location.hash!==a.hash)history.pushState(null,'',a.hash);
   focus(key);
 });
 const restore=()=>focus(location.hash.slice(1));
 window.addEventListener('hashchange',restore);
 window.addEventListener('load',restore);
 window.addEventListener('beforeprint',()=>[...studies].reverse().forEach(s=>s.paper()));
 window.addEventListener('afterprint',()=>studies.forEach(s=>s.screen()));
 restore();
}
