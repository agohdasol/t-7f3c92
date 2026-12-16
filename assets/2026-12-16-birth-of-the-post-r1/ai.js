(function(root){
'use strict';
const node=typeof module==='object'&&module.exports;
const E=node?require('./engine.js'):root.BirthOfThePost;
const {names,who,roads,region,sides,groups,progress,plans,preview,next}=E;
// Evaluate only public cards, public routes/offices, and the acting player's own hand.
function rank(s,level=s.difficulty){
  const p=who(s),r=p.route,actions=E.legal(s),hard=level==='hard',final=s.trigger!==null;
  const free=id=>!p.offices.includes(id);
  function potential(id){
    if(!free(id))return 0.15;
    const group=Object.keys(groups).find(k=>groups[k].includes(id));
    let value=1;
    if(group&&s.stacks[group].length){
      const [a,b]=progress(p.offices,group);
      value+=s.stacks[group][0]/(b-a)*.58
    }
    if(!p.offices.some(v=>region(v)===region(id)))value+=.55;
    return value
  }
  function extend(route,id,side){
    const after=side==='left'?[id,...route]:[...route,id];
    const remain=p.hand.slice();remain.splice(remain.indexOf(id),1);
    const outs=names.map((_,j)=>j).filter(j=>sides(after,j).length);
    const ready=outs.filter(j=>remain.includes(j)).length;
    const visible=s.market.filter(j=>j!==null&&outs.includes(j)).length;
    return potential(id)+ready*1.9+outs.length*.25+visible*.18+(after.length>=3&&after.length>=next(p)?1.5:0)
  }
  function placeValue(ids,maker){
    const v=preview(s,p,ids,maker);
    const future=ids.reduce((sum,i)=>sum+potential(i),0);
    return v.gain+(v.trigger||final?0:future*.16)+(v.trigger?.3:0)
  }
  function closeValue(maker){
    return Math.max(...plans(p).map(a=>placeValue(a.ids,maker)))
  }
  const fits=id=>sides(r,id).length;
  const playable=p.hand.some(fits);
  const ranked=actions.map((a,i)=>{
    let value=0,reason='';
    const id=a.id;
    switch(a.type){
      case 'draw':{
        const connect=fits(id),linked=p.hand.filter(x=>roads[x].includes(id)).length;
        value=(connect?7:0)+potential(id)+roads[id].length*.3+linked*1.8-(p.hand.includes(id)?3:0);
        if(hard&&s.players.some(o=>o!==p&&o.route.length>=3&&sides(o.route,id).length))value+=.45;
        reason=r.length&&connect?'현재 경로에 바로 연결할 수 있습니다.':linked?'손패와 연결되는 도시입니다.':'우체국과 다음 도로 연결을 함께 고려했습니다.';break
      }
      case 'blind':value=2.7;reason='공개 카드의 연결이 불리해 더미에서 새 카드를 받습니다.';break;
      case 'admin':value=!playable&&!s.market.some(j=>j!==null&&fits(j))?10:-1;reason='이어 붙일 도시가 없어 공개 카드 6장을 교체합니다.';break;
      case 'master':value=!playable?50:(!final&&p.hand.length<3&&(!r.length||r.length<next(p)-2)&&p.hand.filter(fits).length<2?18:-1);
        reason='카드를 더 확보해 경로가 끊길 위험을 줄입니다.';break;
      case 'play':case 'restart':
        value=extend(a.type==='restart'?[]:r,id,a.side)-(a.type==='restart'?40:0);
        reason=a.type==='restart'?'기존 경로를 잇기 어려워 새 경로를 시작합니다.':'양 끝에서 더 이어 갈 도시와 지역 보너스를 고려했습니다.';break;
      case 'carrier':{
        const len=r.length+1,need=next(p);
        const makesCarriage=len>=need;
        const canBoost=need>r.length&&need<=r.length+2&&r.length>=3;
        value=(!makesCarriage&&canBoost?0:12)+extend(r,id,a.side)*.42;
        if(final&&r.length>=3){
          const route=a.side==='left'?[id,...r]:[...r,id],np={...p,route};
          value=10+Math.max(...plans(np).map(x=>preview(s,np,x.ids,false).gain))
        }
        reason='우편 배달부로 경로를 한 칸 더 늘립니다.';break
      }
      case 'place':value=placeValue(a.ids);reason='새 우체국 '+a.ids.length+'개를 놓으면 이번 마감으로 점수가 '+preview(s,p,a.ids).gain+'점 올라갑니다.';break;
      case 'close':case 'maker':{
        const maker=a.type==='maker',gain=closeValue(maker);
        const advances=r.length+(maker?2:0)>=next(p);
        value=final?10+gain:advances?10+gain*.5:(gain>=6||r.length>=6||(!playable&&!s.market.some(j=>j!==null&&fits(j))))?9:2;
        reason=maker?'마차 제작자로 '+next(p)+'번 마차를 받을 수 있습니다.':advances?'다음 마차를 받을 수 있는 길이입니다.':'현재 경로를 확정해 우체국을 놓습니다.';break
      }
      case 'end':value=final?0:6;reason='다음 차례에 더 긴 경로와 높은 마차를 노립니다.';break;
      case 'discard':value=(p.hand.filter(j=>id===j).length>1?6:0)-potential(id)-roads[id].length*.2-p.hand.filter(j=>roads[id].includes(j)).length;reason='중복되거나 다른 손패와 연결이 적은 카드입니다.';break
    }
    if(level==='easy'){
      const noise=Math.sin((s.turn*193+i*257+s.drawn*7+p.hand.length)*21)*3;
      value+=noise
    }
    return {i,value,reason}
  });
  return ranked.sort((a,b)=>b.value-a.value||a.i-b.i)
}
const api={rank,suggest:(s)=>rank(s)[0].i};
if(node)module.exports=api;else root.PostAI=api
})(globalThis);
