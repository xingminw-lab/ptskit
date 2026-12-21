from pathlib import Path
from html import escape
from math import atan2,cos,sin
out=Path(__file__).resolve().parent/"插图"
out.mkdir(exist_ok=True)
navy="#103452"; ink="#153957"; blue="#1a659f"; teal="#047b76"; orange="#aa501c"; mute="#496882"; pale="#e1effb"; mint="#dcf1ec"; sand="#f9e9da"; white="#ffffff"; road="#dae5ed"
def begin(h=270,bg="#f4f8fb"):
 global body
 body=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 {h}" width="900" height="{h}" font-family="Arial, PingFang SC, Hiragino Sans GB, sans-serif"><rect width="900" height="{h}" fill="{bg}"/>']
def finish(i):
 (out/f"{i:02}.svg").write_text(''.join(body)+'</svg>')
def t(x,y,s,c=ink,z=19,a="middle",w=500):
 body.append(f'<text x="{x}" y="{y}" fill="{c}" font-size="{z}" font-weight="{w}" text-anchor="{a}">{escape(str(s))}</text>')
def r(x,y,w,h,c,rad=4,stroke="none",sw=1.4):
 body.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rad}" fill="{c}" stroke="{stroke}" stroke-width="{sw}"/>')
def p(d,c=ink,w=2,dash="none",fill="none"):
 body.append(f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}" stroke-dasharray="{dash}" stroke-linecap="round" stroke-linejoin="round"/>')
def l(x,y,X,Y,c=ink,w=2,dash="none"):p(f"M{x} {y} L{X} {Y}",c,w,dash)
def dot(x,y,c=teal,rr=5):
 body.append(f'<circle cx="{x}" cy="{y}" r="{rr}" fill="{c}"/>')
def arrow(x,y,X,Y,c=blue,w=2.6,dash="none",size=10):
 l(x,y,X,Y,c,w,dash)
 a=atan2(Y-y,X-x)
 pts=[(X-size*cos(a+q),Y-size*sin(a+q)) for q in (-.53,.53)]
 p(f'M{pts[0][0]:.2f} {pts[0][1]:.2f} L{X} {Y} L{pts[1][0]:.2f} {pts[1][1]:.2f}',c,w)
def box(x,y,w,h,s,u,bg=pale,c=blue):
 r(x,y,w,h,bg,6)
 t(x+w/2,y+h/2-5,s,c,21,w=650);t(x+w/2,y+h/2+22,u,ink,17)
def car(x,y,c=blue,w=42):
 r(x-w/2,y-10,w,20,c,5);r(x+w/2-12,y-7,6,14,white,2)

from collections import Counter
from itertools import product
def grid(x,y,dx,dy,single):
 def xy(i,j):return x+(i-j/4)*dx,y+(4-j)*dy
 for j in range(5):
  l(*xy(j/4,j),*xy(10+j/4,j),road,1.5)
  t(x-14,y+(4-j)*dy+6,f"{7.5*j:g}",mute,16,'end')
 for i in range(11):
  X,Y=xy(i,0)
  l(X,y,X,Y,road,1.5)
  if i:l(X-dx+2,Y+8,X-2,Y+8,"#c04a48" if i<=4 else teal,5)
  t(X,Y+29,2*i,mute,17)
 steps=Counter()
 histories=[(1,1,1,1)] if single else list(product((0,1),repeat=4))
 for hist in histories:
  rank=0
  for i,a in zip((1,3,5,10),hist):
   if not a:continue
   rank+=1
   d=max(i,4+rank)
   n=rank if d>i else 0
   for k in range(n,4):steps[(i,k,i,k+1)]+=1
   for k in range(i,d):steps[(k,n,k+1,n)]+=1
   for k in range(n):steps[(d,k,d,k+1)]+=1
 for (a,b,c,d),freq in steps.items():
  X,Y=xy(a,b);U,V=xy(c,d)
  color=teal if a!=c else blue
  body.append(f'<path d="M{X} {Y}L{U} {V}" fill="none" stroke="{color}" stroke-width="7" stroke-opacity="{freq/len(histories)}"/>')
