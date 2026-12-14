// UI patches for the two native mobile boards. Match the pinned sources at build time.
module.exports=function pilots(id,info,replace){
 if(!['seti','shackleton'].includes(id))return;
 const ctx={window:{SOLO_GAMES:{},location:{search:''}},URLSearchParams};
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require('./games.json')[id].source,'utf8'),ctx);
 let doc=ctx.window.SOLO_GAMES[id];
 for(const [a,b]of info.replace||[])doc=doc.replace(a,()=>b);
 function patch(from,to){
   const match=typeof from==='string'?from:doc.match(from)?.[0];
   if(!match||!doc.includes(match))throw Error('UI marker missing '+from);
   const value=typeof to==='function'?to(match):to;
   replace(match,value);doc=doc.replace(match,()=>value);
 }
 if(id==='shackleton'){
   patch(/<nav id="views">[\s\S]*?<\/nav>/,'<nav id="views"><button data-view="crater">행동</button><button data-view="corporations">기업</button><button data-view="projects">프로젝트</button></nav>');
   patch("unit<.7)","unit<.76)");
   patch('return{base,gatewayStatus,','return{base,gatewayCounts,gatewayStatus,');
   patch('+boardUI.gatewayStatus()+','+');
   patch(/\$\('views'\).insertAdjacentHTML\('beforeend','<button id="moon-key".*?;/,`const moonKey=document.createElement('button');moonKey.id='moon-key';moonKey.textContent='?';moonKey.setAttribute('aria-label','크레이터 범례');`);
   patch("$('moon-key').onclick","moonKey.onclick");
   patch(/const reset=\$\('moon-fit'\).*?\n/,'');
   patch(/if\(actions\|\|legend\)\{[\s\S]*?\$\('moon-fit'\).onclick=fit;/,`
      surface.append(moonKey);
      surface.insertAdjacentHTML('beforeend','<button id="moon-gateway" aria-label="루나 게이트웨이 현황"><span>게이트웨이</span>'+boardUI.gatewayCounts()+'</button><button id="moon-actions">명령 행동</button>');
      $('moon-gateway').onclick=()=>{
        if(panel.open)closePanel();
        commands=false;hideDrawer();content.innerHTML=boardUI.gatewayStatus();showDrawer('게이트웨이');
      };
      $('moon-actions').onclick=()=>{
        if(panel.open)closePanel();
        if(!actions){
          commands=false;hideDrawer();
          content.innerHTML='<p>지금은 명령 행동을 할 수 없습니다. '+esc($('prompt').textContent||phaseText())+'</p>';
          showDrawer('명령 행동');return;
        }
        view='crater';commands=!commands;render();
      };
      if(!actions)commands=false;`);
   patch("if(!narrow.matches){$('moon-fit')?.remove();","if(!narrow.matches){");
   patch('function focus(e){\n      const svg=e.target.closest(\'.crater-svg\');',`let lastTap,delay,replay=false;
    function focus(e){
      if(replay)return;
      const svg=e.target.closest('.crater-svg');`);
   patch("if(svg.dataset.detail==='true'){\n        if(e.target.closest",`if(e.type==='click'&&e.detail!==0){
        const now=Date.now();
        if(lastTap&&now-lastTap.time<300&&Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<32){
          e.stopImmediatePropagation();e.preventDefault();clearTimeout(delay);lastTap=null;fit();return;
        }
        lastTap={time:now,x:e.clientX,y:e.clientY};
        if(svg.dataset.detail==='true'){
          e.stopImmediatePropagation();e.preventDefault();clearTimeout(delay);
          const target=e.target;
          delay=setTimeout(()=>{
            if(!target.isConnected||Date.now()<suppress)return;
            replay=true;try{target.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:e.clientX,clientY:e.clientY}))}finally{replay=false}
          },305);return;
        }
      }
      if(svg.dataset.detail==='true'){
        if(e.target.closest`);
   patch('손가락으로 판을 옮기거나 두 손가락으로 확대할 수 있습니다.', '두 손가락으로 확대하고 밀어서 이동합니다. 두 번 탭하면 전체가 보입니다. 바깥 숫자는 다른 기지 하나당 내는 크레딧입니다.');
   return;
 }
 // Share the physical disc renderer with the orbit preview. Main-map paths remain hit targets.
 patch('function shape(s,d){','function shape(s,d,visibleOnly=false){');
 patch("if(c.type==='NULL')continue;const pos=point(18+r*36,a);","if(c.type==='NULL'||visibleOnly&&E().cell(s,r,a).disc!==d)continue;const pos=point(18+r*36,a);");
 patch("if(c.planet)html+='<circle cx=", "if(c.planet)html+='<circle class=\"disc-planet\" cx=");
 patch("const grip=$('v-sheet-handle');",`$('v-map-viewport').insertAdjacentHTML('afterend','<div id="v-disc-key">'+root.SetiSolar.legend()+'</div>');
    const grip=$('v-sheet-handle');`);
 patch("let cells='',objects='',stars='',probes='';",`const discs='<g class="disc-art" pointer-events="none" transform="translate(380 380) scale(1.19444444) translate(-230 -230)">'+[4,3,2,1].map(d=>root.SetiSolar.shape(st,d,true)).join('')+'</g>';
  let cells='',objects='',stars='',probes='';`);
 patch("wedge(48+(r-1)*43,48+r*43,a)+'\" style=\"fill:'+root.SetiSolar.fills[c.disc]+'", "wedge(r*43,(r+1)*43,a)+'\" style=\"fill:transparent");
 patch("'+cells+'<circle cx=\"380\" cy=\"380\" r=\"8\"", "'+discs+cells+'<circle cx=\"380\" cy=\"380\" r=\"8\"");
 patch(/else if\(c.type!=='EMPTY'\)objects\+=.*?\n/,'\n');
 patch("svg.dataset.zoom=scale;",`svg.dataset.zoom=scale;
    const key=$('v-disc-key');
    if(key){key.style.top=(port.offsetTop+port.clientHeight-22)+'px';key.hidden=detail}
    svg.querySelectorAll('.disc-art .terrain-glyph').forEach(t=>t.style.setProperty('font-size',Math.max(12,12.4/scale/1.194)+'px','important'));
    svg.querySelectorAll('.disc-art .disc-planet').forEach(t=>t.setAttribute('r',Math.min(font*.49,14)));
    `);
 patch("const w=k===2||k===6?152:212,h=detail?118:106;",`const cropped=port.clientHeight<260&&!detail;
      const w=cropped?50/scale:k===2||k===6?152:212,h=cropped?44/scale:detail?118:106;
      if(cropped){
        const left=k>=4;
        pt.x=380+(left?-1:1)*(port.clientWidth/2-32)/scale;
        pt.y=380+((left?7-k:k)-1.5)*44/scale;
      }`);
 patch('if(font>30){const hh=',`if(cropped){text(g,pt.x,pt.y+font*.32,(k+1)+'구역');return}
      if(font>30){const hh=`);
 patch('pt.y-22,(k+1)', 'pt.y-font*1.03,(k+1)');
 patch("pt.y+33,'남은 신호 '","pt.y+(detail?33:font*1.62),'남은 신호 '");
 patch("String(k+1));return}const heading","String(k+1)+'구역');return}const heading");
 patch("(k+1)+' '+D.starName(star.name)","(k+1)+'구역 '+D.starName(star.name)");
 patch(/if\(heading.getComputedTextLength\(\)>w-6\)\{heading.textContent=.*?\n.*?\n      else if\(font<25\)\{/,`if(heading.getComputedTextLength()>w-6){
        heading.textContent=(k+1)+'구역';
        const line=text(g,pt.x,pt.y+font*.32,D.starName(star.name));
        if(line.getComputedTextLength()>w-6){line.setAttribute('textLength',w-6);line.setAttribute('lengthAdjust','spacingAndGlyphs')}
      }else if(font<25){`);
 patch("const planets=[],boxes=[];",`const planets=[],boxes=[];
    function box(n){
      const r=n.getBoundingClientRect(),v=svg.getBoundingClientRect();
      return {x:(r.left-v.left)/scale,y:(r.top-v.top)/scale,width:r.width/scale,height:r.height/scale};
    }
    for(const t of svg.querySelectorAll('.terrain-glyph,.disc-planet,.v-star rect')){
      if(t.matches('.terrain-glyph')){
        t.removeAttribute('transform');
        const r=box(t),cx=r.x+r.width/2,cy=r.y+r.height/2;
        const at=placeLabel(cx,cy,r.width,r.height,0);
        t.setAttribute('transform','translate('+((at.x-cx)/1.19444)+' '+((at.y-cy)/1.19444)+')');continue;
      }
      const b=box(t);planets.push({x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height});
    }
    function placeLabel(x,y,w,h,offset){
      let best,score=Infinity;
      for(let r=offset;r<=315;r+=5)for(let a=0;a<16;a++){
        const u=x+Math.sin(a*Math.PI/8)*r,v=y-Math.cos(a*Math.PI/8)*r;
        if(u<w/2||u>760-w/2||v<h/2||v>760-h/2||!detail&&Math.abs(v-380)+h/2>port.clientHeight/scale/2||planets.some(p=>Math.abs(u-p.x)<(w+p.w)/2+2&&Math.abs(v-p.y)<(h+p.h)/2+2))continue;
        const points=r+Math.min(a,16-a)*1.5;
        if(points<score){best={x:u,y:v,w,h};score=points}
        if(r>score+10){planets.push(best);return best}
      }
      best=best||{x,y,w,h};planets.push(best);return best;
    }`);
 patch(/let ox=0,oy=0;[\s\S]*?g.setAttribute\('transform','translate\('\+ox\+' '\+oy\+'\)'\);/,`const at=placeLabel(x,y,width,height,12);
      const ox=at.x-x,oy=at.y-y;
      set(hit,{x:x-30-ox,y:y-22-oy});
      g.setAttribute('transform','translate('+ox+' '+oy+')');
      const pieces=[...(b?.orbiters||[]).map(owner=>({owner,orbit:true})),...(b?.landers||[])];
      pieces.forEach(({owner,orbit},i)=>{
        const mark=document.createElementNS(svg.namespaceURI,orbit?'circle':'rect');
        const u=x+(i-(pieces.length-1)/2)*font*.45,v=y+height/2;
        set(mark,orbit?{cx:u,cy:v,r:font*.2}:{x:u-font*.2,y:v-font*.2,width:font*.4,height:font*.4});
        set(mark,{fill:s().players[owner]?.color||'#fff',stroke:'#fff','stroke-width':1});g.append(mark);
      });`);
 patch(/set\(c,\{r:Math.min\(8,font.*?\n.*?keep\(n,false\)\}/,`const cx=+c.getAttribute('cx'),cy=+c.getAttribute('cy'),at=placeLabel(cx,cy,font*1.3,font*1.3,0);
      const ox=at.x-cx,oy=at.y-cy;
      g.setAttribute('transform','translate('+ox+' '+oy+')');
      set(c,{r:font*.66,stroke:'#fff','stroke-width':1.5});n.textContent=String(+g.dataset.owner+1);
      set(n,{x:cx,y:cy+font*.33});n.style.cssText='font-size:'+font+'px!important;fill:white;stroke:#172639;stroke-width:2;paint-order:stroke';
      const hit=g.querySelector('.v-probe-hit');set(hit,{cx:cx-ox,cy:cy-oy});`);
 // The discard descriptions and immediate action dispatch also apply to the wide UI.
 info.sharedFrom=info.replace.length;
 patch("const button=a=>'<button class=\"v-choice\"",`const actionText=root.setiChoiceText=${actionText.toString()};
 const button=a=>'<button class="v-choice"`);
 patch("><b>'+esc(a.label)+'</b>'+(a.detail?", "><b>'+esc(actionText(a)).replace(/^(공개 카드 버리기|카드 버리기)/,'<span class=\"discard-label\">$1</span>')+'</b>'+(a.detail&&!actionText(a).includes(a.detail)?");
 patch(/if\(preview\)\{const legal=acts\(\).*?\n/,`if(preview?.payments)return html+'<article class="v-preview"><h3>이동 비용 선택</h3><p>'+esc(preview.detail)+'</p>'+preview.payments.map(a=>'<button data-v-payment="'+esc(a.id)+'">'+esc(a.type==='energy-move'?'에너지 '+preview.cost+' 지불':actionText(a))+'</button>').join('')+'</article>';\n`);
 patch(/function chooseAction\(a\).*?\n/,`function chooseAction(a){if(!a||!can())return;B.dismiss();preview=null;B.execute(a)}
 root.setiChooseAction=chooseAction;
 function payRoute(id){
   if(!preview?.payments.some(a=>a.id===id)||!can())return;
   route={steps:[...preview.steps],payment:id,started:false};preview=null;advanceRoute();
 }
`);
 patch(/if\(window.innerWidth<1280\)\{zoom=Math.min\(4,Math.max\(zoom,760\/Math.min.*?\}render\(\);\}/,`if(window.innerWidth<1280){
    focusBoard();const pt=point(27+b.ring*43,b.sector);centerMap(pt.x,pt.y);
   }render();}`);
 patch("detail:details};tab='actions';","detail:details};if(payments.length===1)return payRoute(payments[0].id);tab='actions';");
 patch(/if\(el.hasAttribute\('data-v-confirm'\)\).*?\n.*?\n.*?\n/,`if(d.vPayment)payRoute(d.vPayment);\n`);
};
function actionText(a){
 const reward=(a.detail||'').replace(/^카드를 버리고 /,'').replace(/(명성|에너지|크레딧|신호)(\d)/g,'$1 $2');
 if(a.type==='exchange'&&a.args.from==='card')return '손패 2장 버리기 → '+a.label.split('→').pop().trim().replace(/(\D)(\d)/,'$1 $2');
 if(['scan-row','scan-token','display-signal'].includes(a.type))return '공개 카드 버리기 · '+a.label+' → '+reward;
 if(['corner','hand-signal','scan-hand','discard-hand'].includes(a.type))return '카드 버리기 · '+a.label+(a.type!=='discard-hand'?' → '+reward:'');
 return a.label;
}
