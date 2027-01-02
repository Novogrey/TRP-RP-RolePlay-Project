TrpNativeEditor.mount();
const UI = TrpNativeEditor.copy({"ru":{"inPort":"Вход","outPort":"Выход","sSet":"S — Установить","rReset":"R — Сбросить","tTrig":"T — Триггер","qOut":"Q (выход)","rangeFrom":"С","rangeTo":"По","lampOn":"ГОРИТ","lampOff":"ВЫКЛ","propWireSel":"Провод выбран","propPowered":"⚡ Под током","propNoPower":"○ Нет тока","propWireIdTitle":"🔢 Изменить ID провода","propCurrent":"Текущий:","propBusN":"🔀 Шина —","propRecvs":"приёмника","propSource":"Источник","propTarget":"Приёмник","propOut":"вых.","propIn_":"вх.","propDelWire":"✕ Удалить провод","propDelBus":"🗑 Вся шина #","propElement":"Элемент","propBlockId":"ID блока","propOutSig":"Выходной сигнал","propHigh":"1 (HIGH)","propLow":"0 (LOW)","propLampLbl":"Лампа","propLampOn":"💡 ГОРИТ","propLampOff":"🔦 ВЫКЛ","propTimeNow":"Время сейчас","propActFrom":"Активен с","propActTo":"Активен по","propConns":"Соединений","propDelEl":"✕ Удалить элемент","propShiftClk":"Shift+клик — мульти-выбор","propDelKey":"Del — удалить","propApplyBtn":"✔ Применить","wireIdHint":"Введите 1–9999 → нажмите ✔ или Enter","multiSel":"элементов выделено","multiWires":"Проводов:","multiDel":"✕ Удалить всё выделенное","multiDesel":"☐ Снять выделение","multiHint":"Del — удалить всё\nEsc — снять выделение\nCtrl+A — выбрать всё\nТащи любой → двигаются все","selBarTpl":"⬚ Выделено: {n} эл. — тащи любой · Del удалить","defSel":"Выберите элемент\nили провод","defHint":"✋ Холст — панорамирование\n⬚ Выбор — рамка выделения\nSpace — временно ✋\nS — переключить на ⬚\nShift+клик — мульти-выбор\nCtrl+A — выбрать всё\nCtrl+колёсико — зум\nКлик по проводу — выбрать\nDel — удалить выбранное","nPortBusy":"Порт занят!","nLimit":"Лимит 9999!","nWireCreated":"Провод #","nWireCreatedSfx":" создан","nWireDeleted":"Провод удалён","nBusDeleted":"Шина #","nBusDeletedMid":" удалена (","nBusDeletedSfx":" пр.)","nCanvasCleared":"Холст очищен","nSelAll":"Выбраны все: ","nDeleted":"Удалено: ","nIdRange":"ID: 1–99999","nIdTaken":" занят!","nIdChanged":"ID блока → #","nWireNotFound":"Провод не найден — выберите снова","nWireUnchgd":"ID не изменился","nWireIdOk":"✔ ID провода → #","nWireIdOkMid":" (","nWireIdOkSfx":" пр.)","nWireOtherSrc":"ID #","nWireOtherSrcSfx":" уже занят другим выходом!","nSaveEnterName":"Введите название!","nSaveEmpty":"Схема пуста.","nSaved":"\" сохранена!","nSaveErr":"Ошибка: ","nLoaded":"\" загружена!","nLoadErr":"Ошибка: ","nNoCircuits":"Нет схем","nLoadBtn":"⬆ Загрузить","nDelBtn":"✕","nDelConfirm":"Удалить «","nDelConfirmSfx":"»?","nDeleted2":"\" удалена.","nExportDone":"Экспорт выполнен!","nImportDone":"Импорт выполнен!","nImportErr":"Неверный JSON.","simStart":"▶ Старт","simPause":"⏸ Пауза","cfgDelay":"Задержка (тики)","cfgPeriod":"Период (тики)","cfgTime":"Время (тики)","df":{"BUTTON":{"title":"Кнопка (Button)","rows":[{"k":"Тип","v":"Ручной ввод"},{"k":"Выход 0","v":"1 при нажатии, 0 иначе"}],"note":"HIGH только на время удержания."},"LEVER":{"title":"Рычаг (Lever)","rows":[{"k":"Тип","v":"Ввод с памятью"},{"k":"Выход 0","v":"1 (ON) или 0 (OFF)"}],"note":"Переключает ON↔OFF по клику."},"DELAY":{"title":"Задержка (Delay)","rows":[{"k":"Вход 0","v":"сигнал"},{"k":"Выход 0","v":"тот же, через N тиков"}],"note":"Синхронизация цепей."},"AND":{"title":"Логическое И (AND)","rows":[{"k":"0,0 →","v":"0"},{"k":"1,1 →","v":"1 ✓"}],"note":"HIGH только при двух активных входах."},"NAND":{"title":"НЕ-И (NAND)","rows":[{"k":"1,1 →","v":"0"},{"k":"иначе →","v":"1 ✓"}],"note":"Инверсия AND."},"NOR":{"title":"НЕ-ИЛИ (NOR)","rows":[{"k":"0,0 →","v":"1 ✓"},{"k":"иначе →","v":"0"}],"note":"HIGH только при полном молчании."},"NOT":{"title":"Инвертор (NOT)","rows":[{"k":"0 →","v":"1 ✓"},{"k":"1 →","v":"0"}],"note":"Переворачивает сигнал."},"OR":{"title":"Логическое ИЛИ (OR)","rows":[{"k":"0,0 →","v":"0"},{"k":"иначе →","v":"1 ✓"}],"note":"HIGH при любом активном входе."},"XNOR":{"title":"Равенство (XNOR)","rows":[{"k":"равные →","v":"1 ✓"},{"k":"разные →","v":"0"}],"note":"HIGH когда оба входа одинаковы."},"XOR":{"title":"Исключающее ИЛИ (XOR)","rows":[{"k":"равные →","v":"0"},{"k":"разные →","v":"1 ✓"}],"note":"HIGH только при разных входах."},"SR_LATCH":{"title":"SR-защёлка","rows":[{"k":"S=1,R=0","v":"Q → 1"},{"k":"S=0,R=1","v":"Q → 0"},{"k":"S=0,R=0","v":"Q не меняется"}],"note":"Элемент памяти."},"T_LATCH":{"title":"T-триггер","rows":[{"k":"0→1 фронт","v":"Q инвертируется"}],"note":"Реагирует на нарастающий фронт."},"OSCILLATOR":{"title":"Осциллятор","rows":[{"k":"Выход 0","v":"меандр 0/1 авто"}],"note":"Генерирует тактовые импульсы."},"SUSTAIN":{"title":"Удержание (Sustain)","rows":[{"k":"Вход 0","v":"импульс"},{"k":"Выход 0","v":"N тиков"}],"note":"Растягивает короткий импульс."},"TIME_TRIGGER":{"title":"Таймер (Clock Trigger)","rows":[{"k":"С","v":"начало ЧЧ:ММ"},{"k":"По","v":"конец ЧЧ:ММ"}],"note":"Расписание по игровому времени."},"LAMP":{"title":"Лампа (Lamp)","rows":[{"k":"Вход 0","v":"управляющий"},{"k":"💡","v":"при HIGH"}],"note":"Конечный индикатор."}},"LS_KEY":"trprp_circuits"},"en":{"inPort":"Input","outPort":"Output","sSet":"S — Set","rReset":"R — Reset","tTrig":"T — Trigger","qOut":"Q (output)","rangeFrom":"From","rangeTo":"To","lampOn":"ON","lampOff":"OFF","propWireSel":"Wire selected","propPowered":"⚡ Powered","propNoPower":"○ No signal","propWireIdTitle":"🔢 Change wire ID","propCurrent":"Current:","propBusN":"🔀 Bus —","propRecvs":"receivers","propSource":"Source","propTarget":"Target","propOut":"out.","propIn_":"in.","propDelWire":"✕ Delete wire","propDelBus":"🗑 Entire bus #","propElement":"Element","propBlockId":"Block ID","propOutSig":"Output signal","propHigh":"1 (HIGH)","propLow":"0 (LOW)","propLampLbl":"Lamp","propLampOn":"💡 ON","propLampOff":"🔦 OFF","propTimeNow":"Current time","propActFrom":"Active from","propActTo":"Active until","propConns":"Connections","propDelEl":"✕ Delete element","propShiftClk":"Shift+click — multi-select","propDelKey":"Del — delete","propApplyBtn":"✔ Apply","wireIdHint":"Enter 1–9999 → press ✔ or Enter","multiSel":"items selected","multiWires":"Wires:","multiDel":"✕ Delete all selected","multiDesel":"☐ Deselect","multiHint":"Del — delete all\nEsc — deselect\nCtrl+A — select all\nDrag any → all move","selBarTpl":"⬚ Selected: {n} items — drag any · Del to delete","defSel":"Select an element\nor wire","defHint":"✋ Canvas — pan\n⬚ Select — selection box\nSpace — temporarily ✋\nS — switch to ⬚\nShift+click — multi-select\nCtrl+A — select all\nCtrl+wheel — zoom\nClick wire — select\nDel — delete selected","nPortBusy":"Port busy!","nLimit":"Limit 9999!","nWireCreated":"Wire #","nWireCreatedSfx":" created","nWireDeleted":"Wire deleted","nBusDeleted":"Bus #","nBusDeletedMid":" deleted (","nBusDeletedSfx":" wires)","nCanvasCleared":"Canvas cleared","nSelAll":"All selected: ","nDeleted":"Deleted: ","nIdRange":"ID: 1–99999","nIdTaken":" taken!","nIdChanged":"Block ID → #","nWireNotFound":"Wire not found — select again","nWireUnchgd":"ID unchanged","nWireIdOk":"✔ Wire ID → #","nWireIdOkMid":" (","nWireIdOkSfx":" wires)","nWireOtherSrc":"ID #","nWireOtherSrcSfx":" used by another output!","nSaveEnterName":"Enter a name!","nSaveEmpty":"Circuit is empty.","nSaved":"\" saved!","nSaveErr":"Error: ","nLoaded":"\" loaded!","nLoadErr":"Error: ","nNoCircuits":"No circuits","nLoadBtn":"⬆ Load","nDelBtn":"✕","nDelConfirm":"Delete «","nDelConfirmSfx":"»?","nDeleted2":"\" deleted.","nExportDone":"Export done!","nImportDone":"Import done!","nImportErr":"Invalid JSON.","simStart":"▶ Start","simPause":"⏸ Pause","cfgDelay":"Delay (ticks)","cfgPeriod":"Period (ticks)","cfgTime":"Duration (ticks)","df":{"BUTTON":{"title":"Button","rows":[{"k":"Type","v":"Manual input"},{"k":"Output 0","v":"1 when held, 0 otherwise"}],"note":"HIGH only while held."},"LEVER":{"title":"Lever","rows":[{"k":"Type","v":"Toggle input"},{"k":"Output 0","v":"1 (ON) or 0 (OFF)"}],"note":"Toggles ON↔OFF on click."},"DELAY":{"title":"Delay","rows":[{"k":"Input 0","v":"signal"},{"k":"Output 0","v":"same, after N ticks"}],"note":"Synchronise circuit chains."},"AND":{"title":"AND","rows":[{"k":"0,0 →","v":"0"},{"k":"1,1 →","v":"1 ✓"}],"note":"HIGH only when both inputs active."},"NAND":{"title":"NAND","rows":[{"k":"1,1 →","v":"0"},{"k":"else →","v":"1 ✓"}],"note":"Inverted AND."},"NOR":{"title":"NOR","rows":[{"k":"0,0 →","v":"1 ✓"},{"k":"else →","v":"0"}],"note":"HIGH only when all inputs silent."},"NOT":{"title":"NOT (Inverter)","rows":[{"k":"0 →","v":"1 ✓"},{"k":"1 →","v":"0"}],"note":"Inverts the signal."},"OR":{"title":"OR","rows":[{"k":"0,0 →","v":"0"},{"k":"else →","v":"1 ✓"}],"note":"HIGH on any active input."},"XNOR":{"title":"XNOR (Equality)","rows":[{"k":"equal →","v":"1 ✓"},{"k":"different →","v":"0"}],"note":"HIGH when both inputs match."},"XOR":{"title":"XOR","rows":[{"k":"equal →","v":"0"},{"k":"different →","v":"1 ✓"}],"note":"HIGH only when inputs differ."},"SR_LATCH":{"title":"SR Latch","rows":[{"k":"S=1,R=0","v":"Q → 1"},{"k":"S=0,R=1","v":"Q → 0"},{"k":"S=0,R=0","v":"Q unchanged"}],"note":"Memory element."},"T_LATCH":{"title":"T Flip-Flop","rows":[{"k":"0→1 edge","v":"Q toggles"}],"note":"Reacts to rising edge."},"OSCILLATOR":{"title":"Oscillator","rows":[{"k":"Output 0","v":"auto 0/1 square wave"}],"note":"Generates clock pulses."},"SUSTAIN":{"title":"Sustain","rows":[{"k":"Input 0","v":"pulse"},{"k":"Output 0","v":"N ticks"}],"note":"Stretches a short pulse."},"TIME_TRIGGER":{"title":"Clock Trigger","rows":[{"k":"From","v":"start HH:MM"},{"k":"To","v":"end HH:MM"}],"note":"Schedule by in-game time."},"LAMP":{"title":"Lamp","rows":[{"k":"Input 0","v":"control"},{"k":"💡","v":"when HIGH"}],"note":"Final indicator."}},"LS_KEY":"trprp_circuits"}});
// ── Compress ──
function cStr(s){const u=new TextEncoder().encode(s),c=pako.deflate(u);return btoa(String.fromCharCode.apply(null,c));}
function dStr(s){const b=atob(s),c=new Uint8Array(b.split('').map(x=>x.charCodeAt(0)));return pako.inflate(c,{to:'string'});}

