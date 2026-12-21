"""Render the public reader as a self-contained HTML book."""
from pathlib import Path
import base64,html,importlib.util,json,os,re,subprocess

P=Path(__file__).resolve().parent
D=P.parent
src=D/'zh.md'
repo=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('kit',repo/'interactive/build.py')
kit=importlib.util.module_from_spec(spec)
spec.loader.exec_module(kit)
css,js=kit.assets(article=True)
import sys
raw=src.read_text()
eqs=[]
def store_eq(m):
    eqs.append([m[1] or m[2],bool(m[1])])
    return 'MATH@@'+str(len(eqs)-1)+'@@'
raw=re.sub(r'\$\$([^\n]+?)\$\$|\$([^$\n]+?)\$',store_eq,raw)
eq=json.loads(subprocess.run(['node','-e','''const k=require("./katex/katex.min.js");const a=JSON.parse(require("fs").readFileSync(0,"utf8"));process.stdout.write(JSON.stringify(a.map(([v,d])=>k.renderToString(v,{displayMode:d,throwOnError:true,output:'htmlAndMathml'}))))'''],cwd=P,text=True,input=json.dumps(eqs),stdout=subprocess.PIPE,check=True).stdout)
def font(m):
    return 'src:url(data:font/woff2;base64,'+base64.b64encode((P/'katex/fonts'/m[1]).read_bytes()).decode()+') format("woff2")'
mathcss=re.sub(r'src:url\(fonts/([^)]+\.woff2)\)[^}]+',font,(P/'katex/katex.min.css').read_text())
def fmt(s):
    s=html.escape(s.strip())
    s=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',s)
    s=re.sub(r'\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)',lambda m:'<a href="'+m[2]+'"'+(' target="_blank" rel="noreferrer"' if m[2].startswith('https') else '')+'>'+m[1]+'</a>',s)
    s=re.sub(r'MATH@@(\d+)@@',lambda m:eq[int(m[1])],s)
    if key=='refs':
        s=re.sub(r'\*([^*]+)\*',r'<em>\1</em>',s)
        s=re.sub(r'DOI: (<a href="https://doi.org/[^<]+</a>)\.',r'<span class="doi">DOI: \1.</span>',s)
    else:
        s=re.sub(r'\[(\d+)\]',r'<sup class="cite"><a href="#ref-\1">[\1]</a></sup>',s)
    return s
def figure(code,caption):
    data=base64.b64encode((P/'插图'/(code+'.svg')).read_bytes()).decode()
    return f'<figure><button class="fullimg" type="button" title="点击放大"><img src="data:image/svg+xml;base64,{data}" alt="{html.escape(caption)}"></button><figcaption>{fmt(caption)}</figcaption></figure>'
illustrations={'@map':('21','研究路径　先从停车观测估计交通状态，再用模型比较信号方案。'),
              }
def ann():
    return figure('29','合成示意。断面记录过车时刻，网联汽车记录沿途位置。')
parts={}
pages=[]
# Grouped experiments have one navigation link, sometimes covering several
# consecutive PDF sections. Check the actual headings before grouping them.
next_section={}
subviews={'delayLaw','pool','waveFD','validation','cycle','aggregate','fullCycle','dynamics','dependence','limits','residual','hmm','notation','six','pts','events','fitcurve','posterior','playback'}
chapters={}
number_pattern=r'(\d+)\.(\d+)(?:–(\d+)\.(\d+))?　'
def check_number(group, number, counts, key):
    if not number:
        raise ValueError(f'{group} {key} 缺少节号')
    chapter, first, last_chapter, last=number.groups()
    expected=counts.get(group,1)
    if (int(chapter)!=chapters[group]
            or int(first)!=expected or (last and (last_chapter!=chapter or int(last)<expected))):
        raise ValueError(f'{group} {key} 节号重复或不连续，应为第 {expected} 节')
    counts[group]=int(last or first)+1

