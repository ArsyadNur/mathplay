// --- STATE PERMAINAN ---
let gameMode = 'sendiri'; // 'sendiri' atau 'bersama'

const maxQuestions = 10;
const timePerQuestion = 30; // detik (khusus Mabar)

let currentQuestionIndex = 1;
let score = 0;
let currentAnswer = null;
let selectedOptionAnswer = null;
let currentUsername = "";
let timer = timePerQuestion;
let timerInterval = null;

// --- ELEMEN HTML ---
// Screens Layout
const screenModeSel = document.getElementById('screen-mode-selection');
const screenSetupSingle = document.getElementById('screen-single-setup');
const screenSetupMulti = document.getElementById('screen-multiplayer-setup');
const screenGame = document.getElementById('screen-game');
const screenLeaderboard = document.getElementById('screen-leaderboard');

// Panel Pilihan
const btnModeSendiri = document.getElementById('btn-mode-sendiri');
const btnModeBersama = document.getElementById('btn-mode-bersama');
const backToModeBtns = document.querySelectorAll('.back-to-mode-btn');

// Form Input
const levelSingleSelect = document.getElementById('level-single');
const levelMultiSelect = document.getElementById('level-multi');
const usernameInput = document.getElementById('username');
const startSingleBtn = document.getElementById('start-single-btn');
const startMultiBtn = document.getElementById('start-multi-btn');
const opponentListEl = document.getElementById('opponent-list');

// Game UI Elements
const questionCountEl = document.getElementById('question-count');
const badgeQuestion = document.getElementById('badge-question');
const timerEl = document.getElementById('timer');
const timerBadge = document.getElementById('timer-badge');
const scoreEl = document.getElementById('score');
const questionEl = document.getElementById('question');
const answerInput = document.getElementById('answer');
const submitBtn = document.getElementById('submit-btn');
const nextBtn = document.getElementById('next-btn');
const feedbackEl = document.getElementById('feedback');

const themeToggle = document.getElementById('theme-toggle');

// Helper Angka Acak
function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Navigasi Mode dan Tampilan
function showScreen(activeScreen) {
    [screenModeSel, screenSetupSingle, screenSetupMulti, screenGame, screenLeaderboard].forEach(s => s.style.display = 'none');
    activeScreen.style.display = 'block';
}

// Router Mode Layar Depan
btnModeSendiri.addEventListener('click', () => {
    gameMode = 'sendiri';
    showScreen(screenSetupSingle);
});

btnModeBersama.addEventListener('click', () => {
    gameMode = 'bersama';
    renderOpponentsRadar(); // Memuat data lawan saat ini
    showScreen(screenSetupMulti);
});

// Tombol Kembali
backToModeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        stopTimer();
        showScreen(screenModeSel);
    });
});

function renderOpponentsRadar() {
    let lbStr = localStorage.getItem('mathplay_lb');
    let leaderboard = lbStr ? JSON.parse(lbStr) : [];
    
    opponentListEl.innerHTML = '';
    
    if (leaderboard.length === 0) {
        opponentListEl.innerHTML = '<span class="op-chip" style="background:var(--text-muted)">Belum ada lawan cuy! Jadilah pioneer pertama 🔥</span>';
        return;
    }

    // Hanya merender max 5 tertinggi sebagai bahan motivasi
    const topAdversaries = leaderboard.slice(0, 5);
    topAdversaries.forEach(p => {
        const chip = document.createElement('div');
        chip.className = 'op-chip';
        chip.innerHTML = `⚔️ ${p.name} <span style="opacity:0.8; font-size:0.7rem; font-weight:400">(${p.score}pts)</span>`;
        opponentListEl.appendChild(chip);
    });
}

// ---- LOGIKA PERMAINAN UTAMA ---- //

startSingleBtn.addEventListener('click', () => {
    score = 0;
    currentQuestionIndex = 1;
    scoreEl.textContent = score;
    
    // UI Penyesuaian Mode Sendiri (Hilangkan timer dan limit soal)
    badgeQuestion.style.display = 'none';
    timerBadge.style.display = 'none';
    
    showScreen(screenGame);
    generateQuestion();
});

