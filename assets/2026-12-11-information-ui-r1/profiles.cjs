// Expressions run only inside the existing UI closure. They render its native
// information, never a separate rule implementation or an engine action.
const profiles={
 tkid:{session:'seats',personal:{dom:'#hand'},public:{dom:'#courts,#power,#order,#supply'},board:'#map',dock:'#action-panel'},
 cm:{session:'seats',personal:{dom:'#reserve,#discs'},public:{dom:'#courts,#turn-order'},board:'#board',dock:'#action-panel'},
 container:{session:'seats',personal:{dom:'#companies .company.mine,#my-ledger'},public:{dom:'#shipping'},board:'#table-viewport',dock:'#action-panel'},
 manila:{session:'seats',personal:{panel:'personal',vars:['panel','page','owner','recordTab'],owner:'owner'},public:{dom:'#market,#players'},board:'#board',dock:'#phone-dock'},
 hellas:{session:'seats',personal:{panel:'personal',vars:['panel','page','owner','recordTab'],owner:'owner'},public:{dom:'#round-strip,#players'},board:'#board',dock:'#dock'},
 redcathedral:{state:'s',personal:{expr:'playerMat(local.viewer(),false)'},public:{"expr":"s.market.map((tile,i)=>'<article class=\"info-card\"><b>시장 '+(i+1)+'</b><p>'+G.rewardText(tile)+'</p>'+s.dice.filter(d=>d.pos===i).map(pipDie).join('')+'</article>').join('')+(s.expansion?s.cities.map((c,i)=>'<article class=\"info-card\"><b>'+c.name+'</b><p>'+(c.closed?'폐쇄':'계약자 '+c.contractors.length+'명')+'</p></article>').join(''):'')"},board:'#table',dock:'#dock'},
 ostia:{personal:{panel:'personal',vars:['panel','page']},public:{view:'orders',renderer:'drawOrders'},board:'#table',dock:'#dock'},
 hanami:{personal:{panel:'personal',vars:['panel','page','panelData']},public:{panel:'goals',vars:['panel','page','panelData']},board:'#map-wrap',dock:'#dock'},
 rebirth:{personal:{panel:'personal',vars:['panel','page','panelData']},public:{panel:'goals',vars:['panel','page','panelData']},board:'#map-wrap',dock:'#dock'},
 etchinstone:{preserve:true},
 teotihuacan:{personal:{panel:'personal',vars:['panelType','panelPage','selectedPlayer'],owner:'selectedPlayer'},public:{expr:'templeBoard()+technologyBoard()'},board:'#play-area',dock:'#dock'},
 stupormundi:{personal:{panel:'personal',vars:['page','selectedCard','selectedSlot'],directPanel:true},public:{view:'empire',renderer:'board'},board:'#play-area',dock:'#dock'},
 andromedasedge:{personal:{expr:'personalModules(state.players[local.viewer()])+factionStatus(state.players[local.viewer()])+cardInfo(state.players[local.viewer()])'},public:{expr:'marketBody()'},board:'#board',dock:'#dock',extras:[{label:'손패',panel:'hand'},{label:'진보 트랙',panel:'tracks'},{label:'건설 현황',panel:'construction'}]},
 worldorder:{personal:{expr:'personal(state.players[local.viewer()])+hand(state.players[local.viewer()])'},public:{expr:'marketBody()'},board:'#board',dock:'#dock'},
 greatlibrary:{personal:{panel:'personal',vars:['panelType','page','selectedSeat'],owner:'selectedSeat'},public:{view:'generation',renderer:'renderBoard'},board:'#board',dock:'#dock'},
 mlem:{session:'seats',personal:{expr:'personalHTML()'},public:{dom:'#flight-info,#dice-tray,#crew'},board:'#cosmos',dock:'#action-dock'},
 shackleton:{personal:{expr:'personalHTML()'},public:{view:'projects',renderer:'renderBoard'},board:'#board',dock:'#dock'},
 bloodhunt:{personal:{expr:'personalHTML()'},public:{dom:'#rack-panel,#seats'},board:'.board-area,#board',dock:'#dock'},
 whitecastle:{personal:{expr:'personalBoard(state.players[local.viewer()],local.viewer(),false)'},public:{view:'time',renderer:'paintBoard'},board:'#board',dock:'#dock'},
 kanban:{personal:{expr:'personalHtml(local.viewer())'},public:{panel:'goals',vars:['panelType','personal','page','target']},board:'#board',dock:'.dock,#dock'},
 gaia:{personal:{expr:'personalHTML(local.viewer())'},public:{expr:'Object.keys(state.players[local.viewer()].data.research).map(trackHTML).join("")'},board:'#board',dock:'.dock,#dock'},
 barcelona:{personal:{expr:'personalHTML(local.viewer())'},public:{expr:'marketHTML()+tracksHTML()'},board:'#board',dock:'#dock'},
 distilled:{personal:{expr:'factory(state.players[local.viewer()])'},public:{view:'recipes',renderer:'renderBoard'},board:'#board',dock:'#dock'},
 nippon:{personal:{expr:'personalHTML(state.players[local.viewer()])'},public:{expr:'factoriesHTML()+hiringHTML()+destinationsHTML()'},board:'#board',dock:'.dock,#dock'},
 galacticcruise:{personal:{expr:'personalHTML(state.players[local.viewer()])'},public:{expr:'marketingHTML()'},board:'#board',dock:'.dock,#dock'},
 sweetlands:{personal:{expr:'playerBoardHTML(state.players[local.viewer()],true)'},public:{expr:'publicHTML()+supportHTML()'},board:'#board',dock:'.dock,#dock'},
 barrage:{preserve:true},
 greenwood:{personal:{expr:'teamHTML(state.players[local.viewer()])+trackHTML(state.players[local.viewer()])+state.players[local.viewer()].hand.map(id=>cardHTML(id)).join("")'},public:{expr:'submarineHTML(state.players[local.viewer()])+threatsHTML(state.players[local.viewer()])'},board:'#board',dock:'.choices-panel,.action-panel,.dock',extras:[{label:'손패',panel:'hand'}]},
 gangster:{personal:{expr:'crewsHTML()'},public:{expr:'marketHTML()'},board:'#board',dock:'.dock'},
 deckers:{session:null,personal:{expr:'handHTML()+profileHTML()'},public:{expr:'goalsHTML()+marketHTML()'},board:'#surface',dock:'.dock,.action-dock',extras:[{label:'지원',drawer:'support'}]},
 northamericanrailways:{personal:{expr:'assetsHTML()'},public:{expr:'state.companies.map(companyHTML).join("")+incomeHTML()'},board:'#board',dock:'.dock'},
 // These four already have a purpose-built simultaneous desktop workspace.
 seti:{preserve:true},marcopolo:{preserve:true},nusfjord:{preserve:true},
 arkham:{preserve:true,native:true},marvelchampions:{preserve:true,native:true}
};
for(const [id,p]of Object.entries(profiles)){p.id=id;if(p.session===undefined)p.session='local';}
module.exports=profiles;