for i,block in enumerate(raw.split('<!-- page|')[1:],1):
    meta,body=block.split(' -->',1)
    key,group,label=meta.split('|')
    if group.startswith('第'):
        chapters.setdefault(group,len(chapters)+1)
        heading=re.match(r'## '+number_pattern,body.lstrip())
        entry=re.match(number_pattern,label)
        if key not in subviews or heading or entry:
            check_number(group,heading,next_section,key)
            sec=heading[1]+'.'+heading[2]
            minor=0
            if not entry or entry.groups()[:2]!=heading.groups()[:2]:
                raise ValueError(f'{key} 目录编号和正文不一致')
        for title in re.findall(r"^### (.*)$",body,re.M):
            minor+=1
            if not title.startswith(sec+'.'+str(minor)+'　'):
                raise ValueError(f"{key} 三级标题顺序有误 {title}")
    if key not in subviews:
        parts.setdefault(group,[]).append((key,label))
    sections=[f'<section id="{key}" data-part="{group}" data-label="{label}"><header><span>网联汽车与交通信号</span><span>{group}</span></header>']
    for alias in {'coords':['single','simulation'],'limits':['vision','qcc','decision'],'likelihood':['compute'],'notation':['symbols'],'optimization':['verification'],'stationarity':['law']}.get(key,[]):
        sections.append(f'<span id="{alias}" class="anchor"></span>')
    for b in re.split(r'\n\n+',body.strip()):
        b=b.strip()
        if not b:continue
        if b.startswith('#'):
            head,body=b.split(' ',1)
            level=len(head)
            title=re.sub(r'^((?:\d+|[A-F])(?:\.\d+){1,2})　',r'<b>\1</b>',fmt(body))
            if level==1:title=title.replace('驱动的','驱动的<span class="title-line">')+'</span>'
            sections.append(f'<h{level}>{title}</h{level}>')
        elif key=='refs':
            match=re.fullmatch(r'\[(\d+)\] (.+)',b)
            assert match,b
            sections.append(f'<p class="bib" id="ref-{match[1]}"><span>[{match[1]}]</span>{fmt(match[2])}</p>')
        elif b.startswith('@lab '):sections.append('<div class="experiment" data-experiment="'+b[5:]+'"></div>')
        elif b.startswith('@fig '):sections.append(figure(*b[5:].split('|',1)))
        elif b in illustrations:sections.append(figure(*illustrations[b]))
        elif b=='@ann':sections.append(ann())
        elif b.startswith('> '):
            h,s=b[2:].split('|',1)
            sections.append(f'<aside class="read"><strong>{fmt(h)}</strong>{fmt(s)}</aside>')
        elif b.startswith('|'):
            rows=[row.strip('|').split('|') for row in b.splitlines()]
            def row(cells,tag):
                assert len(cells)==len(rows[0])
                return '<tr>'+''.join('<'+tag+'>'+fmt(z)+'</'+tag+'>' for z in cells)+'</tr>'
            sections.append('<table><thead>'+row(rows[0],'th')+'</thead><tbody>'+''.join(row(c,'td') for c in rows[1:])+'</tbody></table>')
        elif b.startswith('~'):sections.append('<p class="ref">'+fmt(b[1:])+'</p>')
        elif b.startswith('MATH@@'):sections.append(fmt(b))
        else:
            assert not b.startswith('@'),b
            sections.append('<p>'+fmt(b)+'</p>')
    pages.append('\n'.join(sections)+f'<footer><span>王兴民　·　网联汽车与交通信号</span><span>{i:02d}</span></footer></section>')
nav=''
nav_counts={}
for group,items in parts.items():
    if group.startswith('第'):
        for key,label in items:
            check_number(group,re.match(number_pattern,label),nav_counts,key)
if nav_counts!=next_section:
    raise ValueError('目录与正文章节范围不一致')
for i,(part,items) in enumerate(parts.items()):
    nav+='<details name="wr-parts"'+(' open' if i==0 else '')+'><summary>'+part+'</summary>'
    nav+=''.join(f'<a href="#{key}">{label}</a>' for key,label in items)+'</details>'
styles=mathcss+'\n'+(P/'book.css').read_text()+'\n'+css+'\n'+(P/'wiki_reader.css').read_text()
page_js=(P/'wiki_reader.js').read_text()+'\n'+js
assert '</script' not in page_js.lower()
rendered=f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<title>网联汽车数据驱动的交通建模、状态估计与信号优化</title><style>{styles}</style></head>
<body>
<div class="wr-bar"><div class="wr-tools">
  <a href="#preface" class="wr-home">ptskit</a>
  <button type="button" aria-controls="wr-outline" aria-expanded="false" id="wr-toggle">目录</button>
  <span class="wr-title">网联汽车数据驱动的交通建模、状态估计与信号优化</span>
  <a href="#six">建模</a><a href="#filter">估计</a><a href="#arterial">双向干线</a><a href="en.html" lang="en">English</a>
</div></div>
<div class="wr-layout">
<nav id="wr-outline" aria-label="文章目录">
 <div class="wr-head">文章目录<button type="button" id="wr-collapse">收起</button></div>
 {nav}
</nav>
<main>{''.join(pages)}<p class="ref"><a href="en.html">English edition</a>　·　<a href="https://github.com/xingminw-lab/ptskit">源代码</a>　·　<a href="https://github.com/xingminw-lab/ptskit/blob/main/LICENSE">学术与非商业使用免费，商用须另获书面许可</a></p></main>
</div>
<dialog id="wr-zoom"><button type="button">关闭大图</button><img alt=""></dialog>
<script>{page_js}</script>
<!-- KaTeX license
{(P/'katex/LICENSE').read_text()}
-->
</body></html>"""
path=repo/'docs/index.html'
path.parent.mkdir(exist_ok=True)
assert not re.search(r'file:/{2}|/Users/|/private/|data:video|<video|href="\.\./',rendered)
rendered='\n'.join(row.rstrip() for row in rendered.splitlines())+'\n'
path.write_text(rendered)
print(path)
print(len(pages),'sections,',len(eqs),'expressions,',len(rendered.encode()),'bytes')