// ── Gate definitions (lang-aware) ──
const GDEFS={
  BUTTON:{label:'Button',hb:'#294337',hd:'#6f9b84',hc:'#dbe8e0',inputs:0,outputs:1,interactive:true,df:UI.df.BUTTON},
  LEVER:{label:'Lever',hb:'#55462e',hd:'#b59455',hc:'#e8dcc2',inputs:0,outputs:1,interactive:true,df:UI.df.LEVER},
  DELAY:{label:'Delay',hb:'#2f3f50',hd:'#7f9bb6',hc:'#dce5ed',inputs:1,outputs:1,cfg:true,cfgLabel:UI.cfgDelay,df:UI.df.DELAY},
  AND:{label:'AND',hb:'#2f3f50',hd:'#7f9bb6',hc:'#dce5ed',inputs:2,outputs:1,df:UI.df.AND},
  NAND:{label:'NAND',hb:'#294337',hd:'#6f9b84',hc:'#dbe8e0',inputs:2,outputs:1,df:UI.df.NAND},
  NOR:{label:'NOR',hb:'#294337',hd:'#6f9b84',hc:'#dbe8e0',inputs:2,outputs:1,df:UI.df.NOR},
  NOT:{label:'NOT',hb:'#294337',hd:'#6f9b84',hc:'#dbe8e0',inputs:1,outputs:1,df:UI.df.NOT},
  OR:{label:'OR',hb:'#2f3f50',hd:'#7f9bb6',hc:'#dce5ed',inputs:2,outputs:1,df:UI.df.OR},
  XNOR:{label:'XNOR',hb:'#2f3f50',hd:'#7f9bb6',hc:'#dce5ed',inputs:2,outputs:1,df:UI.df.XNOR},
  XOR:{label:'XOR',hb:'#2f3f50',hd:'#7f9bb6',hc:'#dce5ed',inputs:2,outputs:1,df:UI.df.XOR},
  SR_LATCH:{label:'SR Latch',hb:'#3f3a50',hd:'#9287ab',hc:'#e2deea',inputs:2,outputs:1,
    inL:[UI.sSet,UI.rReset],outL:[UI.qOut],df:UI.df.SR_LATCH},
  T_LATCH:{label:'T Latch',hb:'#3f3a50',hd:'#9287ab',hc:'#e2deea',inputs:1,outputs:1,
    inL:[UI.tTrig],outL:[UI.qOut],df:UI.df.T_LATCH},
  OSCILLATOR:{label:'Oscillator',hb:'#30465f',hd:'#7895b3',hc:'#dce6ef',inputs:0,outputs:1,cfg:true,cfgLabel:UI.cfgPeriod,df:UI.df.OSCILLATOR},
  SUSTAIN:{label:'Sustain',hb:'#30465f',hd:'#7895b3',hc:'#dce6ef',inputs:1,outputs:1,cfg:true,cfgLabel:UI.cfgTime,df:UI.df.SUSTAIN},
  TIME_TRIGGER:{label:'Clock Trigger',hb:'#2e4a49',hd:'#6d9b96',hc:'#dce9e7',inputs:0,outputs:1,cfgRange:true,df:UI.df.TIME_TRIGGER},
  LAMP:{label:'Lamp',hb:'#554b30',hd:'#baa65b',hc:'#e9e2c4',inputs:1,outputs:0,isOutput:true,df:UI.df.LAMP},
};

