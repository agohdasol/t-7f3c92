const fs=require('fs'),vm=require('vm'),src='tools/table-r4-source/',root=fs.existsSync('publish/index.html')?'publish/':'',assets=root+'assets/',old=assets+'2026-12-13-table-ui-r3/',rev='2026-12-14-table-ui-r4',out=assets+rev+'/';
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'),part=p=>read(src+p);
require('./build-table-r4-bridge.cjs');
fs.mkdirSync(out,{recursive:true});
const raw=read(assets+rev+'-safe/table-ui.js');
let lib=raw.slice(0,raw.indexOf('function createTableShell(')),app=read('tools/table-r3-source/app.js'),end=raw.slice(raw.lastIndexOf('const shellStyle=document.createElement'));
lib=lib.replaceAll('2026-12-13-table-ui-r3',rev).replace(/2026-12-13-([a-z]+)-table-r2/g,'2026-12-14-$1-table-r4')
 .replace("const decorate=['redcathedral','whitecastle','teotihuacan','kanban','galacticcruise','stupormundi','hellas']","const decorate=[]")
 .replace(/^function r3SvgIcon.*$/m,"function r3SvgIcon(){return ''}")
 .replace(/^function r3Icon.*$/m,"function r3Icon(){return ''}")
 .replace('function twentyText(ctx,value,depth=0){', "function twentyText(ctx,value,depth=0){if(ctx.profile.id==='whitecastle'&&Array.isArray(value)&&value.flat().every(x=>x?.op))return ctx.B.native('describeEffects',value.flat())||'';if(ctx.profile.id==='teotihuacan'&&value?.id&&/^p[0-9]/.test(value.id))return '피라미드 타일';")
 .replace("if(points.length)art+=","if(points.length&&(key===ctx.selected||row.sectors?.some(k=>'sector:'+k===ctx.selected)))art+=")
 .replace(/  for\(let n=0;n<16;n\+\+\)\{const x=w\*\(\.1\+.*\n/,'\n')
 .replace('const positions=[[.21,.76],[.42,.61],[.62,.43],[.78,.24]]','const positions=ctx.mobile?[[.25,.66],[.75,.66],[.25,.30],[.75,.30]]:[[.21,.76],[.42,.61],[.62,.43],[.78,.24]]')
 .replace('const bw=ctx.mobile?102:148,bh=ctx.mobile?82:100','const bw=ctx.mobile?mapW*.47:166,bh=ctx.mobile?112:108')
 .replace("demand.map(id=>(D.typeById[id]?.nameKo||id).slice(0,1)).join(' · ')","demand.map(id=>D.typeById[id]?.nameKo||id).join(' ')")
 .replace('europe:[.48,.23],mena:[.52,.41],africa:[.48,.66],central:[.67,.26],south:[.67,.57],pacific:[.84,.48]','europe:[.39,.16],mena:[.41,.43],africa:[.36,.72],central:[.67,.19],south:[.65,.67],pacific:[.84,.43]')
 .replace('viewBox="0 0 24 24"', 'width="18" height="18" viewBox="0 0 24 24"')
 .replace("'●'+(tile.moons.length>1?tile.moons.length:'')","'위성 '+tile.moons.length")

 .replace("starW=ctx.mobile?80:138,starH=ctx.mobile?68:84","starW=ctx.mobile?Math.floor((w-24)/3):145,starH=ctx.mobile?72:84")
 .replace("x=cx+Math.sin(a)*rx,y=cy-Math.cos(a)*ry,key='star:'","x=ctx.mobile?[cx,w-starW/2-5,w-starW/2-5,w-starW/2-5,cx,starW/2+5,starW/2+5,starW/2+5][k]:cx+Math.sin(a)*rx,y=ctx.mobile?[62,62,cy,h-130,h-130,h-130,cy,62][k]:cy-Math.cos(a)*ry,key='star:'")
 .replace("orbit=Math.min(w*.235,h*.28)","orbit=Math.min(w*.255,h*.29)")
 .replace(/   stars\+=C.hit\(key,name\+.*\n/,()=>part('star.inc')+'\n')
 .replace("'1위 '+(leader","'우세 '+(leader")
 .replace("'<\/p><p>1위 '","'<\/p><p>우세 '")
 .replace(/if\(game==='whitecastle'\)\{for\(const m of ctx.models.*?(?=if\(game==='tkid')/,'')
 .replace("+(n>1?C.text(bx+19,y+5,n):'')","+(n>1?C.text(bx+19,y+5,'×'+n):'')")
 .replace("inner+=C.text(x-r*.54,y+r*.15,'위성 '+tile.moons.length","inner+=C.text(x,y+r*.42,'위성 '+tile.moons.length")
 .replace('藍 신호','파랑 신호');
app=app.replace(/^  const theme=doc.createElementNS.*$/m,'  mountR4();')

 .replace('mark(\'hud\');const board=',"prepareR4(ctx);mark('hud');const board=")
 .replace("const board=boardMode", "const screenH=ctx.h;if(mobile()&&win.innerHeight>win.innerWidth)ctx.h=Math.max(screenH,win.innerHeight-128-parseFloat(appRoot.style.getPropertyValue('--strip')));const board=boardMode")
 .replace("q('.six-board-supplement').innerHTML=", "ctx.h=screenH;const mainSvg=q('.six-board .six-scene');if(mainSvg&&mobile()&&view==='board')mainSvg.setAttribute('viewBox','0 0 '+ctx.w+' '+screenH);q('.six-board-supplement').innerHTML=")
 .replace("if(model.kind==='blueprint'){","if(mobile())sheet=prefs.levels?.target||'half';if(model.kind==='blueprint'){")
 .replace("const market=adapter.market(ctx);","const market=r4Market(ctx,adapter.market(ctx)||'');")
 .replace(/^   q\('\.six-sheet-body'\)\.innerHTML=.*$/m,"   drawR4(ctx,market,hand);")
 .replace('normaliseLabels();','normaliseLabels();layoutR4();')
 .replace("zoom=Math.max(zoom,mobile()?1.7:1.25);pan={x:ctx.w/2-model.x*zoom,y:ctx.h*.45-model.y*zoom}","focusR4(ctx,model)")

 .replace("function open(which){view=which;","function open(which){resetSheet(which);view=which;")
 .replace("else sheet='half';if(which==='board'","else {sheet=prefs.levels?.[which]||'full';if(mobile()){zoom=1;pan={x:0,y:0}}}if(which==='board'")
 .replace("function target(key){","function target(key){resetSheet('board');")
 .replace("function selectAction(index){","function selectAction(index){resetSheet('board');")
 .replace("if(Date.now()<suppressClick)return;","if(Date.now()<suppressClick)return;if(eventR4(b,e))return;")
 .replace("showDialog('참가한 전투 결과'","noticeR4('참가한 전투 결과'")
 .replace("showDialog('외계 생명체 발견'","noticeR4('외계 생명체 발견'")
 .replace('showDialog(report.label,','noticeR4(report.label,')
 .replace("showDialog('게임 메뉴','<div", "showDialog(profile.title+' · 게임 메뉴','<details><summary>홈 화면에 추가</summary>삼성 인터넷 메뉴에서 페이지 추가 → 홈 화면을 선택하세요. 설치 후 홈 화면 아이콘으로 실행하세요.</details><div")
 .replace(" win.SixTableShell={",()=>part('mobile.js')+'\n win.SixTableShell={')
 .replace('sheet=\'small\';if(dialog.open)',"sheet='small';view='board';category=null;if(dialog.open)");
const js=[lib,part('compare.js'),part('bundle.js'),part('board.js'),app,end].join('\n');new vm.Script(js);
fs.writeFileSync(out+'table-ui.js',js);fs.writeFileSync(out+'table-ui.css',read(old+'table-ui.css')+'\n'+part('mobile.css'));fs.copyFileSync(old+'table-icons.svg',out+'table-icons.svg');
let index=read(root+'index.html').replace(rev+'-safe/table-ui.js',rev+'/table-ui.js');if(!index.includes('manifest.webmanifest'))index=index.replace('</head>','<meta name="color-scheme" content="dark light"><meta name="theme-color" content="#132f33"><link rel="manifest" href="manifest.webmanifest"></head>');
fs.writeFileSync(root+'index.html',index);
