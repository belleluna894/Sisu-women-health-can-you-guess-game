let QUESTIONS = [];
let shuffled = [];
let players = [];
let currentPlayerIndex = 0;
let timerDuration = 30;
let timer = null;
let timeLeft = 0;
let roundsToPlay = 3;
let currentRound = 1;
let currentQuestionAt = null;
let maxForfeits = 2;

const swoosh = new Audio('sounds/swoosh.mp3');
const chime = new Audio('sounds/chime.mp3');

const playerInputs = document.getElementById('playerInputs');
const addPlayerBtn = document.getElementById('addPlayer');
const startBtn = document.getElementById('startBtn');
const timerInput = document.getElementById('timerInput');
const roundsInput = document.getElementById('roundsInput');
const grid = document.getElementById('grid');
const turnInfo = document.getElementById('turnInfo');
const timerDisplay = document.getElementById('timerDisplay');
const questionText = document.getElementById('questionText');
const answerText = document.getElementById('answerText');
const revealBtn = document.getElementById('revealBtn');
const noQuestion = document.getElementById('noQuestion');
const scoreboard = document.getElementById('scoreboard');
const howBtn = document.getElementById('howBtn');
const howModal = document.getElementById('howModal');
const closeHow = document.getElementById('closeHow');
const nextBtn = document.getElementById('nextBtn');
const resetBtn = document.getElementById('resetBtn');
const playAgain = document.getElementById('playAgain');
const startSection = document.getElementById('setup');
const gameSection = document.getElementById('game');
const endScreen = document.getElementById('endScreen');
const finalResults = document.getElementById('finalResults');

howBtn.addEventListener('click', ()=> howModal.style.display = 'flex');
closeHow.addEventListener('click', ()=> howModal.style.display = 'none');

fetch('questions.json').then(r=>r.json()).then(data=>{ QUESTIONS = data; }).catch(e=>console.error(e));

function addPlayerInput(){
  if(playerInputs.querySelectorAll('input').length >= 10) return;
  const inp = document.createElement('input');
  inp.placeholder = 'Nickname';
  inp.dataset.index = playerInputs.querySelectorAll('input').length;
  playerInputs.appendChild(inp);
}
addPlayerInput(); addPlayerInput();
addPlayerBtn.addEventListener('click', addPlayerInput);

startBtn.addEventListener('click', ()=>{
  players = [];
  document.querySelectorAll('#playerInputs input').forEach(inp=>{
    const v = inp.value.trim();
    if(v) players.push({nick:v,score:0,forfeits:0,locked:false,joined:true});
  });
  if(players.length === 0){ alert('Add at least one player'); return; }
  timerDuration = Math.max(5, Math.min(120, parseInt(timerInput.value) || 30));
  roundsToPlay = Math.max(1, Math.min(50, parseInt(roundsInput.value) || 3));
  startSection.style.display = 'none';
  gameSection.style.display = 'block';
  currentPlayerIndex = 0;
  currentRound = 1;
  shuffled = QUESTIONS.slice();
  shuffleArray(shuffled);
  renderGrid();
  updateTurnInfo();
  updateScoreboard();
  startTimer();
});

function renderGrid(){
  grid.innerHTML = '';
  const total = Math.min(200, shuffled.length);
  for(let i=0;i<total;i++){
    const d = document.createElement('div');
    d.className = 'num';
    d.innerText = i+1;
    d.dataset.idx = i;
    d.addEventListener('click', ()=> handleCardClick(i,d));
    grid.appendChild(d);
  }
}

function handleCardClick(i, el){
  if(el.classList.contains('used')) return;
  el.classList.add('used');
  currentQuestionAt = i;
  const q = shuffled[i];
  questionText.innerText = q.question;
  answerText.style.display = 'none';
  answerText.innerText = q.answer;
  noQuestion.style.display = 'none';
  try{ swoosh.currentTime = 0; swoosh.play(); }catch(e){}
}

