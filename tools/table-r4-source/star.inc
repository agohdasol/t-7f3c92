   const fullName=Array.from(name),split=fullName.length>8?Math.ceil(fullName.length/2):fullName.length;
   const rank=leader===null?'없음':(sixShapes[leader%5]||'')+r4Player(ctx,leader);
   stars+=C.hit(key,name+' · 신호 '+marks.length+'/'+star.capacity+' · 우세 '+rank,
    C.rect(x-starW/2,y-starH/2,starW,starH,'fill="var(--paper)" stroke="'+({'red-signal':'#df8170','blue-signal':'#7bbdd4','yellow-signal':'#eacb68','black-signal':'#949ba2'}[star.color]||'#9eaaba')+'" stroke-width="2"')+
    [fullName.slice(0,split),fullName.slice(split)].filter(a=>a.length).map((a,j)=>C.text(x,y-21+j*17+(split===fullName.length?6:0),a.join(''),'text-anchor="middle" font-weight="700"')).join('')+
    C.text(x,y+12,'신호 '+marks.length+'/'+star.capacity,'text-anchor="middle"')+C.text(x,y+29,'우세 '+rank,'text-anchor="middle"'));