// ── State ──
const GW=124,GH=24,PH=28;
let gates=[],wires=[],usedW=new Set(),_id=1,gOut={};
let selectedGates=new Set(),selW=null;
let drag=null,conn=null,mp={x:0,y:0};
let vpX=0,vpY=0,zoom=1;
let isPanning=false,panStart=null;
let isSelboxing=false,sbStart=null,sbNow=null;
let _justSelboxed=false;
let toolMode='pan',spaceHeld=false;
let simTime=0,simRunning=false,simSpeed=1,simStartSec=0;
const SIM_TICK=100;

const $=id=>document.getElementById(id);
function parseHHMM(s){const m=String(s||'00:00').match(/^(\d{1,2}):(\d{2})$/);return m?+m[1]*3600+ +m[2]*60:0;}
function secToHHMM(s){const t=Math.floor(s)%86400,h=~~(t/3600),m=~~((t%3600)/60);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');}
function bz(a,b){const cx=(a.x+b.x)/2;return`M${a.x},${a.y} C${cx},${a.y} ${cx},${b.y} ${b.x},${b.y}`;}
function bzmid(a,b){return{x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
function nwid(){for(let i=1;i<=9999;i++){if(!usedW.has(i)){usedW.add(i);return i;}}return null;}
function mkid(){return _id++;}
function getSelG(){return selectedGates.size===1?[...selectedGates][0]:null;}
function clientToCanvas(cx,cy){const r=$('canvas-wrap').getBoundingClientRect();return{x:(cx-r.left-vpX)/zoom,y:(cy-r.top-vpY)/zoom};}
function applyVP(){
  const wrap=$('canvas-wrap');
  const minX=-(3200*zoom-wrap.clientWidth),minY=-(2400*zoom-wrap.clientHeight);
  vpX=Math.min(0,Math.max(isFinite(minX)?minX:-1e9,vpX));
  vpY=Math.min(0,Math.max(isFinite(minY)?minY:-1e9,vpY));
  $('cvp').style.transform=`translate(${vpX}px,${vpY}px) scale(${zoom})`;
}
function setMode(m){
  toolMode=m;$('canvas-wrap').className=m==='pan'?'cw-pan':'cw-sel';
  $('mbtn-pan').className='mode-btn mode-pan'+(m==='pan'?' active':'');
  $('mbtn-sel').className='mode-btn mode-sel'+(m==='select'?' active':'');
}
function adjZoom(d){setZoom(zoom+d);}
function setZoom(z,px,py){
  const wrap=$('canvas-wrap');
  if(px===undefined){px=wrap.clientWidth/2;py=wrap.clientHeight/2;}
  const f=(Math.min(3,Math.max(.2,Math.round(z*10)/10)))/zoom;
  zoom*=f;vpX=px-(px-vpX)*f;vpY=py-(py-vpY)*f;zoom=Math.round(zoom*10)/10;
  $('zoom-lbl').textContent=Math.round(zoom*100)+'%';applyVP();
}
function gh(t){
  const d=GDEFS[t],r=Math.max(d.inputs,d.outputs,1);
  let h=GH+r*PH+10;
  if(d.cfg)h+=36;if(d.cfgRange)h+=62;if(d.interactive)h+=44;
  if(r>=2)h+=8;if(t==='LAMP')h+=62;
  return h;
}
function pp(g,pt,pi){
  const d=GDEFS[g.type],h=gh(g.type);
  const cnt=pt==='out'?d.outputs:d.inputs;
  if(!cnt)return{x:g.x+(pt==='out'?GW:0),y:g.y+GH/2};
  let bt=GH;
  if(d.cfg)bt+=36;if(d.cfgRange)bt+=62;if(d.interactive)bt+=44;if(g.type==='LAMP')bt+=62;
  return{x:g.x+(pt==='out'?GW:0),y:g.y+bt+(h-bt)*(pi+1)/(cnt+1)};
}
function distToWire(w,px,py){
  const fg=gates.find(g=>g.id===w.fGate),tg=gates.find(g=>g.id===w.tGate);
  if(!fg||!tg)return Infinity;
  const fp=pp(fg,'out',w.fPort),tp=pp(tg,'in',w.tPort);
  const cx=(fp.x+tp.x)/2;
  let minD=Infinity;
  for(let i=0;i<=30;i++){
    const t=i/30,mt=1-t;
    const x=mt*mt*mt*fp.x+3*mt*mt*t*cx+3*mt*t*t*cx+t*t*t*tp.x;
    const y=mt*mt*mt*fp.y+3*mt*mt*t*fp.y+3*mt*t*t*tp.y+t*t*t*tp.y;
    const d=Math.hypot(x-px,y-py);
    if(d<minD)minD=d;
  }
  return minD;
}
function wireAtPoint(px,py){
  const thresh=10/zoom;let best=null,bestD=thresh;
  wires.forEach(w=>{const d=distToWire(w,px,py);if(d<bestD){bestD=d;best=w;}});
  return best;
}

// ── Sim ──
setInterval(()=>{
  if(simRunning){simTime+=SIM_TICK/1000*simSpeed;$('sim-clock').textContent=secToHHMM(simStartSec+simTime);}
  gates.forEach(g=>{if(g.type==='OSCILLATOR')g._osc=!g._osc;});
  propagate();
},SIM_TICK);
function simToggle(){simRunning=!simRunning;$('sim-play-btn').textContent=simRunning?UI.simPause:UI.simStart;}
function simReset(){simTime=0;simRunning=false;$('sim-play-btn').textContent=UI.simStart;$('sim-clock').textContent=secToHHMM(simStartSec);propagate();}
function simSetSpeed(v){simSpeed=parseFloat(v)||1;}
function simSetStart(v){simStartSec=parseHHMM(v);$('sim-clock').textContent=secToHHMM(simStartSec+simTime);propagate();}

// ── Propagate ──
function cg(g,depth){
  if(depth>40)return gOut[g.id]||[false];
  const d=GDEFS[g.type];
  if(d.interactive)return[g.state];
  const ins=[];
  for(let i=0;i<d.inputs;i++){
    const w=wires.find(w=>w.tGate===g.id&&w.tPort===i);
    if(!w){ins.push(false);continue;}
    const s=gates.find(x=>x.id===w.fGate);
    ins.push(s?(cg(s,depth+1))[w.fPort]||false:false);
  }
  const a=ins[0]||false,b=ins[1]||false;
  switch(g.type){
    case'AND':return[a&&b];case'NAND':return[!(a&&b)];case'OR':return[a||b];
    case'NOR':return[!(a||b)];case'NOT':return[!a];case'XOR':return[a!==b];case'XNOR':return[a===b];
    case'DELAY':case'SUSTAIN':return[a];
    case'SR_LATCH':{const p=gOut[g.id]||[false];return a&&!b?[true]:!a&&b?[false]:p;}
    case'T_LATCH':{const p=gOut[g.id]||[false];return a&&!g._tPrev?[!p[0]]:p;}
    case'OSCILLATOR':return[g._osc||false];
    case'TIME_TRIGGER':{
      const fr=parseHHMM(g.cfgFrom||'00:00'),to=parseHHMM(g.cfgTo||'00:00');
      const cur=(simStartSec+simTime)%86400;
      return[fr<=to?(cur>=fr&&cur<to):(cur>=fr||cur<to)];
    }
    case'LAMP':return[a];default:return[false];
  }
}
function propagate(){
  gates.forEach(g=>{gOut[g.id]=cg(g,0);});
  gates.forEach(g=>{
    if(g.type!=='T_LATCH')return;
    const w=wires.find(w=>w.tGate===g.id&&w.tPort===0);
    const s=w&&gates.find(x=>x.id===w.fGate);
    g._tPrev=s?(gOut[s.id]||[])[w.fPort]||false:false;
  });
  wires.forEach(w=>{
    const fg=gates.find(g=>g.id===w.fGate);
    w.powered=fg?(gOut[fg.id]||[])[w.fPort]||false:false;
    document.querySelector(`.pdot[data-gid="${w.tGate}"][data-ptype="in"][data-pidx="${w.tPort}"]`)?.classList.toggle('powered',w.powered);
    document.querySelector(`.pdot[data-gid="${w.fGate}"][data-ptype="out"][data-pidx="${w.fPort}"]`)?.classList.toggle('powered',w.powered);
  });
  gates.filter(g=>g.type==='LAMP').forEach(g=>{
    const on=(gOut[g.id]||[])[0]||false;
    const b=$('lamp-bulb-'+g.id),l=$('lamp-lbl-'+g.id);
    if(b){b.className='lamp-bulb'+(on?' lit':'');b.textContent=on?'💡':'🔦';}
    if(l){l.className='lamp-state-lbl'+(on?' lit':'');l.textContent=on?UI.lampOn:UI.lampOff;}
  });
  gates.filter(g=>g.type==='TIME_TRIGGER').forEach(g=>{
    const on=(gOut[g.id]||[])[0]||false;
    const hdr=document.querySelector('#gate-'+g.id+' .gate-header');
    if(hdr)hdr.style.background=on?'#065f46':'#2e4a49';
    const c=$('tt-cur-'+g.id);if(c)c.textContent=secToHHMM(simStartSec+simTime);
  });
  renderWiresSVG();
  updateWireBadgeStyles();
}

// ── Build gate ──
function buildGateEl(g){
  const d=GDEFS[g.type],h=gh(g.type);
  const el=document.createElement('div');
  el.className='gate-node';el.id='gate-'+g.id;
  el.style.cssText=`left:${g.x}px;top:${g.y}px;height:${h}px;border-color:${d.hd}44`;
  const hdr=document.createElement('div');
  hdr.className='gate-header';hdr.style.background=d.hb;
  hdr.innerHTML=`<span style="color:${d.hc};flex:1;text-align:center">${d.label}</span>
    <button class="gate-del-btn" onclick="event.stopPropagation();delGate(${g.id})">✕</button>`;
  el.appendChild(hdr);
  const body=document.createElement('div');body.className='gate-body';
  if(g.type==='LAMP'){
    const lv=document.createElement('div');lv.className='lamp-vis';
    lv.innerHTML=`<div class="lamp-bulb" id="lamp-bulb-${g.id}">🔦</div><span class="lamp-state-lbl" id="lamp-lbl-${g.id}">${UI.lampOff}</span>`;
    body.appendChild(lv);
  }
  if(d.cfg){
    const r=document.createElement('div');r.className='gate-cfg-row';
    r.innerHTML=`<div class="gate-cfg-label">${d.cfgLabel}</div>
      <input class="gate-cfg-inp" id="cfg-${g.id}" value="${g.cfg??'0'}" maxlength="10"
        onmousedown="event.stopPropagation()" onchange="updateCfg(${g.id},this.value)">`;
    body.appendChild(r);
  }
  if(d.cfgRange){
    const rf=document.createElement('div');rf.className='gate-range-row';
    rf.innerHTML=`<span class="gate-range-lbl">${UI.rangeFrom}</span>
      <input class="gate-range-inp" id="cfgF-${g.id}" value="${g.cfgFrom||'08:00'}" maxlength="5"
        onmousedown="event.stopPropagation()" onchange="updateRangeField(${g.id},'cfgFrom',this.value)">`;
    const rt=document.createElement('div');rt.className='gate-range-row';
    rt.innerHTML=`<span class="gate-range-lbl">${UI.rangeTo}</span>
      <input class="gate-range-inp" id="cfgT-${g.id}" value="${g.cfgTo||'22:00'}" maxlength="5"
        onmousedown="event.stopPropagation()" onchange="updateRangeField(${g.id},'cfgTo',this.value)">`;
    const rc=document.createElement('div');rc.id='tt-cur-'+g.id;
    rc.style.cssText='text-align:center;font-size:8px;color:#6d9b96;font-weight:800;padding:2px 0 4px;font-family:Courier New,monospace';
    rc.textContent=secToHHMM(simStartSec+simTime);
    body.appendChild(rf);body.appendChild(rt);body.appendChild(rc);
  }
  if(d.interactive){
    const ir=document.createElement('div');ir.className='gate-interactive';
    if(g.type==='BUTTON'){
      ir.innerHTML=`<button class="toggle-btn ${g.state?'on':'off'}" id="ibtn-${g.id}"
        onmousedown="event.stopPropagation();pressBtn(${g.id})"
        onmouseup="releaseBtn(${g.id})">${g.state?'● ON':'○ OFF'}</button>`;
    } else {
      ir.innerHTML=`<div class="lever-row">
        <span class="lever-lbl ${g.state?'act':''}">ON</span>
        <div class="lever-track" id="lt-${g.id}" style="background:${g.state?'#166534':'#374151'};border-color:${g.state?'#6f9b84':'#4b5563'}"
          onmousedown="event.stopPropagation()" onclick="toggleLev(${g.id})">
          <div class="lever-thumb" id="lth-${g.id}" style="left:${g.state?'28px':'3px'};background:${g.state?'#dbe8e0':'#6b7280'}"></div>
        </div>
        <span class="lever-lbl">OFF</span></div>`;
    }
    body.appendChild(ir);
  }
  const maxP=Math.max(d.inputs,d.outputs,1);
  for(let i=0;i<maxP;i++){
    const pr=document.createElement('div');pr.className='port-row';
    const il=d.inL?d.inL[i]||'':(i<d.inputs?UI.inPort+' '+i:'');
    const ol=d.outL?d.outL[i]||'':(i<d.outputs?UI.outPort+' '+i:'');
    pr.innerHTML=`<span class="plbl in">${i<d.inputs?il:''}</span><span class="plbl out">${i<d.outputs?ol:''}</span>`;
    body.appendChild(pr);
  }
  el.appendChild(body);
  const onDown=e=>{
    if(['INPUT','BUTTON'].includes(e.target.tagName))return;
    if(e.target.classList.contains('pdot')||e.target.classList.contains('gate-del-btn'))return;
    if(e.button!==0)return;
    e.stopPropagation();e.preventDefault();
    const pos=clientToCanvas(e.clientX,e.clientY);
    if(!e.shiftKey&&!selectedGates.has(g.id))selectedGates.clear();
    selectedGates.add(g.id);selW=null;
    if(selectedGates.size>1){
      const offsets={};
      selectedGates.forEach(gid=>{const sg=gates.find(x=>x.id===gid);if(sg)offsets[gid]={ox:pos.x-sg.x,oy:pos.y-sg.y};});
      drag={type:'multi',offsets};
    } else {
      drag={type:'single',gid:g.id,ox:pos.x-g.x,oy:pos.y-g.y};
      el.classList.add('dragging');
    }
    updateSelVis();renderProps();
  };
  hdr.addEventListener('mousedown',onDown);
  body.addEventListener('mousedown',onDown);
  el.addEventListener('click',e=>{
    if(['INPUT','BUTTON'].includes(e.target.tagName))return;
    if(e.target.classList.contains('pdot')||e.target.classList.contains('gate-del-btn'))return;
    e.stopPropagation();
    if(e.shiftKey){selectedGates.has(g.id)?selectedGates.delete(g.id):selectedGates.add(g.id);}
    else{selectedGates.clear();selectedGates.add(g.id);}
    selW=null;updateSelVis();renderProps();
  });
  $('canvas').appendChild(el);
  renderPorts(g);
}
function renderPorts(g){
  const d=GDEFS[g.type];
  document.querySelectorAll(`.pdot[data-gid="${g.id}"]`).forEach(x=>x.remove());
  const mk=(pt,pi)=>{
    const p=pp(g,pt,pi);
    const dot=document.createElement('div');
    dot.className=`pdot ${pt==='in'?'in-port':'out-port'}`;
    dot.dataset.gid=g.id;dot.dataset.ptype=pt;dot.dataset.pidx=pi;
    dot.style.left=p.x+'px';dot.style.top=p.y+'px';
    dot.title=pt==='in'?(d.inL?d.inL[pi]||UI.inPort+' '+pi:UI.inPort+' '+pi):(d.outL?d.outL[pi]||UI.outPort+' '+pi:UI.outPort+' '+pi);
    dot.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation();onPort(g.id,pt,pi);});
    $('canvas').appendChild(dot);
  };
  for(let i=0;i<d.inputs;i++)mk('in',i);
  for(let i=0;i<d.outputs;i++)mk('out',i);
}
function movePorts(g){
  const d=GDEFS[g.type];
  for(let i=0;i<d.inputs;i++){const p=pp(g,'in',i);const dot=document.querySelector(`.pdot[data-gid="${g.id}"][data-ptype="in"][data-pidx="${i}"]`);if(dot){dot.style.left=p.x+'px';dot.style.top=p.y+'px';}}
  for(let i=0;i<d.outputs;i++){const p=pp(g,'out',i);const dot=document.querySelector(`.pdot[data-gid="${g.id}"][data-ptype="out"][data-pidx="${i}"]`);if(dot){dot.style.left=p.x+'px';dot.style.top=p.y+'px';}}
}
function pressBtn(id){const g=gates.find(x=>x.id===id);if(!g)return;g.state=true;ui_update(id);propagate();}
function releaseBtn(id){const g=gates.find(x=>x.id===id);if(!g)return;g.state=false;ui_update(id);propagate();}
function toggleLev(id){const g=gates.find(x=>x.id===id);if(!g)return;g.state=!g.state;ui_update(id);propagate();}
function ui_update(id){
  const g=gates.find(x=>x.id===id);if(!g)return;
  if(g.type==='BUTTON'){const b=$('ibtn-'+id);if(b){b.className='toggle-btn '+(g.state?'on':'off');b.textContent=g.state?'● ON':'○ OFF';}}
  else{const t=$('lt-'+id),th=$('lth-'+id);if(t){t.style.background=g.state?'#166534':'#374151';t.style.borderColor=g.state?'#6f9b84':'#4b5563';}if(th){th.style.left=g.state?'28px':'3px';th.style.background=g.state?'#dbe8e0':'#6b7280';}}
}
function updateCfg(id,v){const g=gates.find(x=>x.id===id);if(g){g.cfg=v;if(getSelG()===id)renderProps();}}
function updateRangeField(id,f,v){const g=gates.find(x=>x.id===id);if(!g)return;g[f]=v;if(getSelG()===id)renderProps();}
function syncCfg(id,v){const g=gates.find(x=>x.id===id);if(!g)return;g.cfg=v;const i=$('cfg-'+id);if(i)i.value=v;}
function syncRangeEl(id,w,v){const el=$(w==='F'?'cfgF-'+id:'cfgT-'+id);if(el)el.value=v;}
function addGate(type){
  const wrap=$('canvas-wrap'),isTT=(type==='TIME_TRIGGER');
  const cx=-vpX/zoom+wrap.clientWidth/zoom/2,cy=-vpY/zoom+wrap.clientHeight/zoom/2;
  const g={id:mkid(),type,x:cx-GW/2+(Math.random()-.5)*60,y:cy-gh(type)/2+(Math.random()-.5)*40,
    cfg:(!isTT&&GDEFS[type].cfg)?'0':undefined,
    cfgFrom:isTT?'08:00':undefined,cfgTo:isTT?'22:00':undefined,
    state:false,_osc:false,_tPrev:false};
  gates.push(g);buildGateEl(g);
  selectedGates.clear();selectedGates.add(g.id);selW=null;
  updateSelVis();renderProps();propagate();
}
function delGate(id){
  wires=wires.filter(w=>{
    if(w.fGate===id||w.tGate===id){if(!wires.some(x=>x!==w&&x.wireId===w.wireId))usedW.delete(w.wireId);return false;}
    return true;
  });
  gates=gates.filter(g=>g.id!==id);
  $('gate-'+id)?.remove();
  document.querySelectorAll(`.pdot[data-gid="${id}"]`).forEach(x=>x.remove());
  selectedGates.delete(id);
  renderWires();propagate();
}
function onPort(gid,pt,pi){
  if(pt==='out'){
    const ex=wires.find(w=>w.fGate===gid&&w.fPort===pi);
    conn={gid,pi,sharedWireId:ex?ex.wireId:null};
    $('conn-hint').style.display='block';
    document.querySelectorAll('.pdot').forEach(d=>d.classList.remove('active'));
    document.querySelector(`.pdot[data-gid="${gid}"][data-ptype="out"][data-pidx="${pi}"]`)?.classList.add('active');
  } else if(pt==='in'&&conn){
    if(conn.gid===gid){cancelConn();return;}
    if(wires.some(w=>w.tGate===gid&&w.tPort===pi)){notify(UI.nPortBusy,'err');cancelConn();return;}
    let wid=conn.sharedWireId??nwid();
    if(!wid){notify(UI.nLimit,'err');cancelConn();return;}
    wires.push({id:mkid(),wireId:wid,fGate:conn.gid,fPort:conn.pi,tGate:gid,tPort:pi,powered:false});
    cancelConn();renderWires();propagate();notify(UI.nWireCreated+wid+UI.nWireCreatedSfx,'ok');
  } else cancelConn();
}
function cancelConn(){
  conn=null;$('conn-hint').style.display='none';
  document.querySelectorAll('.pdot.active').forEach(d=>d.classList.remove('active'));
}
function selectWire(wInternalId){selW=wInternalId;selectedGates.clear();updateSelVis();renderProps();renderWires();}
function delWire(wid){
  const w=wires.find(x=>x.id===wid);
  if(w&&!wires.some(x=>x.id!==wid&&x.wireId===w.wireId))usedW.delete(w.wireId);
  wires=wires.filter(x=>x.id!==wid);
  if(selW===wid){selW=null;renderProps();}
  renderWires();propagate();notify(UI.nWireDeleted,'ok');
}
async function delWireBus(wireId){
  if(!await window.trpConfirm('delete', UI.nDelConfirm+UI.nBusDeleted+wireId+UI.nDelConfirmSfx))return;
  const n=wires.filter(x=>x.wireId===wireId).length;
  wires=wires.filter(x=>x.wireId!==wireId);usedW.delete(wireId);selW=null;
  renderWires();propagate();renderProps();notify(UI.nBusDeleted+wireId+UI.nBusDeletedMid+n+UI.nBusDeletedSfx,'ok');
}

// ── SVG helper ──
function svgEl(tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  if(attrs)for(const[k,v]of Object.entries(attrs))el.setAttribute(k,String(v));
  return el;
}
function renderWiresSVG(){
  const layer=$('wire-layer');layer.innerHTML='';
  wires.forEach(w=>{
    const fg=gates.find(g=>g.id===w.fGate),tg=gates.find(g=>g.id===w.tGate);if(!fg||!tg)return;
    const fp=pp(fg,'out',w.fPort),tp=pp(tg,'in',w.tPort);
    const sel=w.id===selW,pow=w.powered;
    const grp=svgEl('g');
    grp.appendChild(svgEl('path',{d:bz(fp,tp),fill:'none',stroke:pow?'#166534':sel?'#1e3a5f':'#374151','stroke-width':pow?5.5:sel?4.5:3}));
    const wl=svgEl('path',{d:bz(fp,tp),fill:'none',stroke:pow?'#22c55e':sel?'#3b82f6':'#6b7280','stroke-width':pow?2.5:sel?2:1.5});
    if(pow)wl.setAttribute('filter','url(#glow-hi)');
    grp.appendChild(wl);
    if(pow){
      const fl=svgEl('path',{d:bz(fp,tp),fill:'none',stroke:'#facc15','stroke-width':'2.5','stroke-dasharray':'8 20',filter:'url(#glow-hi)'});
      fl.appendChild(svgEl('animate',{attributeName:'stroke-dashoffset',from:'28',to:'0',dur:'0.5s',repeatCount:'indefinite'}));
      grp.appendChild(fl);
    }
    layer.appendChild(grp);
  });
}
function updateWireBadgeStyles(){
  wires.forEach(w=>{
    const badge=document.querySelector(`.wire-badge[data-wid="${w.id}"]`);
    if(!badge)return;
    const sel=w.id===selW,pow=w.powered;
    badge.style.background=pow?'#052e16':sel?'#0c1a35':'#0d1117';
    badge.style.border=(pow||sel?'1.5px':'1px')+' solid '+(pow?'#16a34a':sel?'#1e3a5f':'#374151');
    badge.style.color=pow?'#6f9b84':sel?'#7895b3':'#9ca3af';
    badge.textContent='#'+w.wireId;
    const fg=gates.find(g=>g.id===w.fGate),tg=gates.find(g=>g.id===w.tGate);
    if(fg&&tg){const fp=pp(fg,'out',w.fPort),tp=pp(tg,'in',w.tPort);const mid=bzmid(fp,tp);badge.style.left=mid.x+'px';badge.style.top=mid.y+'px';}
  });
}
function syncWireBadges(){
  document.querySelectorAll('.wire-badge').forEach(el=>{
    const wid=parseInt(el.dataset.wid,10);if(!wires.find(w=>w.id===wid))el.remove();
  });
  wires.forEach(w=>{
    if(document.querySelector(`.wire-badge[data-wid="${w.id}"]`))return;
    const fg=gates.find(g=>g.id===w.fGate),tg=gates.find(g=>g.id===w.tGate);if(!fg||!tg)return;
    const id=w.id;
    const badge=document.createElement('div');badge.className='wire-badge';badge.dataset.wid=String(id);
    $('canvas').appendChild(badge);
    badge.addEventListener('mousedown',e=>{e.stopPropagation();e.preventDefault();});
    badge.addEventListener('click',e=>{e.stopPropagation();selectWire(id);});
  });
  updateWireBadgeStyles();
}
function renderWires(){renderWiresSVG();syncWireBadges();renderPreview();renderSelboxSVG();}
function renderPreview(){
  const prev=$('wire-preview');prev.innerHTML='';
  if(!conn)return;
  const fg=gates.find(g=>g.id===conn.gid);if(!fg)return;
  const fp=pp(fg,'out',conn.pi);
  prev.appendChild(svgEl('path',{d:bz(fp,mp),fill:'none',stroke:'#f59e0b','stroke-width':'2','stroke-dasharray':'7 5'}));
}
function renderSelboxSVG(){
  const sl=$('selbox-layer');sl.innerHTML='';
  if(!isSelboxing||!sbStart||!sbNow)return;
  const x=Math.min(sbStart.x,sbNow.x),y=Math.min(sbStart.y,sbNow.y);
  const w=Math.abs(sbNow.x-sbStart.x),h=Math.abs(sbNow.y-sbStart.y);
  sl.appendChild(svgEl('rect',{x,y,width:w,height:h,fill:'rgba(124,58,237,0.07)',stroke:'#7c3aed','stroke-width':'1.5','stroke-dasharray':'6 3'}));
}
function updateSelVis(){
  document.querySelectorAll('.gate-node').forEach(el=>el.classList.remove('sel1','selm'));
  if(selectedGates.size===1)$('gate-'+[...selectedGates][0])?.classList.add('sel1');
  else if(selectedGates.size>1)selectedGates.forEach(id=>$('gate-'+id)?.classList.add('selm'));
  const bar=$('sel-bar');
  if(selectedGates.size>1){bar.style.display='block';bar.textContent=UI.selBarTpl.replace('{n}',selectedGates.size);}
  else bar.style.display='none';
}
function isCanvasBg(t){return t===$('canvas-wrap')||t.id==='cvp'||t.id==='canvas'||t.id==='wire-svg'||t.tagName==='svg'||t.tagName==='g';}

// ── Mouse events ──
$('canvas-wrap').addEventListener('mousedown',e=>{
  if(e.button!==0)return;
  if(!isCanvasBg(e.target))return;
  if(toolMode==='pan'||spaceHeld){
    isPanning=true;panStart={cx:e.clientX,cy:e.clientY,vx:vpX,vy:vpY};
    $('canvas-wrap').classList.add('panning');
  } else {
    const pos=clientToCanvas(e.clientX,e.clientY);
    isSelboxing=true;sbStart={...pos};sbNow={...pos};
    if(!e.shiftKey)selectedGates.clear();updateSelVis();
  }
});
$('canvas-wrap').addEventListener('mousemove',e=>{
  const pos=clientToCanvas(e.clientX,e.clientY);mp={...pos};
  if(isPanning&&panStart){vpX=panStart.vx+(e.clientX-panStart.cx);vpY=panStart.vy+(e.clientY-panStart.cy);applyVP();return;}
  if(isSelboxing&&sbStart){sbNow={...pos};renderSelboxSVG();return;}
  if(drag){
    if(drag.type==='single'){
      const g=gates.find(x=>x.id===drag.gid);if(!g)return;
      g.x=Math.max(0,pos.x-drag.ox);g.y=Math.max(0,pos.y-drag.oy);
      const el=$('gate-'+g.id);if(el){el.style.left=g.x+'px';el.style.top=g.y+'px';}
      movePorts(g);
    } else {
      selectedGates.forEach(id=>{
        const g=gates.find(x=>x.id===id);if(!g)return;
        const off=drag.offsets[id];if(!off)return;
        g.x=Math.max(0,pos.x-off.ox);g.y=Math.max(0,pos.y-off.oy);
        const el=$('gate-'+id);if(el){el.style.left=g.x+'px';el.style.top=g.y+'px';}
        movePorts(g);
      });
    }
    renderWires();
  }
  if(conn)renderPreview();
});
$('canvas-wrap').addEventListener('mouseup',e=>{
  if(isPanning){isPanning=false;panStart=null;$('canvas-wrap').classList.remove('panning');}
  if(isSelboxing&&sbStart&&sbNow){
    const x1=Math.min(sbStart.x,sbNow.x),y1=Math.min(sbStart.y,sbNow.y);
    const x2=Math.max(sbStart.x,sbNow.x),y2=Math.max(sbStart.y,sbNow.y);
    if(x2-x1>5||y2-y1>5){
      gates.forEach(g=>{if(g.x<x2&&g.x+GW>x1&&g.y<y2&&g.y+gh(g.type)>y1)selectedGates.add(g.id);});
      _justSelboxed=true;
    }
    isSelboxing=false;sbStart=null;sbNow=null;updateSelVis();renderSelboxSVG();renderProps();
  }
  if(drag){if(drag.type==='single')$('gate-'+(drag.gid||''))?.classList.remove('dragging');drag=null;}
});
$('canvas-wrap').addEventListener('mouseleave',e=>{
  if(isPanning){isPanning=false;panStart=null;$('canvas-wrap').classList.remove('panning');}
  if(drag){if(drag.type==='single')$('gate-'+(drag.gid||''))?.classList.remove('dragging');drag=null;}
  if(isSelboxing){isSelboxing=false;sbStart=null;sbNow=null;renderSelboxSVG();}
});
$('canvas-wrap').addEventListener('click',e=>{
  if(drag)return;
  if(_justSelboxed){_justSelboxed=false;return;}
  if(!isCanvasBg(e.target))return;
  const pos=clientToCanvas(e.clientX,e.clientY);
  const hit=wireAtPoint(pos.x,pos.y);
  if(hit){selW=hit.id;selectedGates.clear();updateSelVis();renderProps();renderWires();return;}
  if(!e.shiftKey){selectedGates.clear();selW=null;}
  updateSelVis();renderWires();renderProps();cancelConn();
});
$('canvas-wrap').addEventListener('wheel',e=>{
  e.preventDefault();
  const r=$('canvas-wrap').getBoundingClientRect();
  if(e.ctrlKey||e.metaKey)setZoom(zoom-(e.deltaY>0?.1:-.1),e.clientX-r.left,e.clientY-r.top);
  else{vpX-=e.deltaX;vpY-=e.deltaY;applyVP();}
},{passive:false});
document.addEventListener('keydown',e=>{
  if(e.key===' '&&document.activeElement.tagName!=='INPUT'){
    e.preventDefault();spaceHeld=true;$('canvas-wrap').className='cw-pan'+(isPanning?' panning':'');
  }
  if(e.key==='s'&&document.activeElement.tagName!=='INPUT'&&!e.ctrlKey)setMode('select');
  if(e.key==='Escape'){cancelConn();selectedGates.clear();selW=null;updateSelVis();renderWires();renderProps();}
  if((e.key==='Delete'||e.key==='Backspace')&&document.activeElement.tagName!=='INPUT'){
    const cnt=selectedGates.size;
    if(cnt>0){[...selectedGates].forEach(id=>delGate(id));selectedGates.clear();if(cnt>1)notify(UI.nDeleted+cnt,'ok');}
    if(selW!==null)delWire(selW);
    updateSelVis();renderProps();
  }
  if(e.key==='a'&&(e.ctrlKey||e.metaKey)&&document.activeElement.tagName!=='INPUT'){
    e.preventDefault();gates.forEach(g=>selectedGates.add(g.id));selW=null;
    updateSelVis();renderProps();notify(UI.nSelAll+selectedGates.size,'ok');
  }
});
document.addEventListener('keyup',e=>{
  if(e.key===' '){spaceHeld=false;$('canvas-wrap').className=toolMode==='pan'?'cw-pan':'cw-sel';}
});

// ── Props panel ──
function ddesc(df){
  if(!df)return'';
  return`<div class="desc-block"><div class="dtitle">${df.title}</div>${df.rows.map(r=>`<div class="drow"><span class="dk">${r.k}</span><span class="dv">${r.v}</span></div>`).join('')}${df.note?`<div class="dnote">${df.note}</div>`:''}</div>`;
}
function renderProps(){
  const panel=$('props-content');
  if(selectedGates.size>1){
    const types=[...new Set([...selectedGates].map(id=>{const g=gates.find(x=>x.id===id);return g?GDEFS[g.type].label:'?';}))];
    const wc=wires.filter(w=>selectedGates.has(w.fGate)||selectedGates.has(w.tGate)).length;
    panel.innerHTML=`<div class="multi-box">
      <div class="multi-count">${selectedGates.size}</div>
      <div class="multi-lbl">${UI.multiSel}</div>
      <div style="font-size:8px;color:#7c3aed;margin-bottom:3px">${types.join(', ')}</div>
      <div style="font-size:8px;color:#4b5563">${UI.multiWires} ${wc}</div>
    </div>
    <button class="prop-del-btn" onclick="delSelected()">${UI.multiDel} (${selectedGates.size})</button>
    <button class="prop-violet-btn" onclick="selectedGates.clear();updateSelVis();renderProps()">${UI.multiDesel}</button>
    <div style="font-size:7.5px;color:#374151;line-height:2.2;margin-top:7px">${UI.multiHint.replace(/\n/g,'<br>')}</div>`;
    return;
  }
  if(selW!==null){
    const w=wires.find(x=>x.id===selW);if(!w){panel.innerHTML='';return;}
    const fg=gates.find(g=>g.id===w.fGate),tg=gates.find(g=>g.id===w.tGate);
    const bc=wires.filter(x=>x.wireId===w.wireId).length;
    const wIid=w.id;
    panel.innerHTML='';
    const sr=document.createElement('div');sr.className='prop-row';
    sr.innerHTML=`<div class="prop-label">${UI.propWireSel}</div>
      <span class="prop-badge" style="background:${w.powered?'#052e16':'#111827'};border:1.5px solid ${w.powered?'#16a34a':'#374151'};color:${w.powered?'#6f9b84':'#6b7280'}">
        ${w.powered?UI.propPowered:UI.propNoPower}</span>`;
    panel.appendChild(sr);
    const idBox=document.createElement('div');
    idBox.style.cssText='background:#0a0e18;border:1.5px solid #1e3a5f;border-radius:8px;padding:10px;margin-bottom:10px';
    idBox.innerHTML=`<div style="font-size:8px;color:#7895b3;text-transform:uppercase;letter-spacing:1px;margin-bottom:5px;font-weight:800">${UI.propWireIdTitle}</div>
      <div style="font-size:9px;color:#4b5563;margin-bottom:6px">${UI.propCurrent} <b style="color:#9ca3af;font-family:Courier New,monospace">#${w.wireId}</b></div>`;
    const idRow=document.createElement('div');idRow.style.cssText='display:flex;gap:5px;align-items:center';
    const inp=document.createElement('input');
    inp.type='text';inp.inputMode='numeric';inp.value=String(w.wireId);inp.id='wii';
    inp.style.cssText='flex:1;background:#111827;border:2px solid #1e3a5f;color:#93c5fd;font-family:"Courier New",monospace;font-size:15px;font-weight:800;text-align:center;border-radius:5px;padding:5px 4px;outline:none;min-width:0';
    inp.addEventListener('focus',()=>{inp.style.borderColor='#3b82f6';inp.select();});
    inp.addEventListener('blur',()=>{inp.style.borderColor='#1e3a5f';});
    inp.addEventListener('mousedown',e=>e.stopPropagation());
    inp.addEventListener('click',e=>e.stopPropagation());
    inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();applyWireId(wIid);}});
    const applyBtn=document.createElement('button');
    applyBtn.textContent=UI.propApplyBtn;
    applyBtn.style.cssText='padding:7px 10px;border-radius:5px;cursor:pointer;font-size:11px;font-weight:800;background:#30465f;border:2px solid #3b82f6;color:#93c5fd;font-family:inherit;white-space:nowrap;flex-shrink:0';
    applyBtn.addEventListener('mousedown',e=>e.stopPropagation());
    applyBtn.addEventListener('click',e=>{e.stopPropagation();applyWireId(wIid);});
    idRow.appendChild(inp);idRow.appendChild(applyBtn);idBox.appendChild(idRow);
    const hint=document.createElement('div');hint.style.cssText='font-size:7.5px;color:#374151;margin-top:5px';
    hint.textContent=UI.wireIdHint;idBox.appendChild(hint);
    panel.appendChild(idBox);
    if(bc>1){const br=document.createElement('div');br.className='prop-row';br.innerHTML=`<div class="prop-label" style="color:#6d9b96">${UI.propBusN} ${bc} ${UI.propRecvs}</div>`;panel.appendChild(br);}
    const srcR=document.createElement('div');srcR.className='prop-row';
    srcR.innerHTML=`<div class="prop-label">${UI.propSource}</div><div style="font-size:9.5px;color:#6b7280">${fg?GDEFS[fg.type].label+' #'+fg.id:'?'} (${UI.propOut}${w.fPort})</div>`;panel.appendChild(srcR);
    const tgtR=document.createElement('div');tgtR.className='prop-row';
    tgtR.innerHTML=`<div class="prop-label">${UI.propTarget}</div><div style="font-size:9.5px;color:#6b7280">${tg?GDEFS[tg.type].label+' #'+tg.id:'?'} (${UI.propIn_}${w.tPort})</div>`;panel.appendChild(tgtR);
    const db=document.createElement('button');db.className='prop-del-btn';db.textContent=UI.propDelWire;
    db.addEventListener('mousedown',e=>e.stopPropagation());db.addEventListener('click',e=>{e.stopPropagation();delWire(wIid);});panel.appendChild(db);
    if(bc>1){
      const bb=document.createElement('button');bb.className='prop-del-btn';
      bb.style.cssText='background:#1c0a2d;border-color:#6d28d9;color:#c4b5fd';
      bb.textContent=UI.propDelBus+w.wireId;
      bb.addEventListener('mousedown',e=>e.stopPropagation());bb.addEventListener('click',e=>{e.stopPropagation();delWireBus(w.wireId);});panel.appendChild(bb);
    }
    return;
  }
  const selG=getSelG();
  if(selG!==null){
    const g=gates.find(x=>x.id===selG);if(!g){panel.innerHTML='';return;}
    const d=GDEFS[g.type],cc=wires.filter(w=>w.fGate===g.id||w.tGate===g.id).length;
    const op=(gOut[g.id]||[])[0];
    panel.innerHTML=`
      <div class="prop-row"><div class="prop-label">${UI.propElement}</div>
        <span class="prop-badge" style="background:${d.hb};border:1.5px solid ${d.hd};color:${d.hc}">${d.label}</span></div>
      <div class="prop-row"><div class="prop-label">${UI.propBlockId}</div>
        <div style="display:flex;gap:4px;align-items:center">
          <input class="prop-input" id="gid-inp" type="number" min="1" max="99999" value="${g.id}" style="width:72px"
            onmousedown="event.stopPropagation()" onkeydown="if(event.key==='Enter')applyGateId()">
          <button class="prop-apply-btn" style="width:auto;padding:5px 7px;margin:0" onclick="applyGateId()">✔</button>
        </div></div>
      ${g.type!=='LAMP'?`<div class="prop-row"><div class="prop-label">${UI.propOutSig}</div>
        <span class="prop-badge" style="background:${op?'#052e16':'#111827'};border:1.5px solid ${op?'#16a34a':'#374151'};color:${op?'#6f9b84':'#6b7280'}">
          ${op?UI.propHigh:UI.propLow}</span></div>`:''}
      ${g.type==='LAMP'?`<div class="prop-row"><div class="prop-label">${UI.propLampLbl}</div>
        <span class="prop-badge" style="background:${op?'#554b30':'#111827'};border:1.5px solid ${op?'#f59e0b':'#374151'};color:${op?'#baa65b':'#6b7280'}">
          ${op?UI.propLampOn:UI.propLampOff}</span></div>`:''}
      ${g.type==='TIME_TRIGGER'?`
        <div class="prop-row"><div class="prop-label">${UI.propTimeNow}</div>
          <span style="font-size:11px;color:#6d9b96;font-weight:800;font-family:'Courier New',monospace">${secToHHMM(simStartSec+simTime)}</span></div>
        <div class="prop-row"><div class="prop-label">${UI.propActFrom}</div>
          <input class="prop-input" value="${g.cfgFrom||'08:00'}" placeholder="HH:MM" maxlength="5"
            onmousedown="event.stopPropagation()" oninput="updateRangeField(${g.id},'cfgFrom',this.value);syncRangeEl(${g.id},'F',this.value)"></div>
        <div class="prop-row"><div class="prop-label">${UI.propActTo}</div>
          <input class="prop-input" value="${g.cfgTo||'22:00'}" placeholder="HH:MM" maxlength="5"
            onmousedown="event.stopPropagation()" oninput="updateRangeField(${g.id},'cfgTo',this.value);syncRangeEl(${g.id},'T',this.value)"></div>`:''}
      <div class="prop-row"><div class="prop-label">${UI.propConns}</div>
        <div style="font-size:11px;color:#3b82f6;font-weight:700">${cc}</div></div>
      ${d.cfg?`<div class="prop-row"><div class="prop-label">${d.cfgLabel}</div>
        <input class="prop-input" value="${g.cfg??'0'}" onmousedown="event.stopPropagation()" oninput="syncCfg(${g.id},this.value)"></div>`:''}
      ${ddesc(d.df)}
      <button class="prop-del-btn" onclick="delGate(${g.id})">${UI.propDelEl}</button>
      <div style="margin-top:6px;font-size:7.5px;color:#374151;line-height:2">${UI.propShiftClk}<br>${UI.propDelKey}</div>`;
    return;
  }
  const defLines=UI.defSel.split('\n').join('<br>');
  const hintLines=UI.defHint.split('\n').map(l=>`<span style="display:block">${l}</span>`).join('');
  panel.innerHTML=`<div style="color:#374151;font-size:10.5px;text-align:center;margin-top:20px;line-height:2.4">
    ${defLines}<br>
    <span style="font-size:8px;color:#4b5563;display:block;margin-top:6px;line-height:2">${hintLines}</span></div>`;
}
function delSelected(){
  const cnt=selectedGates.size;[...selectedGates].forEach(id=>delGate(id));
  selectedGates.clear();updateSelVis();renderProps();if(cnt>1)notify(UI.nDeleted+cnt,'ok');
}
function applyGateId(){
  const inp=$('gid-inp');if(!inp)return;
  const n=parseInt(inp.value,10),selG=getSelG();
  if(!n||n<1||n>99999){notify(UI.nIdRange,'err');return;}
  if(gates.some(x=>x.id!==selG&&x.id===n)){notify('ID '+n+UI.nIdTaken,'err');return;}
  const g=gates.find(x=>x.id===selG);if(!g)return;
  const old=g.id;g.id=n;
  const el=$('gate-'+old);
  if(el){
    el.id='gate-'+n;
    el.querySelector('.gate-del-btn')?.setAttribute('onclick',`event.stopPropagation();delGate(${n})`);
    [`ibtn-${old}`,`lt-${old}`,`lth-${old}`,`cfg-${old}`,`cfgF-${old}`,`cfgT-${old}`,`tt-cur-${old}`,`lamp-bulb-${old}`,`lamp-lbl-${old}`]
      .forEach(oid=>{const e2=el.querySelector('#'+oid);if(e2)e2.id=oid.replace(String(old),String(n));});
  }
  document.querySelectorAll(`.pdot[data-gid="${old}"]`).forEach(d=>d.dataset.gid=String(n));
  wires.forEach(w=>{if(w.fGate===old)w.fGate=n;if(w.tGate===old)w.tGate=n;});
  if(gOut[old]!==undefined){gOut[n]=gOut[old];delete gOut[old];}
  if(n>=_id)_id=n+1;
  selectedGates.delete(old);selectedGates.add(n);
  renderWires();renderProps();notify(UI.nIdChanged+n,'ok');
}
function applyWireId(internalId){
  const wIntId=(internalId!==undefined)?internalId:selW;
  const inp=$('wii');if(!inp)return;
  const n=parseInt(inp.value.trim(),10);
  if(isNaN(n)||n<1||n>9999){notify(UI.nIdRange,'err');inp.focus();return;}
  const w=wires.find(x=>x.id===wIntId);
  if(!w){notify(UI.nWireNotFound,'err');return;}
  if(n===w.wireId){notify(UI.nWireUnchgd,'ok');return;}
  if(usedW.has(n)){
    const conflict=wires.find(x=>x.wireId===n&&(x.fGate!==w.fGate||x.fPort!==w.fPort));
    if(conflict){notify(UI.nWireOtherSrc+n+UI.nWireOtherSrcSfx,'err');return;}
  }
  const oldId=w.wireId;
  const sameOutput=wires.filter(x=>x.fGate===w.fGate&&x.fPort===w.fPort);
  sameOutput.forEach(x=>{x.wireId=n;});
  if(!wires.some(x=>!sameOutput.includes(x)&&x.wireId===oldId))usedW.delete(oldId);
  usedW.add(n);selW=w.id;
  renderWires();renderProps();notify(UI.nWireIdOk+n+UI.nWireIdOkMid+sameOutput.length+UI.nWireIdOkSfx,'ok');
}
function clearAll(silent){
  gates=[];wires=[];usedW.clear();_id=1;gOut={};
  selectedGates.clear();selW=null;drag=null;conn=null;
  isPanning=false;isSelboxing=false;_justSelboxed=false;
  document.querySelectorAll('.gate-node,.pdot,.wire-badge').forEach(x=>x.remove());
  $('wire-layer').innerHTML='';$('wire-preview').innerHTML='';$('selbox-layer').innerHTML='';
  $('conn-hint').style.display='none';
  updateSelVis();renderProps();if(!silent)notify(UI.nCanvasCleared,'ok');
}