startMultiBtn.addEventListener('click', () => {
    const nameStr = usernameInput.value.trim();
    if (nameStr === '') {
        alert('Isi namamu dulu buat ranking! 🔥');
        usernameInput.focus();
        return;
    }

    currentUsername = nameStr;
    score = 0;
    currentQuestionIndex = 1;

    scoreEl.textContent = score;
    badgeQuestion.style.display = 'inline-block';
    timerBadge.style.display = 'inline-block';
    questionCountEl.textContent = `${currentQuestionIndex}/${maxQuestions}`;
    
    showScreen(screenGame);
    generateQuestion();
});


function stopTimer() {
    if (timerInterval) clearInterval(timerInterval);
}

function startTimer() {
    stopTimer();
    
    if (gameMode === 'sendiri') return; // Mode jomblo gak pake batasan waktu

    timer = timePerQuestion;
    timerEl.textContent = timer;
    timerBadge.classList.remove('danger');

    timerInterval = setInterval(() => {
        timer--;
        timerEl.textContent = timer;
        
        if (timer <= 5) timerBadge.classList.add('danger');

        if (timer <= 0) {
            handleTimeout();
        }
    }, 1000);
}

function handleTimeout() {
    stopTimer();
    feedbackEl.textContent = `Waktu Habis! ⏰ Yg bener: ${currentAnswer}`;
    feedbackEl.className = 'feedback show error';
    
    answerInput.disabled = true;
    document.querySelectorAll('.option-btn').forEach(b => {
        b.disabled = true;
        b.style.pointerEvents = 'none';
        if (parseInt(b.dataset.val) === currentAnswer) {
             b.style.border = '2px solid var(--success)';
        }
    });
    
    submitBtn.style.display = 'none';
    nextBtn.style.display = 'inline-block';
    nextBtn.focus();
}


function generateOptions(correctAnswer) {
    let opts = [correctAnswer];
    while(opts.length < 4) {
        let offset = getRandomInt(1, 15) * (Math.random() > 0.5 ? 1 : -1);
        if (Math.abs(correctAnswer) > 50) {
           offset = getRandomInt(1, 40) * (Math.random() > 0.5 ? 1 : -1);
        }
        let wrong = correctAnswer + offset;
        if (!opts.includes(wrong) && wrong !== correctAnswer) {
            opts.push(wrong);
        }
    }
    for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return opts;
}