begin(340)
t(70,33,'距停止线（米）',ink,18,'start')
grid(74,62,76,52,True)
dot(74+4.25*76,114,orange,6)
t(375,105,'停车',orange,17,'end',600)
t(855,301,'秒',mute,17,'start')
finish(1)
begin(240)
for i,(label,cells,count,g) in enumerate([('第 4 步末',(1,2),2,0),('第 5 步末',(2,3),2,1)]):
 y=72+90*i
 t(38,y+7,label,ink,20,'start',600)
 l(174,y,550,y,road,5)
 l(198,y-22,198,y+22,'#be4348' if i==0 else teal,6)
 for k in cells:car(198+94*k,y,blue if k!=3 else orange,50)
 t(587,y+7,f'X{chr(8324+i)} = {count}　　g{chr(8324+i)} = {g}　　N{chr(8324+i)} = {cells[-1]}',ink,20,'start')
t(198,32,'停止线',mute,17)
for k in (1,2,3):t(198+94*k,32,f'第 {k} 格',mute,17)
t(452,221,'放行一辆，新增一辆　　排队车辆数不变，队尾向上游移动一格',mute,18)
finish(7)
# Supplementary Fig. 2a, instantiated on the exact arrivals in Appendix B.1.
# Each queue node is an update with two outputs (end state and outflow).
# The vertical arrow carries the outflow, not a function of the end state alone.
import os,json,subprocess
repo=Path(__file__).resolve().parents[2]
hist=json.loads(subprocess.check_output(['node','-e',"""
const m=require('./interactive/residual');
console.log(JSON.stringify(m.queueDiagram(4,4,m.carryLesson(),7)
 .map(({t,g,a,meanX,y,b})=>({t,g,a,x:meanX,y,b}))));
"""],cwd=repo))
assert hist[7]['x']==[2,0] and hist[12]['x']==[0,1]
for h in hist[8:]:
 prev=hist[h['t']-2]['x']
 assert h['x']==[prev[0]+h['a']-h['y'],prev[1]+h['y']-h['b']]
begin(440,'#f7fafc')
body.append('<title>第二周期内两支队列的状态转移</title><desc>第 9、10 步各一辆车转入下游。第 14 步一辆新车转入，原先排队的另一辆车过线。</desc>')
colors=['#137248','#b3323e','#007b88','#9d277b','#94510d']
fills=['#eaf6ee','#fceef0','#e4f6f7','#f9ebf5','#fef3df']
yrows=[84,177,244,311,403]
for j,name in enumerate(['外部到达','上游队长','内部转移','下游队长','过线放行']):
 t(72,yrows[j]+8,name,colors[j],23,w=600)
l(142,49,142,429,'#d6e3ec',1.3)
def term(x,y,symbol,step,val,cycle=0,color=ink):
 # Independent text anchors keep indices clear in both the SVG and its PDF copy.
 assert int(val)==val
 sx=x-(53 if cycle else 43)
 def mathtext(x,y,v,z,ital=False):
  face='italic' if ital else 'normal'
  body.append(f'<text x="{x}" y="{y}" font-family="Times New Roman, Liberation Serif, serif" font-size="{z}" font-style="{face}" fill="{color}">{escape(str(v))}</text>')
 mathtext(sx,y+9,symbol,30,True)
 mathtext(sx+21,y+16,step,18)
 if cycle:mathtext(sx+21,y-6,f'({cycle})',18)
 mathtext(sx+(54 if cycle else 45),y+9,f'= {int(val)}',28)