// ── Modal helpers ──
function openModal(id){$(id).classList.add('open');}
function closeModal(id){$(id).classList.remove('open');}
document.querySelectorAll('.modal-overlay').forEach(m=>{m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open');});});

// ── localStorage save/load (replaces GAS) ──
function lsGetAll(){try{return JSON.parse(localStorage.getItem(UI.LS_KEY)||'{}')}catch{return{}}}
function lsSetAll(d){localStorage.setItem(UI.LS_KEY,JSON.stringify(d))}

function openSaveModal(){openModal('modal-save');setTimeout(()=>$('save-name-inp').focus(),80);}
function doSaveCircuit(){
  const name=$('save-name-inp').value.trim();
  if(!name){notify(UI.nSaveEnterName,'err');return;}
  if(!gates.length){notify(UI.nSaveEmpty,'err');return;}
  try{
    const compressed=cStr(JSON.stringify({gates,wires},null,0));
    const all=lsGetAll();all[name]=compressed;lsSetAll(all);
    closeModal('modal-save');$('save-name-inp').value='';
    notify('«'+name+'»'+UI.nSaved,'ok');
  }catch(e){notify(UI.nSaveErr+e.message,'err');}
}
$('save-name-inp').addEventListener('keydown',e=>{if(e.key==='Enter')doSaveCircuit();});

function openLoadModal(){openModal('modal-load');refreshCircuitsList();}
function refreshCircuitsList(){
  const list=$('circuits-list');list.innerHTML='';
  const saved=lsGetAll();const names=Object.keys(saved);
  if(!names.length){list.innerHTML=`<div style="text-align:center;color:#4b5563;font-size:11px;padding:14px">${UI.nNoCircuits}</div>`;return;}
  names.forEach(name=>{
    const item=document.createElement('div');item.className='circuit-item';
    item.innerHTML=`<span class="circuit-item-name">${name}</span><div style="display:flex;gap:4px">
      <button class="cib cib-blue" onclick="doLoadCircuit('${name.replace(/'/g,"\\'")}')">⬆ ${UI.nLoadBtn.replace('⬆ ','')}</button>
      <button class="cib cib-red" onclick="doDeleteCircuit('${name.replace(/'/g,"\\'")}')">✕</button></div>`;
    list.appendChild(item);
  });
}
function doLoadCircuit(name){
  const all=lsGetAll();const compressed=all[name];
  if(!compressed){notify(UI.nLoadErr+'not found','err');return;}
  try{
    const d=JSON.parse(dStr(compressed));
    clearAll(true);
    (d.gates||[]).forEach(g=>{
      g._tPrev=g._tPrev||false;g._osc=g._osc||false;
      if(g.type==='TIME_TRIGGER'){g.cfgFrom=g.cfgFrom||'08:00';g.cfgTo=g.cfgTo||'22:00';}
      gates.push(g);if(g.id>=_id)_id=g.id+1;buildGateEl(g);
    });
    (d.wires||[]).forEach(w=>{wires.push(w);usedW.add(w.wireId);if(w.id>=_id)_id=w.id+1;});
    renderWires();propagate();closeModal('modal-load');notify('«'+name+'»'+UI.nLoaded,'ok');
  }catch(e){notify(UI.nLoadErr+e.message,'err');}
}
async function doDeleteCircuit(name){
  if(!await window.trpConfirm('delete', UI.nDelConfirm+name+UI.nDelConfirmSfx))return;
  const all=lsGetAll();delete all[name];lsSetAll(all);
  notify('«'+name+'»'+UI.nDeleted2,'ok');refreshCircuitsList();
}
function doExportCircuits(){
  const all=lsGetAll();
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(all,null,2)],{type:'application/json'}));
  a.download='circuits.json';a.click();notify(UI.nExportDone,'ok');
}
function doImportCircuits(){
  const file=$('import-file').files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const data=JSON.parse(e.target.result);
      const all=lsGetAll();Object.assign(all,data);lsSetAll(all);
      $('import-file').value='';notify(UI.nImportDone,'ok');refreshCircuitsList();
    }catch{notify(UI.nImportErr,'err');}
  };
  reader.readAsText(file);
}

let _nt;
function notify(m,t){const e=$('notif');e.textContent=m;e.className='show '+t;clearTimeout(_nt);_nt=setTimeout(()=>e.className='',2600);}
applyVP();renderProps();
TrpNativeEditor.circuitMenus();