function generateQuestion() {
    const level = gameMode === 'sendiri' ? levelSingleSelect.value : levelMultiSelect.value;
    let questionText = "";
    
    if (level === 'sd') {
        const op = getRandomInt(0, 2);
        if (op === 0) {
            const a = getRandomInt(100, 500); const b = getRandomInt(100, 500);
            questionText = `${a} + ${b} = ?`; currentAnswer = a + b;
        } else if (op === 1) {
            const a = getRandomInt(100, 500); const b = getRandomInt(100, 500);
            const max = Math.max(a, b); const min = Math.min(a, b);
            questionText = `${max} - ${min} = ?`; currentAnswer = max - min;
        } else {
            const a = getRandomInt(6, 15); const b = getRandomInt(5, 12);
            questionText = `${a} × ${b} = ?`; currentAnswer = a * b;
        }
    } else if (level === 'smp') {
        const op = getRandomInt(0, 2);
        if (op === 0) {
            const a = getRandomInt(15, 35); const b = getRandomInt(11, 20);
            questionText = `${a} × ${b} = ?`; currentAnswer = a * b;
        } else if (op === 1) {
            const ans = getRandomInt(15, 40); const b = getRandomInt(6, 15); const a = ans * b; 
            questionText = `${a} ÷ ${b} = ?`; currentAnswer = ans;
        } else {
            const a = getRandomInt(20, 100); const b = getRandomInt(5, 15); const c = getRandomInt(4, 12);
            questionText = `${a} + (${b} × ${c}) = ?`; currentAnswer = a + (b * c);
        }
    } else if (level === 'sma') {
        const op = getRandomInt(0, 2);
        if (op === 0) {
            const bases = [2, 3, 5]; const base = bases[getRandomInt(0, 2)];
            const exp = getRandomInt(3, base === 2 ? 8 : (base === 3 ? 5 : 4));
            const val = Math.pow(base, exp);
            questionText = `Jika ${base}ⁿ = ${val}, n = ?`; currentAnswer = exp;
        } else if (op === 1) {
            const x1 = getRandomInt(2, 8); const x2 = getRandomInt(-5, -1);
            const b = -(x1 + x2); const c = x1 * x2;
            const bStr = b > 0 ? `+ ${b}x` : `- ${Math.abs(b)}x`;
            const cStr = c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
            questionText = `Akar positif dari x² ${bStr} ${cStr} = 0?`; currentAnswer = x1;
        } else {
            const a = getRandomInt(5, 7); const b = a - 2;
            questionText = `${a}! ÷ ${b}! = ?`; currentAnswer = a * (a - 1);
        }
    } else if (level === 'kuliah') {
        const op = getRandomInt(0, 2);
        if (op === 0) {
            const a = getRandomInt(2, 5); const b = getRandomInt(2, 6); const x = getRandomInt(2, 4);
            questionText = `f(x) = ${a}x³ - ${b}x², f'(${x}) = ?`; 
            currentAnswer = (3 * a * Math.pow(x, 2)) - (2 * b * x);
        } else if (op === 1) {
            const a = getRandomInt(1, 4) * 2; const b = getRandomInt(1, 6); const k = getRandomInt(2, 4);
            questionText = `∫ (dari 0 ke ${k}) (${a}x + ${b}) dx = ?`;
            currentAnswer = (a / 2) * Math.pow(k, 2) + (b * k);
        } else {
            const m11 = getRandomInt(5, 12); const m12 = getRandomInt(3, 9);
            const m21 = getRandomInt(2, 8); const m22 = getRandomInt(4, 10);
            questionText = `Det matriks [${m11}  ${m12} ; ${m21}  ${m22}] = ?`;
            currentAnswer = (m11 * m22) - (m12 * m21);
        }
    }
    
    // UI Update Game
    questionEl.textContent = questionText;
    selectedOptionAnswer = null;

    if (level !== 'kuliah') {
        document.getElementById('input-container').style.display = 'none';
        const optContainer = document.getElementById('options-container');
        optContainer.style.display = 'grid';
        optContainer.innerHTML = '';
        
        const opts = generateOptions(currentAnswer);
        opts.forEach(val => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.dataset.val = val;
            btn.textContent = val;
            btn.addEventListener('click', () => {
                if(btn.disabled) return;
                document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                selectedOptionAnswer = val;
            });
            optContainer.appendChild(btn);
        });
    } else {
        document.getElementById('input-container').style.display = 'block';
        document.getElementById('options-container').style.display = 'none';
        answerInput.value = '';
        answerInput.disabled = false;
        answerInput.focus();
    }
    
    feedbackEl.textContent = 'Menunggu jawabanmu... 👀';
    feedbackEl.className = 'feedback'; 
    submitBtn.style.display = 'inline-block';
    nextBtn.style.display = 'none';
    
    // Refresh hitungan (hanya diulti)
    if (gameMode === 'bersama') {
        questionCountEl.textContent = `${currentQuestionIndex}/${maxQuestions}`;
    }
    
    startTimer();
}

function checkAnswer() {
    const level = gameMode === 'sendiri' ? levelSingleSelect.value : levelMultiSelect.value;
    let userAns;

    if (level === 'kuliah') {
        const userAnsStr = answerInput.value.trim();
        if (userAnsStr === '') return;
        userAns = parseInt(userAnsStr);
    } else {
        if (selectedOptionAnswer === null) return;
        userAns = selectedOptionAnswer;
    }

    stopTimer();
    answerInput.disabled = true;
    document.querySelectorAll('.option-btn').forEach(b => {
        b.disabled = true;
        b.style.pointerEvents = 'none';
        if (parseInt(b.dataset.val) === currentAnswer) {
             b.style.border = '2px solid var(--success)';
        }
    });

    if (userAns === currentAnswer) {
        let totalPoin = 10;
        // Kalau mabar, ada time bonus multiplier
        if (gameMode === 'bersama') {
            const bonus = Math.floor(timer / 2); 
            totalPoin += bonus;
        }

        feedbackEl.textContent = `Menyala abangku! 🔥 +${totalPoin} Poin`;
        feedbackEl.className = 'feedback show correct';
        score += totalPoin;
        scoreEl.textContent = score;
    } else {
        feedbackEl.textContent = `Waduh salah 💀. Harusnya: ${currentAnswer}`;
        feedbackEl.className = 'feedback show error';
    }
    
    submitBtn.style.display = 'none';
    nextBtn.style.display = 'inline-block';
    nextBtn.focus();
}