for x,i in [(252,9),(470,10),(789,14)]:
 h=hist[i-1]
 light='绿灯' if h['g'] else '红灯'
 col=teal if h['g'] else colors[1]
 t(x,32,f'第 {i} 步 · {light}',col,22,w=600)
 for j,(sym,v,c) in enumerate([('A',h['a'],0),('X',h['x'][0],1),('Y',h['y'],0),('X',h['x'][1],2),('B',h['b'],0)]):
  y=yrows[j]
  if j==2:
   arrow(x,209,x,279,colors[2],2.8,size=10)
   term(x+(55 if i!=10 else -53),y,sym,i,v,color=colors[2])
   continue
  r(x-78,y-28,156,56,fills[j],9,colors[j],1.7)
  term(x,y,sym,i,v,c)
 arrow(x,114,x,146,mute,2.3,size=9)
 arrow(x,341,x,372,mute,2.3,size=9)
for y in (177,311):
 arrow(333,y,389,y,ink,2.2,size=9)
 arrow(551,y,708,y,mute,2,'7 6',9)
t(647,213,'第 11–13 步',mute,19)
t(647,244,'第 13 步开绿',teal,18,w=600)
t(647,272,'放行一辆',mute,18)
finish(25)
# A closed feedback loop. Simulation and field evaluation are distinct.
begin(384)
box(25,45,206,82,'出行需求','各方向的来车',pale)
box(315,45,270,82,'道路交通系统','信号作用下的车辆运动',mint,teal)
box(663,45,212,82,'轨迹观测','时间、位置、停车')
arrow(232,86,307,86);arrow(586,86,656,86)
t(450,28,'道路运行',teal,17,w=650)
arrow(769,129,769,222)
t(753,164,'稀疏样本',mute,17,'end')
t(753,190,'已知信号',mute,17,'end')
box(663,228,212,90,'状态估计','需求、渗透率、排队')
box(315,228,270,90,'概率时空图模型','给定方案，推算停车与延误',pale)
box(25,228,206,90,'信号优化','比较并选择相位差',sand,orange)
arrow(660,273,592,273)
arrow(312,260,239,260)
arrow(233,296,307,296,orange)
p('M 128 226 V 173 H 448',teal,2.8)
arrow(448,173,448,134,teal)
t(263,160,'实施选定方案',teal,17,w=650)
p('M 270 301 V 347 H 298',orange,1.6)
t(308,354,'候选配时反复评估，需求保持一致',orange,17,'start')
finish(21)

# Seven fixes for the reporting vehicle in cycle 22. Northing is exaggerated.
fixes=[(2.5,0,12),(4.5,30,11),(6.5,60,4),(8.5,90,11),
       (12.5,90,11),(14,112.5,12),(16,142.5,12)]
stopline=112.5
def pin(x,y,name,c):
 dot(x,y,white,14);dot(x,y,c,11.8);t(x,y+6,name,white,16,w=700)
def east(m):return 120+m*5
begin(330)
t(24,32,'青禾路　西进口',navy,21,'start',650)
dot(321,25,orange,6);t(338,31,'定位点',ink,17,'start')
l(439,25,468,25,teal,4);t(482,31,'主路直行',ink,17,'start')
t(862,31,'东向坐标（米）',mute,17,'end')
r(711,51,73,245,'#d9e4eb')
l(748,54,748,286,white,2,'9 8')
t(747,77,'松林路',navy,17,w=600)
for y,lab in [(112,'主路 B'),(232,'辅路 A')]:
 l(92,y,863 if y==112 else 685,y,'#cbdce6',42)
 t(76,y+7,lab,navy,19,'end',600)
for x1,y1,x2,y2 in [(286,112,399,232),(439,232,549,112)]:
 l(x1,y1,x2,y2,'#cbdce6',20);arrow(x1,y1,x2,y2,mute,2.2,'6 4')
