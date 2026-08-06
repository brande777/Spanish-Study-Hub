const STORAGE_KEY = 'studyHubProgressV1';

const defaultProgress = {
  xp: 0,
  streak: 1,
  lastStudyDate: null,
  studied: {},
  correct: {},
  wrong: {},
  sessions: 0,
  theme: 'light'
};

const state = {
  data: null,
  courseId: 'spanish-1',
  unitId: null,
  view: 'home',
  progress: loadProgress(),
  cardIndex: 0,
  revealed: false,
  quiz: null,
  match: null,
  speed: null
};

function loadProgress() {
  try { return { ...defaultProgress, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; }
  catch { return { ...defaultProgress }; }
}
function saveProgress() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress)); }
function today() { return new Date().toISOString().slice(0,10); }
function shuffle(arr) { return [...arr].sort(() => Math.random() - .5); }
function normalize(s='') { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9;/ ]/g,'').trim(); }
function acceptedAnswers(value) { return value.split(/[;/]/).map(normalize).map(v => v.replace(/\/a/g,'').replace(/\/o/g,'')).filter(Boolean); }
function currentCourse() { return state.data.courses.find(c => c.id === state.courseId); }
function currentUnit() { return currentCourse().units.find(u => u.id === state.unitId) || currentCourse().units[0]; }
function allItems() { return currentCourse().units.flatMap(u => u.items.map((item, i) => ({...item, key:`${u.id}:${i}`, unitId:u.id}))); }
function unitItems() { return currentUnit().items.map((item, i) => ({...item, key:`${currentUnit().id}:${i}`})); }
function mastery(key) {
  const c = state.progress.correct[key] || 0, w = state.progress.wrong[key] || 0;
  return Math.max(0, Math.min(100, Math.round((c * 25) - (w * 8))));
}
function courseMastery() {
  const items = allItems();
  return items.length ? Math.round(items.reduce((a,i)=>a+mastery(i.key),0)/items.length) : 0;
}
function record(item, correct, xp=10) {
  const bucket = correct ? 'correct' : 'wrong';
  state.progress[bucket][item.key] = (state.progress[bucket][item.key] || 0) + 1;
  state.progress.studied[item.key] = (state.progress.studied[item.key] || 0) + 1;
  if (correct) state.progress.xp += xp;
  state.progress.lastStudyDate = today();
  state.progress.sessions += 1;
  saveProgress();
}
function toast(msg) {
  const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.append(t); setTimeout(()=>t.remove(),1800);
}

function shell(content) {
  const views = [['home','⌂ Home'],['flashcards','▱ Flashcards'],['learn','✦ Learn Mode'],['quiz','? Quiz'],['matching','⧉ Matching'],['speed','⚡ Speed Challenge'],['progress','★ Progress'],['parent','▦ Parent Dashboard']];
  return `<div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <div class="brand"><div class="brand-mark">🎓</div><div><h1>Study Hub</h1><small>Learn smarter</small></div></div>
      <nav class="nav">${views.map(([id,label])=>`<button data-view="${id}" class="${state.view===id?'active':''}">${label}</button>`).join('')}</nav>
      <div class="sidebar-footer">
        <button class="small-btn" id="themeBtn">${state.progress.theme==='dark'?'☀ Light mode':'☾ Dark mode'}</button>
        <button class="small-btn danger" id="resetBtn">Reset progress</button>
      </div>
    </aside>
    <main class="main">
      <header class="topbar">
        <div><button class="small-btn mobile-menu" id="menuBtn">☰</button><div class="eyebrow">${currentCourse().title}</div><h2>${viewTitle()}</h2></div>
        <div class="top-actions"><select class="select" id="unitSelect">${currentCourse().units.map(u=>`<option value="${u.id}" ${u.id===state.unitId?'selected':''}>${u.title}</option>`).join('')}</select></div>
      </header>
      ${content}
    </main>
  </div>`;
}
function viewTitle(){ return ({home:'Your learning dashboard',flashcards:'Flashcards',learn:'Adaptive Learn Mode',quiz:'Randomized Quiz',matching:'Matching Game',speed:'Speed Challenge',progress:'Progress & Achievements',parent:'Parent Dashboard'})[state.view]; }