function turnNext() {
    if (gameMode === 'bersama' && currentQuestionIndex >= maxQuestions) {
        finishMultiplayerGame();
    } else {
        // Mode sendiri tidak ada batas, mabar ada batas
        currentQuestionIndex++;
        generateQuestion();
    }
}


function finishMultiplayerGame() {
    let lbStr = localStorage.getItem('mathplay_lb');
    let leaderboard = lbStr ? JSON.parse(lbStr) : [];

    leaderboard.push({ name: currentUsername, score: score });
    leaderboard.sort((a, b) => b.score - a.score);
    localStorage.setItem('mathplay_lb', JSON.stringify(leaderboard));

    renderLeaderboard(leaderboard);
    showScreen(screenLeaderboard);
}

function renderLeaderboard(data) {
    const podiumEl = document.getElementById('podium-container');
    const listEl = document.getElementById('leaderboard-list');
    const podiumMsg = document.getElementById('podium-message');
    
    podiumEl.innerHTML = '';
    listEl.innerHTML = '';

    if(data.length > 0) {
        podiumMsg.innerHTML = `Wah goks!, <strong>${data[0].name}</strong> lagi megang takhta dengan skor <strong>${data[0].score}</strong>! 🎉👑`;
    }

    const podiumOrder = [
        { dataHit: data[1], rank: 2, class: 'p2', icon: '🥈' },
        { dataHit: data[0], rank: 1, class: 'p1', icon: '🥇' },
        { dataHit: data[2], rank: 3, class: 'p3', icon: '🥉' }
    ];

    podiumOrder.forEach(slot => {
        if (!slot.dataHit) return; 

        const div = document.createElement('div');
        div.className = `podium-item ${slot.class}`;
        div.innerHTML = `
            <div class="podium-medal">${slot.icon}</div>
            <div class="podium-name" title="${slot.dataHit.name}">${slot.dataHit.name}</div>
            <div class="podium-score">${slot.dataHit.score} pts</div>
        `;
        podiumEl.appendChild(div);
    });

    for (let i = 3; i < data.length; i++) {
        const item = data[i];
        const div = document.createElement('div');
        div.className = 'list-item';
        div.innerHTML = `
            <span class="rank">#${i + 1}</span>
            <span class="name">${item.name}</span>
            <span class="l-score">${item.score} pts</span>
        `;
        listEl.appendChild(div);
    }
}


// Event Wiring Utama
submitBtn.addEventListener('click', checkAnswer);
nextBtn.addEventListener('click', turnNext);

answerInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        if (submitBtn.style.display !== 'none') {
            checkAnswer();
        } else {
            turnNext();
        }
    }
});

// Shortcut enter di input nama mabar langsung gass
usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        startMultiBtn.click();
    }
});

// Hanya developer yang bisa ubah level
usernameInput.addEventListener('input', (e) => {
    const val = e.target.value.toLowerCase().trim();
    if (val === 'developer' || val === 'develepor') {
        levelMultiSelect.disabled = false;
        levelMultiSelect.style.opacity = '1';
        document.getElementById('dev-lock-msg').style.display = 'none';
    } else {
        levelMultiSelect.disabled = true;
        levelMultiSelect.style.opacity = '0.5';
        document.getElementById('dev-lock-msg').style.display = 'block';
    }
});

themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☼ Light' : '☾ Dark';
});