arrow(95,112,870,112,teal,4,size=12)
p('M 100 232 H 688 Q 730 232 730 272 V 286',mute,3)
arrow(730,270,730,288,mute,3)
t(625,264,'仅右转',mute,17)
l(east(stopline),90,east(stopline),134,navy,5)
t(677,78,'停止线',navy,17,'end',600)
l(420,112,420,232,orange,2,'3 4')
t(397,153,'8 m',orange,17,'end',600);r(334,198,47,23,'#f4f8fb');t(373,215,'4 m',orange,17,'end',600);l(381,210,414,210,orange,1.2)
for j,(sec,e,n) in enumerate(fixes,1):
 if j==5:continue
 x=east(e)
 if j==4:
  r(x-27,109,54,26,orange,13,white,2);t(x,128,'4, 5',white,16,w=650)
 else:pin(x,232-10*n,str(j),orange)
 t(x,316,f'{e:g}',mute,17)
 l(x,287,x,293,mute,1.4)
t(170,185,'青禾路　向东 →',teal,18,w=600)
t(812,180,'东侧出口',navy,17,w=600)
l(99,287,693,287,road);l(790,287,865,287,road)
finish(27)

begin(300)
for i,x in enumerate([172,454,735],2):
 t(x,30,f'第 {i} 点',navy,19,w=650)
for x in [172,735]:
 for y,c,q in [(90,teal,'沿主路'),(168,orange,'经连接道')]:
  left=x<454
  arrow(223 if left else 504,90 if left else y,402 if left else 683,y if left else 90,c,2.6)
  t(313 if left else 592,78 if y==90 else 176,q,c,18,w=600)
for x,y,q,c in [(172,90,'B',teal),(454,90,'B',teal),(454,168,'A',orange),(735,90,'B',teal)]:
 r(x-48,y-22,96,44,white,9,c,2);t(x,y+7,q,c,22,w=650)
for x in (172,735):
 arrow(x,115,x,228,mute,2,'5 5')
arrow(453,193,453,228,mute,2,'5 5')
p('M 423 113 L 392 139 V 209 L 414 229',mute,2,'5 5')
arrow(402,219,414,229,mute,2)
t(21,96,'道路',navy,19,'start',650)
t(21,258,'定位',navy,19,'start',650)
t(188,200,'发射',mute,16,'start')
t(490,216,'发射',mute,16,'start')
t(754,200,'发射',mute,16,'start')
for x,desc in [(172,'距 B 1 米'),(454,'距 B 8 米，距 A 4 米'),(735,'距 B 1 米')]:
 r(x-110,232,220,45,'#e1ebf0',7);t(x,261,desc,ink,18,w=550)
finish(30)

# All probability intervals come from fresh synthetic samples.
import os,sys,json,subprocess
repo=Path(__file__).resolve().parents[2]
records=json.loads(subprocess.check_output([sys.executable,'examples/intervals.py'],cwd=repo,env=dict(os.environ,PYTHONPATH=str(repo/'src'))))
begin(301)
for n,ca,cp,wa,wp in [(20,357,360,.499,.422),(80,379,372,.307,.182),(320,363,379,.160,.082)]:
 stats=records[str(n)]
 for key,count,width in [('a',ca,wa),('phi',cp,wp)]:
  assert stats[key]['covered']==count and round(stats[key]['width'],3)==width
t(450,30,'每组观测 80 个周期　·　到达概率的 90% 可信区间',ink,20,w=600)
for q in (0,.25,.50,.75,1):
 x=60+780*q
 l(x,43,x,262,teal if q==.5 else road,1.8)
 t(x,286,f'{q:g}',mute,16)
for i,(lo,hi) in enumerate(records['80']['a']['intervals'][:30]):
 y=49+i*7.1
 l(60+780*lo,y,60+780*hi,y,blue if lo<=.5<=hi else orange,3.1)
finish(28)
begin(398)
t(211,32,'路网覆盖',navy,21,w=650)
t(664,32,'进口道的时空轨迹',navy,21,w=650)
l(413,20,413,374,road,2)
for x in (66,192,337):
 l(x,63,x,308,'#d6e2ea',20)