function homeView() {
  const total=allItems().length, studied=Object.keys(state.progress.studied).length, pct=courseMastery();
  return `<section class="grid stats">
    ${stat('🔥','Study streak',`${state.progress.streak} day${state.progress.streak===1?'':'s'}`)}
    ${stat('⚡','Total XP',state.progress.xp)}
    ${stat('✅','Words practiced',`${studied}/${total}`)}
    ${stat('🎯','Course mastery',`${pct}%`)}
  </section>
  <section class="card hero"><div><div class="eyebrow">Today’s mission</div><h3>Build confidence one word at a time.</h3><p>Start with adaptive practice. Missed and low-mastery words appear more often.</p><div class="hero-actions"><button class="primary" data-view="learn">Start learning</button><button class="secondary" data-view="flashcards">Review flashcards</button></div></div><div class="progress-ring" style="--pct:${pct}"><strong>${pct}%</strong></div></section>
  <div class="section-title"><div><h3>Spanish I units</h3><p>Vocabulary is stored separately so new units can be added without changing the app.</p></div></div>
  <section class="grid unit-grid">${currentCourse().units.map(unitCard).join('')}</section>`;
}
function stat(icon,label,value){ return `<article class="card stat"><span>${icon} ${label}</span><strong>${value}</strong></article>`; }
function unitCard(u){
  const items=u.items.map((item,i)=>({...item,key:`${u.id}:${i}`}));
  const pct=Math.round(items.reduce((a,i)=>a+mastery(i.key),0)/items.length);
  return `<article class="card unit-card"><div class="eyebrow">${u.items.length} words</div><h3>${u.title}</h3><p>${u.subtitle}</p><div class="unit-meta"><span>Mastery</span><b>${pct}%</b></div><div class="meter"><div style="width:${pct}%"></div></div><div class="hero-actions"><button class="primary choose-unit" data-unit="${u.id}" data-go="flashcards">Study</button><button class="secondary choose-unit" data-unit="${u.id}" data-go="quiz">Quiz</button></div></article>`;
}

function flashcardsView() {
  const items=unitItems(), item=items[state.cardIndex % items.length];
  return `<div class="study-wrap"><div class="toolbar"><span>${state.cardIndex+1} of ${items.length}</span><button class="secondary" id="shuffleCards">Shuffle</button></div>
  <section class="card flashcard" id="flashcard"><div><div class="eyebrow">English → Spanish</div><div class="term">${item.en}</div>${state.revealed?`<div class="answer">${item.es}</div>`:`<div class="hint">Tap the card or reveal the answer</div>`}</div></section>
  <div class="card-controls">${state.revealed?`<button class="danger rate" data-correct="false">Needs practice</button><button class="primary rate" data-correct="true">Got it</button>`:`<button class="primary" id="revealBtn">Reveal answer</button>`}<button class="secondary" id="nextCard">Next</button></div></div>`;
}

function weightedLearnItems(){
  return unitItems().sort((a,b)=>(mastery(a.key)+Math.random()*35)-(mastery(b.key)+Math.random()*35));
}
function learnView(){
  if(!state.quiz || state.quiz.mode!=='learn') state.quiz=makeQuestion('learn');
  return questionView(state.quiz,'Adaptive practice emphasizes missed words.');
}
function quizView(){
  if(!state.quiz || state.quiz.mode!=='quiz') state.quiz=makeQuestion('quiz');
  return questionView(state.quiz,'Questions mix multiple choice and typing.');
}
function makeQuestion(mode){
  const pool=mode==='learn'?weightedLearnItems():shuffle(unitItems());
  const item=pool[0], typing=Math.random()<.45;
  if(typing) return {mode,type:'typing',item,answered:false};
  const distractors=shuffle(unitItems().filter(i=>i.key!==item.key)).slice(0,3).map(i=>i.es);
  return {mode,type:'choice',item,options:shuffle([item.es,...distractors]),answered:false};
}
function questionView(q,subtitle){
  return `<div class="study-wrap"><section class="card"><div class="eyebrow">${q.type==='typing'?'Type the answer':'Choose the answer'}</div><h3 style="font-size:34px;margin-top:12px">${q.item.en}</h3><p>${subtitle}</p>
  ${q.type==='choice'?`<div class="quiz-options">${q.options.map(o=>`<button class="option quiz-option" data-answer="${encodeURIComponent(o)}">${o}</button>`).join('')}</div>`:`<div class="input-row"><input id="typingAnswer" autocomplete="off" placeholder="Type the Spanish translation"><button class="primary" id="checkTyping">Check</button></div>`}
  <div class="feedback" id="feedback">${q.feedback||''}</div>
  ${q.answered?`<button class="primary" id="nextQuestion">Next question</button>`:''}
  </section></div>`;
}

