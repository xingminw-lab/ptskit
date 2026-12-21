"""Build both static editions with local resources and synthetic data."""
from pathlib import Path
import json
import re
import subprocess
import sys

here = Path(__file__).resolve().parent
root = here.parent
sys.path.insert(0, str(root / 'src'))
from ptskit.lesson import experiment_draws

def source(name):
    return (root / 'interactive' / name).read_text(encoding='utf-8')

def english():
    # Use the same model and draw functions in both editions.
    core = source('experiments.js')
    core = core[core.index("const B="):core.index("function distribution")]
    view = source('arterial-view.js')
    translation = {
        '中间滑块标出各路口的开绿时刻（秒）。上下两排可分别调整，同排南北向同步。蓝线为行驶，橙线为等待，浅绿带为连续绿波。':
            'Drag a center slider to change green onset (s) in both directions of one row. Blue shows motion, orange shows waiting, pale green shows the continuous band.',
        '双向干线配时方案对比':'Two-way coordination', '调整下排方案的路口':'Signal in lower plan',
        '下排相位差调整':'Lower plan shift', '下排方案的逐车核对':'Compare against vehicle replay',
        '双向车均延误':'Mean delay', '两行Mean delay相同。':'Equal mean delay. ',
        '下排Mean delay比上排':'Change in mean delay (lower vs. upper) ',
        '两行车均停车次数相近。':'Similar stop counts. ', '车均停车':'Change in stops ',
        '最大绿波带':'Max band', 'PTS 配时':'PTS plan', '手动调整':'Adjusted',
        '南向绿波':'Southbound wave', '北向绿波':'Northbound wave',
        '南向 F → A':'South F → A', '北向 A → F':'North A → F',
        '路口相对原方案的调整量（秒）':'shift from baseline (seconds)',
        '原方案':'Base plan',' 路口':'','信号方案':' plan','计算方式':' evaluation',
        '概率时空图':'PTS','逐车聚合图':'Replay','绿波带':'Green band',
        '干线时钟 0 至 270 秒':'0 to 270 s','上排':'Upper','下排':'Lower',
        '逐车传递 1,024 轮合成车队，双向延误为 ':'Replay over 1,024 cycles gives ',
        '。只传放行概率，得到 ':'. Marginal propagation gives ',
        '。北向 B 在第 48、50 秒接连来车的有 ':'. Consecutive northbound arrivals at B (48 and 50 s) occur in ',
        ' 轮。若两次到达独立，期望为 ':' cycles. Under independence the expectation is ',
        ' 轮。':' cycles.', ' 秒/辆，停车 ':' s/vehicle and ', ' 次/辆':' stops/veh',
        '差值按未舍入数值计算。':'Differences use unrounded values.',
        ' 在第 ':' turns green at ', ' 秒开绿。':' s. ', ' 秒':' s',' 次':' stops',
        '延误':'Delay','停车':'Stops','带宽':'Band','低 ':'−','高 ':'+','减少 ':'−','增加 ':'+',
        '。':'. ', '，':', ', '重置':'Reset', '播放':'Play'
    }
    helpers = core + 'const hooks=[];\n'
    helpers += 'function value(' + source('experiments.js').split('function value(')[1].split('function select(')[0]
    for a,b in translation.items():
        helpers=helpers.replace(a,b)
        view=view.replace(a,b)
    if re.search('[一-鿿]',view):
        raise ValueError('Untranslated corridor label: '+str(re.findall('[一-鿿]+',view)))
    modules=[helpers,source('cycle.js'),source('lesson-view.js').split('function newell(')[0],
             source('residual.js'),source('inference.js').split('function uq(')[0],
             source('point-queue.js'),source('arterial.js'),source('benchmark.js'),view]
    code='(() => {\n'+'\n'.join(modules)+'\nconst draws='+json.dumps(list(experiment_draws()))+';\n'
    code+=(here/'en.js').read_text()+'\n})();'
    assert '</script' not in code.lower()
    page=(here/'en.html').read_text().replace('/*EXPERIMENTS*/',source('experiments.css')).replace('/*CODE*/',code)
    page=page.replace('<!--STARTUP-->',(here/'layout/插图/35.svg').read_text().replace('width="900" height="426"', 'style="width:100%;height:auto" role="img" aria-label="Stop, restart and estimated start of green"'))
    (root/'docs/en.html').write_text('\n'.join(row.rstrip() for row in page.splitlines())+'\n')

if __name__=='__main__':
    for entry in ['graphs.py','build.py']:
        subprocess.run([sys.executable,'-B',here/'layout'/entry],cwd=root,check=True)
    english()