for y in (85,180,278):
 l(32,y,380,y,'#d6e2ea',20)
for x,y in ((133,85),(282,180),(112,278)):
 r(x-3,y-13,6,26,teal,1)
p('M 31 176 H 188 V 81 H 352',blue,4)
p('M 70 302 V 282 H 342 V 119',orange,4)
for x,y in [(45,176),(121,176),(188,141),(213,81),(317,81)]:dot(x,y,blue,5)
for x,y in [(70,298),(123,282),(238,282),(342,249),(342,153)]:dot(x,y,orange,5)
car(270,81,blue,33);car(180,282,orange,33);car(250,181,'#91abbc',33)
t(208,350,'短竖线　固定检测器',teal,17,w=600)
t(208,377,'圆点　车辆的沿途定位',blue,17,w=600)
x=lambda s:485+21*s
y=lambda d:301-6*d
for d in (0,7.5,15,22.5,30):
 l(x(0),y(d),x(18),y(d),road,1.3)
 t(475,y(d)+6,d,mute,15,'end')
t(435,75,'上游距离（米）',mute,16,'start')
t(x(11)+9,99,'同一时刻',orange,16,'start',600)
# The crossing detector is upstream of each waiting position.
for i,(a,k,b) in enumerate([(2,1,10),(6,2,12),(10,3,14),(18,0,18)]):
 pos=lambda s,n:(x(s-.5*n),y(7.5*n))
 pts=[pos(a,4),pos(a,k),pos(b,k),pos(b,0)]
 p('M'+' L'.join(f'{u} {v}' for u,v in pts),blue if i==2 else '#91abbc',4)
 if i==2:
  for xx,yy in pts:dot(xx,yy,blue,5)
 dot(x(a-1.75),y(26.25),teal,5)
l(x(0),y(26.25),x(18),y(26.25),teal,2,'5 4')
t(855,135,'固定断面',teal,16,'end',650)
l(x(11),106,x(11),301,orange,2,'5 4')
for d in (15,22.5):dot(x(11),y(d),orange,6)
l(x(0),306,x(8),306,'#c04a48',5);l(x(8),306,x(18),306,teal,5)
for n in (0,4,8,11,14,18):t(x(n),334,n,orange if n==11 else mute,16)
t(679,373,'物理时刻（秒）',mute,17)
finish(29)

# A single coordinate search with five offsets held fixed.
query="""const m=require('./interactive/arterial')();
const plot=Array.from({length:45},(_,i)=>{
 const o=m.base.slice();o[2]=i;
 const v=m.forecast(o,false);return [i*2,v.delay,v.paths[1].delay,v.paths[0].delay];
});
const plans=[m.base,m.maxBand(),m.maxBand(0),m.improve(m.base)];
console.log(JSON.stringify([plot,plans.map(o=>[o.map(t=>t*2),m.forecast(o,false).delay,m.replay(o,0,false).delay])]))"""
points,plans=json.loads(subprocess.check_output(['node','-e',query],cwd=repo))
assert min(points,key=lambda row:row[1])[0]==28
assert [(round(a,1),round(b,1)) for o,a,b in plans]==[(95.0,96.8),(79.2,81.3),(94.3,95.6),(49.7,54.1)]
begin(304)
t(22,30,'车均延误（秒/辆）',ink,18,'start',600)
for x,cc,desc in [(334,blue,'北向'),(470,orange,'南向'),(606,teal,'双向加权平均')]:
 l(x,24,x+38,24,cc,4)
 t(x+48,30,desc,ink,18,'start')
X=lambda x:70+x*9
Y=lambda q:242-q
for j in range(0,181,45):
 l(70,Y(j),862,Y(j),road,1.4)
 t(56,Y(j)+6,j,mute,16,'end')
