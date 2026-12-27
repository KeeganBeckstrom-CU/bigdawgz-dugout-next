"""Checks the training program page and its hand-off to the coach calendar. Serve test/ on 8765 first: python3 tools/program_ui_check.py"""
import json
from playwright.sync_api import sync_playwright
B='http://localhost:8765/';ok=bad=0
def t(n,c,x=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1;print('FAIL',n,x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w in (320,390,768,1440):
        c=b.new_context(viewport={'width':w,'height':844},reduced_motion='reduce' if w==320 else 'no-preference');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type=='error' and 'net::' not in m.text and 'Failed to load' not in m.text else None)
        g.goto(B+'program/');g.wait_for_selector('.pg-big')
        ov=lambda:g.evaluate("document.documentElement.scrollWidth-innerWidth")
        click=lambda s:(g.click(s),g.wait_for_timeout(60))
        small=lambda:g.evaluate("[...document.querySelectorAll('.pg button,.pg select,.pg input,.pg summary')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height<43.5}).map(e=>e.outerHTML.slice(0,90))")
        for k in ('season','practice','homework','drills'):
            click(f'[data-pg="tab:{k}"]');t(f'{w} {k} fits',ov()<=0,ov());t(f'{w} {k} tap size',not small(),small()[:3])
        click('[data-pg="tab:practice"]')
        P=lambda:g.evaluate("(()=>{const p=PGUI.plan().practices[0];return {k:p.place.k,min:p.min,sum:p.blocks.reduce((a,b)=>a+b.min,0),kids:p.kids,ids:p.blocks.flatMap(b=>(b.dr||[]).map(d=>d.id)),missed:p.missed||[],later:p.later,rate:p.rate,skills:p.skills,skipped:p.skipped}})()")
        a=P();click('[data-pg="move"]');t(f'{w} sheet fits',ov()<=0);click('[data-pg="mvp:kind:S"]');click('[data-pg="mvm:45"]');click('[data-pg="mvgo"]');m=P()
        t(f'{w} moved',m['k']=='S' and m['min']==45 and m['sum']==45,m);t(f'{w} missed goals have a new day',all(m['later'].get(s) for s in m['missed']),m['later'])
        g.keyboard.press('Escape');t(f'{w} escape closes',g.locator('.pg-sheet').count()==0)
        g.reload();g.wait_for_selector('.pg-big');t(f'{w} change is kept after reload',P()['k']=='S');click('[data-pg="tab:practice"]');click('[data-pg="unmove"]');t(f'{w} undo gives the same practice back',P()['ids']==a['ids'])
        click('[data-pg="who"]');click('[data-pg="out:k0"]');click('[data-pg="out:k3"]');click('[data-pg="co:-1"]');click('[data-pg="co:-1"]');click('.pg-sheet .go');t(f'{w} fewer kids',P()['kids']==10);t(f'{w} catch-up shows',g.get_by_text('For kids who missed it').count()==1)
        t(f'{w} absent kids are not in the list',g.locator('[data-pg="fb:k0"]').count()==0 and g.locator('[data-pg="fb:k1"]').count()==1)
        q=P();f=q['ids'][0];click(f'[data-pg="mk:{f}:-1"]');t(f'{w} team needs more comes back',any(v==-1 for v in P()['rate'].values()) and all(P()['later'].get(s) for s,v in P()['rate'].items() if v==-1),P()['later'])
        click(f'[data-pg="mk:{f}:0"]');n=P();t(f'{w} drill taken out',n['skipped'] and n['skipped'][0] not in n['skills'] and n['later'].get(n['skipped'][0]),n);t(f'{w} shown as not done',g.locator('.pg-no').count()==1)
        click(f'[data-pg="mk:{f}:0"]');t(f'{w} put back',P()['ids']==q['ids'] and not P()['skipped'])
        click('[data-pg="fb:k1"]');click(f'[data-pg="mk:{f}:-1"]');t(f'{w} one kid does not change the team',not P()['rate'],P()['rate']);t(f'{w} feedback fits',ov()<=0 and not small(),small()[:2])
        click('[data-pg="fb:"]');t(f'{w} team view names the kid',g.locator('.pg-rate small',has_text='Blake needs more').count()==1)
        d=g.locator('.pg-bl .pg-row[data-pg*=":"]').last;d.click();g.wait_for_timeout(60);sw=g.locator('[data-pg^="swap:"]')
        if sw.count():
            n=sw.first.get_attribute('data-pg').split(':')[2];sw.first.click();g.wait_for_timeout(60);t(f'{w} swap',n in P()['ids'],n)
        else: t(f'{w} swap list',False)
        click('[data-pg="tab:homework"]');g.select_option('[data-ch=hwho]','k1');t(f'{w} kid homework has his drill',g.locator('main .pg-row em').count()>=1);click('[data-pg="hoop:k2"]');g.select_option('[data-ch=hwho]','k2');t(f'{w} lighter plan',g.locator('main .pg-card .pg-row').count()==2,g.locator('main .pg-card .pg-row').count())
        click('[data-pg="setup"]');t(f'{w} setup fits',ov()<=0);t(f'{w} setup tap size',not small(),small()[:3])
        for k in ('rough','tour','scrim','none','date'): click(f'[data-pg="kind:{k}"]');g.wait_for_timeout(250 if k=='tour' else 30);t(f'{w} {k} fits',ov()<=0)
        click('[data-pg="pedit:new"]');click('[data-pg="pk:G"]');g.fill('[data-in=pn]','<b>School</b> gym');click('[data-pg="psave"]');t(f'{w} place saved as text',g.get_by_text('<b>School</b> gym').count()>=1)
        click('[data-pg="dadd"]');click('[data-pg="xadd"]');t(f'{w} new one is ready to name',g.evaluate("document.activeElement.dataset.in")=='xn:1');g.fill('[data-in="xn:1"]','<i>Yoga</i>');t(f'{w} other practices fit',ov()<=0 and not small(),small()[:2]);click('[data-pg="kind:none"]');click('[data-pg="preset:basic"]');click('[data-pg="focus:hitting"]');g.fill('[data-in="xn:1"]','');click('[data-pg="build"]');t(f'{w} asks for a name',g.locator('.pg-stick').count()==1);g.fill('[data-in="xn:1"]','<i>Yoga</i>');click('[data-pg="build"]');g.wait_for_timeout(100);t(f'{w} extras on the plan',g.get_by_text('Speed and agility').count()>=10 and g.get_by_text('<i>Yoga</i>').count()>=10)
        z=g.evaluate("({o:PGUI.plan().open,f:PGUI.plan().focus,n:PGUI.plan().total})");t(f'{w} open plan built',z['o'] and z['f']=='hitting' and z['n']>=30,z);t(f'{w} no errors',not er,er[:3]);c.close()
    # the hand-off: load a plan into the real calendar and open a practice
    c=b.new_context(viewport={'width':390,'height':844});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(B+'app/');g.wait_for_timeout(2500)
    for f in ('program-drills','program-plan'): g.add_script_tag(url=B+f'assets/{f}.js')
    r=g.evaluate("""()=>{const L=Object.values(DR);const cfg={age:12,start:'2027-01-04',first:'2027-04-10',days:[{d:2,min:90,time:'18:00',place:'a'}],places:[{id:'a',n:'Batting cages',k:'C',cages:2,mound:1}],focus:'balanced',gear:PGD.PRESETS.team.q,home:[],coaches:3,players:Array.from({length:12},(_,i)=>({id:'k'+i}))};
      const n=L.length;PGM.toDrills().forEach(d=>{if(DR[d.id])throw 'id clash '+d.id;DR[d.id]=d});const plan=PGM.build(cfg,{},L),days=PGM.toCalendar(plan);S.cal=S.cal||{};S.cal.days=Object.assign(S.cal.days||{},days);const hw=PGM.toHomework(plan,0,false,'2027-01-04');
      const all=Object.values(days).flatMap(d=>d.blocks.flatMap(b=>[b.dr].concat(...(b.st||[]).map(s=>s.drs)))).filter(Boolean);return {n,days:Object.keys(days).length,miss:all.filter(i=>!DR[i]),hw:hw.length,hwmiss:hw.filter(h=>!DR[h.id]).length,keys:Object.keys(hw[0]||{}),first:days['2027-01-05'].blocks.map(b=>b.t)}}""")
    t('calendar: every drill opens',not r['miss'],r['miss'][:5]);t('homework rows',r['hw']>0 and not r['hwmiss'],r);print(r['days'],'practices handed to the calendar,',r['hw'],'homework rows in week 1');t('app: no errors',not er,er[:3])
    b.close()
print(ok,'passed',bad,'failed')