revealBtn.addEventListener('click', ()=>{
  if(currentQuestionAt === null) return;
  revealBtn.disabled = true;
  setTimeout(()=>{
    answerText.style.display = 'block';
    try{ chime.currentTime = 0; chime.play(); }catch(e){}
    const p = players[currentPlayerIndex];
    if(p && p.joined && !p.locked){ p.score += 1; }
    updateScoreboard();
    revealBtn.disabled = false;
  }, 1000);
});

function updateTurnInfo(){
  if(players.length === 0) return;
  let attempts = 0;
  while((players[currentPlayerIndex].locked || !players[currentPlayerIndex].joined) && attempts < players.length){
    currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
    attempts++;
  }
  turnInfo.innerHTML = `<strong>Round ${currentRound}/${roundsToPlay}</strong><div>Current: <em>${players[currentPlayerIndex].nick}</em></div>`;
  timerDisplay.innerText = `Time left: ${timeLeft || timerDuration}s`;
}

nextBtn.addEventListener('click', ()=>{
  stopTimer();
  currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
  if(currentPlayerIndex === 0) currentRound++;
  if(currentRound > roundsToPlay){ endGame(); return; }
  updateTurnInfo();
  startTimer();
});

function startTimer(){
  stopTimer();
  timeLeft = timerDuration;
  timerDisplay.innerText = `Time left: ${timeLeft}s`;
  timer = setInterval(()=>{
    timeLeft--;
    timerDisplay.innerText = `Time left: ${timeLeft}s`;
    if(timeLeft <= 0){
      clearInterval(timer);
      handleForfeit();
    }
  },1000);
}

function stopTimer(){ if(timer) clearInterval(timer); timer = null; }

function handleForfeit(){
  const p = players[currentPlayerIndex];
  p.forfeits += 1;
  alert(`${p.nick} forfeited. (${p.forfeits}/${maxForfeits})`);
  if(p.forfeits >= maxForfeits){ p.locked = true; p.joined = false; alert(`${p.nick} is locked out until rejoin.`); }
  currentQuestionAt = null;
  questionText.innerText = '';
  answerText.style.display = 'none';
  noQuestion.style.display = 'block';
  updateScoreboard();
  // move to next player
  currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
  if(currentPlayerIndex === 0) currentRound++;
  if(currentRound > roundsToPlay){ endGame(); return; }
  updateTurnInfo();
  startTimer();
}

function updateScoreboard(){
  scoreboard.innerHTML = '<h3>Scoreboard</h3>';
  const sorted = [...players].slice().sort((a,b)=> b.score - a.score);
  players.forEach((p, idx)=>{
    const rank = sorted.findIndex(x=> x.nick === p.nick);
    const badges = ['Diamond','Platinum','Sapphire','Ruby','Gold'];
    const badge = (rank >= 0 && rank < 5) ? badges[rank] : null;
    const row = document.createElement('div');
    row.className = 'player-row';
    row.innerHTML = `<div><strong>${p.nick}</strong> <small>(${p.forfeits} forfeits)</small></div>`;
    const right = document.createElement('div');
    right.innerHTML = `<span>${p.score} pts</span>`;
    if(badge){ const b = document.createElement('span'); b.className = 'badge'; b.innerText = badge; right.prepend(b); }
    if(p.locked || !p.joined){
      const join = document.createElement('button');
      join.className = 'btn';
      join.innerText = 'Join back';
      join.addEventListener('click', ()=>{ p.locked = false; p.joined = true; p.forfeits = 0; updateScoreboard(); alert(p.nick + ' rejoined'); });
      right.appendChild(join);
    }
    row.appendChild(right);
    scoreboard.appendChild(row);
  });
}

function endGame(){
  stopTimer();
  gameSection.style.display = 'none';
  endScreen.style.display = 'block';
  const finalList = [...players].slice().sort((a,b)=> b.score - a.score);
  finalList.forEach((p,i)=>{
    const div = document.createElement('div');
    div.className = 'card';
    const badge = i===0? 'Diamond': i===1? 'Platinum': i===2? 'Sapphire': i===3? 'Ruby': i===4? 'Gold':'';
    div.innerHTML = `<strong>#${i+1} ${p.nick}</strong> — ${p.score} pts` + (badge? ' — '+badge : '');
    finalResults.appendChild(div);
  });
}

function shuffleArray(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } }
