(function(root){
  'use strict';
  // Presentation only: do not rotate game coordinates in response to board,
  // dock, browser-toolbar or keyboard height. Reconsider the layout only when
  // the viewport width changes (e.g. the user turns the device).
  function installLayout(){
    const win=window;
    let width=null,portrait=true,compactLandscape=false;
    function sync(){
      const next=win.innerWidth;
      if(width===next)return;
      width=next;
      // A narrow phone remains portrait even if its keyboard is already open.
      portrait=next<640||win.innerHeight>next;
      compactLandscape=!portrait&&win.innerHeight<=540;
    }
    win.TableMapLayout={
      portrait(){sync();return portrait;},
      compactLandscape(){sync();return compactLandscape;}
    };
  }
  const replacements={
    hellas:[['function portraitMap(){const b=$(\'board\');return b.clientHeight>b.clientWidth*1.05;}',
      'function portraitMap(){return window.TableMapLayout.portrait();}']],
    container:[['portrait=root.innerHeight>root.innerWidth,points=positions(',
      'portrait=root.TableMapLayout.portrait(),points=positions(']],
    manila:[['if(innerWidth>innerHeight&&innerHeight<=540)return landscapeBoard();',
      'if(window.TableMapLayout.compactLandscape())return landscapeBoard();']],
    deckers:[['shown=[],zoom=1,paused=false','shown=[],zoom=0,paused=false'],["const width=zoom===0?'100%':", "const width=zoom===0?Math.max(1,Math.min($('surface').clientWidth,$('surface').clientHeight*w/h))+'px':"]],
    undaunted:[['publicSeat=0,zoom=0,timer','publicSeat=0,zoom=-1,timer'],['undo=[];selected=null;zoom=0;publicSeat=0','undo=[];selected=null;zoom=-1;publicSeat=0']],
    johncompany:[["Math.round(760*zoom)","Math.round(Math.max(1,Math.min($('map-viewport').clientWidth,$('map-viewport').clientHeight*1.08))*zoom)"],["Math.max(height,w*.72)","(matchMedia('(max-width:1279px)').matches?w/1.08:Math.max(height,w*.72))"]],
    seti:[["if(el.hasAttribute('data-v-fit')){zoom=1;pan={x:0,y:0};drawMap();}",
      "if(el.hasAttribute('data-v-fit')){zoom=1;pan={x:0,y:0};if(window.innerWidth<1280){setSheet('collapsed');root.setTimeout(focusBoard,220);}drawMap();}"]]
  };
  const diagnostics=[];
  function patch(game,html){
    const edits=replacements[game];
    if(!edits||html.includes('data-stable-map-layout'))return html;
    for(const [from]of edits){
      if(html.split(from).length!==2){
        diagnostics.push({game,reason:'renderer changed'});
        return html;
      }
    }
    for(const [from,to]of edits)html=html.replace(from,to);
    // Install before the native renderer, leaving all engine and save code intact.
    return html.replace(/<script(?:\s|>)/,match=>'<script data-stable-map-layout>('+installLayout.toString()+')();<\/script>'+match);
  }
  const api={version:'2026-12-13-r2',patch,installLayout,diagnostics};
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(!root.GameHistory)return;
  const decorate=root.GameHistory.decorate;
  root.GameHistory.decorate=function(game,html){return patch(game,decorate.call(this,game,html));};
  root.MapOrientationUI=api;
})(typeof window==='undefined'?{}:window);