function matchingView(){
  if(!state.match) startMatch();
  const m=state.match;
  return `<div class="study-wrap"><section class="card"><div class="toolbar"><span>Matches: ${m.matched.length}/${m.pairs.length}</span><span>${m.moves} moves</span></div><div class="match-grid"><div>${m.left.map(x=>matchButton(x,'left',m)).join('')}</div><div>${m.right.map(x=>matchButton(x,'right',m)).join('')}</div></div>${m.matched.length===m.pairs.length?`<div class="feedback">🎉 Complete! +50 XP</div><button class="primary" id="restartMatch">Play again</button>`:''}</section></div>`;
}
function startMatch(){
  const pairs=shuffle(unitItems()).slice(0,6).map((x,i)=>({...x,pair:i}));
  state.match={pairs,left:shuffle(pairs.map(x=>({id:`l${x.pair}`,pair:x.pair,text:x.en}))),right:shuffle(pairs.map(x=>({id:`r${x.pair}`,pair:x.pair,text:x.es}))),selected:null,matched:[],moves:0,rewarded:false};
}
function matchButton(x,side,m){ return `<button class="match-item ${m.selected?.id===x.id?'selected':''} ${m.matched.includes(x.pair)?'matched':''}" data-match-id="${x.id}" data-side="${side}" data-pair="${x.pair}">${x.text}</button>`; }

function speedView(){
  if(!state.speed) state.speed={active:false,time:60,score:0,q:makeQuestion('speed')};
  const s=state.speed;
  return `<div class="study-wrap"><section class="card"><div class="toolbar"><strong>⏱ ${s.time}s</strong><strong>Score: ${s.score}</strong></div>${!s.active?`<div style="text-align:center;padding:40px"><h3>Answer as many as you can in 60 seconds.</h3><button class="primary" id="startSpeed">Start challenge</button></div>`:`<div><div class="eyebrow">Type the Spanish word</div><h3 style="font-size:36px">${s.q.item.en}</h3><div class="input-row"><input id="speedAnswer" autofocus><button class="primary" id="submitSpeed">Submit</button></div></div>`}</section></div>`;
}

function progressView(){
  const badges=[
    ['🌱','First Step','Practice your first word',Object.keys(state.progress.studied).length>=1],
    ['⚡','100 XP','Earn 100 experience points',state.progress.xp>=100],
    ['🧠','Word Collector','Practice 25 different words',Object.keys(state.progress.studied).length>=25],
    ['🏆','Mastery Maker','Reach 50% course mastery',courseMastery()>=50]
  ];
  const missed=allItems().filter(i=>(state.progress.wrong[i.key]||0)>0).sort((a,b)=>(state.progress.wrong[b.key]||0)-(state.progress.wrong[a.key]||0)).slice(0,10);
  return `<section class="grid stats">${stat('⚡','XP',state.progress.xp)}${stat('🎯','Mastery',`${courseMastery()}%`)}${stat('📖','Sessions',state.progress.sessions)}${stat('🔥','Streak',state.progress.streak)}</section><div class="section-title"><h3>Achievement badges</h3></div><section class="grid badges">${badges.map(b=>`<article class="card badge-card ${b[3]?'unlocked':''}"><div class="badge-icon">${b[0]}</div><h3>${b[1]}</h3><p>${b[2]}</p></article>`).join('')}</section><div class="section-title"><h3>Words to review</h3></div><section class="card">${missed.length?`<table class="table"><tr><th>English</th><th>Spanish</th><th>Misses</th><th>Mastery</th></tr>${missed.map(i=>`<tr><td>${i.en}</td><td>${i.es}</td><td>${state.progress.wrong[i.key]}</td><td>${mastery(i.key)}%</td></tr>`).join('')}</table>`:'<p>No missed words yet. Start a quiz to build your review list.</p>'}</section>`;
}