for j in [0,10,20,30,40,50,60,70,80,88]:
 t(X(j),265,j,mute,16)
for j,cc in [(50,mute),(28,teal)]:
 l(X(j),Y(180),X(j),Y(0),cc,1.8,'5 5')
for j,cc in [(2,blue),(3,orange),(1,teal)]:
 p('M'+' L'.join(f'{X(row[0])} {Y(row[j]):.2f}' for row in points),cc,4 if j==1 else 3)
for j,cc in [(50,mute),(28,teal)]:
 dot(X(j),Y(points[j//2][1]),cc,6)
t(309,116,'28 秒 · 最低',teal,17,'end',650)
t(529,54,'50 秒 · 原方案',ink,17,'start')
t(455,294,'C 路口开绿时刻（秒）',ink,17)
finish(31)


# Follow the identical trip. Fix 7 establishes direction beyond the stop line.
begin(471)
t(24,32,'西进口直行　·　沿主路投影',navy,21,'start',650)
t(869,32,'距停止线（米）',mute,17,'end')
l(86,91,867,91,road,37)
arrow(94,91,858,91,teal,3)
l(east(stopline),68,east(stopline),114,ink,4)
for j,(_,e,_) in enumerate(fixes,1):
 if j==5:continue
 x=east(e)
 if j==4:
  r(x-27,78,54,26,orange,13,white,2);t(x,97,'4, 5',white,16,w=650)
 else:pin(x,91,j,blue if j<7 else mute)
 t(x,140,f'{stopline-e:g}' if j!=7 else '已过线',mute,17)
l(24,160,876,160,road)
t(24,194,'西进口时空轨迹',navy,21,'start',650)
t(869,194,'横轴为时刻（秒）',mute,17,'end')
def xy1(a,x):return 110+61*(a-2.5),412-1.57*x
for x in (0,22.5,52.5,82.5,112.5):
 l(*xy1(2.5,x),*xy1(14,x),road,1.5);t(94,xy1(2.5,x)[1]+6,x,mute,17,'end')
for j,(s,e,n) in enumerate(fixes[:6],1):
 x,y=xy1(s,stopline-e)
 l(x,y,x,426,road,1.3,'4 5');t(x,450,f'{s:g}',mute,17)
 if j>1:l(*prev,x,y,teal if j==5 else blue,4)
 prev=x,y
for j,(s,e,n) in enumerate(fixes[:6],1):
 x,y=xy1(s,stopline-e)
 dot(x,y,white,8);dot(x,y,orange if j in [4,5] else blue,6)
 t(x+17,y-9,j,ink,17,w=650)
t(596,353,'停车 4 秒',teal,18,w=650)
t(613,254,'距停止线 22.5 米',ink,18,w=600)
p('M 612 266 V 316',teal,1.7,'4 4')
arrow(612,316,612,330,teal,1.7)
l(*xy1(2.5,0),*xy1(8,0),'#c04a48',5)
l(*xy1(8,0),*xy1(14,0),teal,5)
t(xy1(8,0)[0]-6,400,'8 秒开绿',teal,15,'end',600)
finish(32)

begin(450)
traces=[([(4,30),(5,15),(11,15),(12,0)],blue), ([(8,30),(8.5,22.5),(12.5,22.5),(14,0)],orange), ([(16,30),(18,0)],teal)]
for mode in (0,1):
 y=168+223*mode
 dx=12.6*(3 if mode else 1)
 t(26,y-133,('连续物理时刻' if not mode else '周期内时刻')+'（秒）',navy,21,'start',650)
 t(846,y-133,'纵轴为距停止线的距离（米）',mute,17,'end')
 for dist in (0,7.5,15,22.5,30):
  l(78,y-3.55*dist,834,y-3.55*dist,road,1.3)
  t(66,y-3.55*dist+5,dist,mute,16,'end')
 for i in range(0,21 if mode else 61,4 if mode else 10):
  x=78+dx*i
  l(x,y-106,x,y,road,1)
  t(x,y+32,i,mute,17)
 for i,(tr,c) in enumerate(traces):
  x=78+(0 if mode else 20*i*dx)
  if not mode or i==0:
   l(x,y+9,x+8*dx,y+9,'#c04a48',5)
   l(x+8*dx,y+9,x+20*dx,y+9,teal,5)
  if not mode and i:l(x,y-108,x,y,mute,1.7,'4 5')
  pts=[(x+dx*a,y-dist*3.55) for a,dist in tr]
  p('M'+' L'.join(f'{a} {b}' for a,b in pts),c,4)
  for a,b in pts:dot(a,b,c,4)
l(25,220,875,220,road,1.3)
finish(33)

# Positions from the seven-fix example, augmented by samples during the stop.
def wave_figure(en):
 if not en:
  begin(406)
  x=lambda a:80+(a-3)*57
  y=lambda d:327-7.5*d
  t(24,28,'距停止线（米）',navy,18,'start',650)
  for d in (0,7.5,15,22.5,30,37.5):
   l(x(3),y(d),x(17),y(d),road,1.3)
   t(66,y(d)+6,d,mute,17,'end')
  for a in (4,6,8,10,12,14,16):
   l(x(a),46,x(a),327,road,1)
   t(x(a),358,a,teal if a==8 else mute,17)
  for d,stop,resume in [(7.5,1.5,9.5),(15,5,11),(30,10,14),(22.5,8.5,12.5)]:
   a=max(3,stop-(37.5-d)/15)
   pts=[(a,d+max(0,stop-a)*15),(max(a,stop),d),(resume,d),(resume+d/15,0)]
   c=blue if d==22.5 else '#adbec9'
   p('M'+' L'.join(f'{x(u)} {y(v)}' for u,v in pts),c,4 if c==blue else 3)
   if d==22.5:
    l(x(stop),y(d),x(resume),y(d),orange,5)
    for u in (stop,resume):dot(x(u),y(d),orange,6)
    for u,e in [(9,-.1),(9.5,.2),(10,-.3),(10.5,.1),(11,0),(11.5,-.2),(12,.2)]:dot(x(u),y(d+e),orange,3)
  l(x(8),327,x(15.5),y(37.5),teal,2.7,'7 6')
  for d in (0,7.5,15,22.5,30):dot(x(8+d/5),y(d),teal,5)
  t(x(8.5)-9,y(22.5)-14,'停车 8.5 秒',orange,17,'end',650)
  t(x(12.5)+15,y(22.5)+1,'起步 12.5 秒',teal,17,'start',650)
  t(x(7.85),312,'开绿 8 秒',teal,17,'end',650)
  t(x(13.8),66,'启动波',teal,17,'end',650)
  l(x(3),332,x(8),332,'#c04a48',5);l(x(8),332,x(17),332,teal,5)
  t(461,391,'物理时刻（秒）',mute,17)
  finish(34)
  return
 def tr(zh,other): return other if en else zh
 begin(426)
 x=lambda u:72+54*u
 y=lambda d:348-2.4*d
 t(22,26,tr('距停止线（米）','Distance to stop line (m)'),navy,17,'start',650)
 for d in (0,22.5,52.5,82.5,112.5):
  l(72,y(d),882,y(d),road,1.2)
  t(61,y(d)+6,d,mute,16,'end')
 for u in (0,2,4,6,8,10,12,14):
  l(x(u),49,x(u),348,road,1)
  t(x(u),383,u,teal if u==8 else mute,17)
 t(879,408,tr('时刻（秒）','Time (s)'),ink,17,'end')
 d0=22.5
 l(72,355,x(8),355,'#c04a48',5)
 l(x(8),355,x(15),355,teal,5)
 l(x(8.5),y(d0),x(8.5),348,orange,1.3,'4 5')
 l(x(12.5),y(d0),x(12.5),348,orange,1.3,'4 5')
 pts=[(2.5,112.5),(4.5,82.5),(6.5,52.5),(8.5,22.5),(12.5,22.5),(14,0)]
 p('M'+' L'.join(f'{x(a)} {y(b)}' for a,b in pts),blue,4)
 l(x(8.5),y(d0),x(12.5),y(d0),orange,4)
 for a,dst in pts:dot(x(a),y(dst),orange if dst==d0 else blue,5)
 for u,e in [(9,-.1),(9.5,.2),(10,-.3),(10.5,.1),(11,0),(11.5,-.2),(12,.2)]:dot(x(u),y(d0+e),orange,3)
 arrow(x(12.5),y(d0),x(8),348,teal,3,'7 5',13)
 dot(x(8),348,teal,6)
 t(x(8)-14,334,tr('开绿估计 8 s','Green estimate 8 s'),teal,17,'end',650)
 t(x(8.5)-69,279,tr('停车 8.5 s','Stop 8.5 s'),orange,17,'end',600)
 t(x(12.5),270,tr('起步 12.5 s','Restart 12.5 s'),orange,17,'middle',600)
 t(x(10.5),250,tr('静止段','Dwell'),mute,16)
 l(x(10.5),256,x(10.5),286,mute,1.3)
 r(482,51,382,153,white,8,road)
 t(505,81,tr('沿启动波回推至停止线','Back-project the release wave'),navy,19,'start',650)
 t(505,116,tr('停车位置　22.5 m','Stop position   22.5 m'),ink,17,'start')
 t(505,148,tr('传播时间　22.5 m ÷ 5 m/s = 4.5 s','Travel time   22.5 m ÷ 5 m/s = 4.5 s'),ink,17,'start')
 t(505,181,tr('开绿时刻　12.5 s − 4.5 s = 8 s','Green start   12.5 s − 4.5 s = 8 s'),teal,18,'start',600)
 t(107,412,tr('灯带仅用于核对，估计只使用车辆轨迹。','Signal colors are shown for validation only.'),mute,16,'start')
 finish(35 if en else 34)
wave_figure(False)
wave_figure(True)

begin(333)
for x,label in [(201,'三角形基本图'),(669,'绿灯开启与车队释放')]:t(x,30,label,navy,21,w=650)
l(430,26,430,308,road)
arrow(61,266,61,63,ink,2);arrow(61,266,395,266,ink,2)
t(42,66,'q',ink,20);t(399,291,'ρ',ink,20)
p('M 61 266 L 140 108',blue,4);p('M 140 108 L 377 266',teal,4)
dot(140,108,blue,6);dot(377,266,teal,6)
t(140,87,'容量',blue,17,w=600);t(315,291,'阻塞密度',teal,17,w=600)
t(141,214,'自由流支',blue,16);t(305,166,'拥堵支',teal,17)
t(309,188,'斜率 −w',teal,16)
x=lambda a:490+(a-6)*36
y=lambda d:266-5*d
for d in (0,7.5,15,22.5,30,37.5):
 l(490,y(d),865,y(d),road,1.3)
 t(481,y(d)+6,d,mute,14,'end')
t(482,61,'距停止线（米）',ink,16,'start')
for n in range(1,5):
 d=7.5*n
 p(f'M 490 {y(d)} H {x(8+d/5)} L {x(8+2*n)} 266',blue,3.5)
 dot(x(8+d/5),y(d),teal,5)
l(x(8),266,x(15.5),y(37.5),teal,2.7,'6 5')
l(490,271,x(8),271,'#bd4646',5);l(x(8),271,x(16),271,teal,5)
for n in range(6,17,2):t(x(n),295,n,mute,15)
t(676,321,'物理时刻（秒）',ink,16)
t(702,86,'启动波',teal,16,w=600)
finish(36)