function parentView(){
  const rows=currentCourse().units.map(u=>{
    const its=u.items.map((x,i)=>({...x,key:`${u.id}:${i}`}));
    const pct=Math.round(its.reduce((a,i)=>a+mastery(i.key),0)/its.length);
    return `<tr><td>${u.title}</td><td>${its.length}</td><td>${pct}%</td><td>${its.filter(i=>(state.progress.studied[i.key]||0)>0).length}</td></tr>`;
  }).join('');
  return `<section class="grid parent-grid"><article class="card"><h3>Learning summary</h3><p>Progress is saved privately in this browser. No account or student data is sent anywhere.</p><table class="table"><tr><th>Unit</th><th>Words</th><th>Mastery</th><th>Practiced</th></tr>${rows}</table></article><article class="card"><h3>Recommended next step</h3><p>${recommendation()}</p><button class="primary" data-view="learn">Start recommended practice</button><hr style="border:0;border-top:1px solid var(--border);margin:24px 0"><h3>Data tools</h3><div class="hero-actions"><button class="secondary" id="exportBtn">Export progress</button><button class="secondary" id="printBtn">Print summary</button></div></article></section>`;
}
function recommendation(){
  const missed=allItems().filter(i=>(state.progress.wrong[i.key]||0)>0);
  if(missed.length) return `Review the ${Math.min(missed.length,10)} most-missed words in Adaptive Learn Mode.`;
  if(Object.keys(state.progress.studied).length<10) return 'Complete a short Learn Mode session to establish a baseline.';
  return 'Try the Speed Challenge to strengthen fast recall.';
}

function render(){
  document.documentElement.dataset.theme=state.progress.theme;
  const views={home:homeView,flashcards:flashcardsView,learn:learnView,quiz:quizView,matching:matchingView,speed:speedView,progress:progressView,parent:parentView};
  document.querySelector('#app').innerHTML=shell(views[state.view]());
  bind();
}

function bind(){
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{state.view=b.dataset.view; if(!['learn','quiz'].includes(state.view)) state.quiz=null; render();});
  document.querySelector('#unitSelect').onchange=e=>{state.unitId=e.target.value; state.cardIndex=0; state.quiz=null; state.match=null; state.speed=null; render();};
  document.querySelector('#themeBtn').onclick=()=>{state.progress.theme=state.progress.theme==='dark'?'light':'dark';saveProgress();render();};
  document.querySelector('#menuBtn')?.addEventListener('click',()=>document.querySelector('#sidebar').classList.toggle('open'));
  document.querySelector('#resetBtn').onclick=()=>{if(confirm('Reset all saved progress on this device?')){state.progress={...defaultProgress,theme:state.progress.theme};saveProgress();render();}};
  document.querySelectorAll('.choose-unit').forEach(b=>b.onclick=()=>{state.unitId=b.dataset.unit;state.view=b.dataset.go;state.cardIndex=0;state.quiz=null;render();});

  document.querySelector('#flashcard')?.addEventListener('click',()=>{state.revealed=true;render();});
  document.querySelector('#revealBtn')?.addEventListener('click',()=>{state.revealed=true;render();});
  document.querySelector('#nextCard')?.addEventListener('click',()=>{state.cardIndex=(state.cardIndex+1)%unitItems().length;state.revealed=false;render();});
  document.querySelector('#shuffleCards')?.addEventListener('click',()=>{state.cardIndex=Math.floor(Math.random()*unitItems().length);state.revealed=false;render();});
  document.querySelectorAll('.rate').forEach(b=>b.onclick=()=>{const item=unitItems()[state.cardIndex%unitItems().length];record(item,b.dataset.correct==='true',8);state.cardIndex=(state.cardIndex+1)%unitItems().length;state.revealed=false;render();});

  document.querySelectorAll('.quiz-option').forEach(b=>b.onclick=()=>answerQuestion(decodeURIComponent(b.dataset.answer),b));
  document.querySelector('#checkTyping')?.addEventListener('click',()=>answerQuestion(document.querySelector('#typingAnswer').value));
  document.querySelector('#typingAnswer')?.addEventListener('keydown',e=>{if(e.key==='Enter')answerQuestion(e.target.value);});
  document.querySelector('#nextQuestion')?.addEventListener('click',()=>{state.quiz=makeQuestion(state.view==='learn'?'learn':'quiz');render();});

  document.querySelectorAll('.match-item').forEach(b=>b.onclick=()=>handleMatch(b));
  document.querySelector('#restartMatch')?.addEventListener('click',()=>{startMatch();render();});
  document.querySelector('#startSpeed')?.addEventListener('click',startSpeed);
  document.querySelector('#submitSpeed')?.addEventListener('click',submitSpeed);
  document.querySelector('#speedAnswer')?.addEventListener('keydown',e=>{if(e.key==='Enter')submitSpeed();});
  document.querySelector('#exportBtn')?.addEventListener('click',exportProgress);
  document.querySelector('#printBtn')?.addEventListener('click',()=>window.print());
}

function answerQuestion(answer,button){
  if(state.quiz.answered) return;
  const valid=acceptedAnswers(state.quiz.item.es);
  const given=normalize(answer).replace(/\/a/g,'').replace(/\/o/g,'');
  const correct=valid.some(v=>given===v || v.includes(given) && given.length>3);
  record(state.quiz.item,correct,correct?12:0);
  state.quiz.answered=true;
  state.quiz.feedback=correct?'✅ Correct!':`❌ Answer: ${state.quiz.item.es}`;
  if(button){button.classList.add(correct?'correct':'wrong'); setTimeout(render,350);} else render();
}
function handleMatch(btn){
  const m=state.match, item={id:btn.dataset.matchId,side:btn.dataset.side,pair:Number(btn.dataset.pair)};
  if(!m.selected){m.selected=item;render();return;}
  if(m.selected.side===item.side){m.selected=item;render();return;}
  m.moves++;
  if(m.selected.pair===item.pair){m.matched.push(item.pair); const learned=m.pairs.find(p=>p.pair===item.pair); record(learned,true,6); m.selected=null; if(m.matched.length===m.pairs.length&&!m.rewarded){state.progress.xp+=50;m.rewarded=true;saveProgress();}}
  else {m.selected=null;}
  render();
}
let speedTimer;
function startSpeed(){state.speed={active:true,time:60,score:0,q:makeQuestion('speed')};render();speedTimer=setInterval(()=>{state.speed.time--;if(state.speed.time<=0){clearInterval(speedTimer);state.speed.active=false;toast(`Time! Final score: ${state.speed.score}`);}render();},1000);}
function submitSpeed(){
  const input=document.querySelector('#speedAnswer'); if(!input)return;
  const valid=acceptedAnswers(state.speed.q.item.es), given=normalize(input.value).replace(/\/a/g,'').replace(/\/o/g,'');
  const correct=valid.some(v=>given===v || v.includes(given)&&given.length>3);
  record(state.speed.q.item,correct,correct?5:0); if(correct)state.speed.score++; state.speed.q=makeQuestion('speed');render();
}
function exportProgress(){
  const blob=new Blob([JSON.stringify(state.progress,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='study-hub-progress.json';a.click();URL.revokeObjectURL(a.href);
}

async function init(){
  const res=await fetch('data/courses.json'); state.data=await res.json(); state.unitId=currentCourse().units[0].id; render();
}
init().catch(err=>{document.querySelector('#app').innerHTML=`<main class="main"><section class="card"><h2>Could not load Study Hub</h2><p>${err.message}</p><p>Open this project through GitHub Pages or a local web server, not by double-clicking index.html.</p></section></main>`;});
