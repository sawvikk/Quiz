// ---------------------------------------------------------------------
// ১. গ্লোবাল স্টেট এবং ভ্যারিয়েবলসমূহ
// ---------------------------------------------------------------------
let currentPath = "dataset";     // বর্তমান ডিরেক্টরি ট্র্যাক করার জন্য
let currentMapping = null;       // বর্তমান ফোল্ডারের ম্যাপিং অবজেক্ট
let breadcrumbs = [];           // ন্যাভবারের জন্য (উদা: ["মহাভারত", "বন পর্ব"])

let quizQuestions = [];
let uniqueQuestionsForReview = []; // ফাইনাল রিভিউতে ডুপ্লিকেট এড়ানোর জন্য
let currentQIndex = 0;
let score = 0;
let isHintUsed = false;
let isAnswered = false;
let isQuizActive = false;
let isCombinedQuizActive = false;

const REPEAT_OFFSET = 7; // ভুল বা স্কিপ করা প্রশ্ন কতটি প্রশ্নের পর আবার আসবে

// Initialize the audio objects using relative paths
const correctSound = new Audio('correct.mp3');
const wrongSound = new Audio('wrong.mp3');

function handleCorrectAnswer() {
    correctSound.currentTime = 0;
    correctSound.play().catch(error => console.log("Audio play blocked:", error));
}

function handleWrongAnswer() {
    wrongSound.currentTime = 0;
    wrongSound.play().catch(error => console.log("Audio play blocked:", error));
}

window.onload = function() {
    loadDirectory(currentPath);
};

// ---------------------------------------------------------------------
// ২. ডাইনামিক ডিরেক্টরি ও ম্যাপিং লোডার (মূল লজিক)
// ---------------------------------------------------------------------
async function loadDirectory(path) {
    const prevPath = currentPath;
    currentPath = path;

    try {
        const response = await fetch(`${path}/mapping.json`);

        if (!response.ok) {
            const loaded = await loadQuizFile(`${path}/data.json`);
            if (!loaded) {
                breadcrumbs.pop();
                currentPath = prevPath;
                renderNavbar();
            }
            return;
        }

        const mappingData = await response.json();
        currentMapping = Array.isArray(mappingData) ? mappingData[0] : mappingData;

        const keys = Object.keys(currentMapping).filter(k => k !== "term" && k !== "subtitles");
        const isFileLevel = keys.some(k => k.endsWith('.json'));

        renderNavbar();

        if (isFileLevel) {
            renderFileMenu();
        } else {
            renderFolderMenu();
        }
    } catch (error) {
        const loaded = await loadQuizFile(`${path}/data.json`);
        if (!loaded) {
            breadcrumbs.pop();
            currentPath = prevPath;
            renderNavbar();
        }
    }
}

// ---------------------------------------------------------------------
// ৩. ডাইনামিক ইন্টারফেস রেন্ডারিং (UI Generators)
// ---------------------------------------------------------------------
function renderNavbar() {
    let navHtml = `
    <div class="nav-container">
        <div class="nav-home-btn" onclick="handleHomeClick()">🏠 প্রারম্ভিক মেনু</div>
        <div class="nav-breadcrumbs">
            ${breadcrumbs.length > 0 ? "বর্তমান: " + breadcrumbs.join(" ➔ ") : "ধর্মগ্রন্থ নির্বাচন"}
        </div>
    </div>`;
    
    let existingNav = document.getElementById('game-navbar');
    if (!existingNav) {
        existingNav = document.createElement('div');
        existingNav.id = 'game-navbar';
        document.body.insertBefore(existingNav, document.getElementById('quiz-card'));
    }
    existingNav.innerHTML = navHtml;
}

function renderFolderMenu() {
    const currentTerm = currentMapping.term || "বিভাগ";
    const randomSubtitle = currentMapping.subtitles 
        ? currentMapping.subtitles[Math.floor(Math.random() * currentMapping.subtitles.length)] 
        : "নিচের তালিকা থেকে আপনার পছন্দের বিভাগে প্রবেশ করুন:";
    
    let html = `<h1>অনুগ্রহ করে একটি ${currentTerm} নির্বাচন করুন</h1>
                <p class="subtitle">${randomSubtitle}</p>
                <div class="btn-list">`;
    html += `<button class="btn" style="background: linear-gradient(135deg, #6c5ce7, #a29bfe); color: #ffae00; font-weight: bold;" onclick="loadCombinedQuiz('${currentPath}', false)"> এই ${currentTerm}গুলোর সম্মিলিত কুইজ</button>`;
    
    if (breadcrumbs.length > 0) {
        html += `<button class="btn btn-skip" onclick="navigateBack()">পেছনে যান</button>`;
    }

    for (let key in currentMapping) {
        if (key === "term" || key === "subtitles") continue;
        const banglaName = currentMapping[key];
        const nextPath = `${currentPath}/${key}`;
        html += `<button class="btn" onclick="navigateToFolder('${nextPath}', '${banglaName}')">${banglaName}</button>`;
    }

    html += `</div>`;
    document.getElementById('quiz-card').innerHTML = html;
}

function renderFileMenu() {
    const currentTerm = currentMapping.term || "পাঠ";
    
    let html = `<h1>নির্দিষ্ট ${currentTerm} বেছে নিন</h1>
                <p class="subtitle">কুইজ শুরু করতে নিচের যেকোনো একটি অধ্যায় বা সূক্ত সিলেক্ট করুন:</p>
                <div class="btn-list">`;
                
    for (let key in currentMapping) {
        if (key === "term") continue;
        const banglaName = currentMapping[key];
        const fileName = key.endsWith('.json') ? key : `${key}.json`;
        html += `<button class="btn" style="border-left: 4px solid #ff007f;" onclick="loadQuizFile('${currentPath}/${fileName}')">${banglaName}</button>`;
    }
    
    html += `<button class="btn" style="background: linear-gradient(135deg, #00b894, #55efc4); color: #fff; font-weight: bold;" onclick="loadCombinedQuiz('${currentPath}', true)">📚 এই পর্বের সব অধ্যায় একসাথে</button>`;
    html += `</div>
             <button class="btn" style="margin-top:20px; width:100%; text-align:center;" onclick="navigateBack()">পেছনে যান</button>`;
             
    document.getElementById('quiz-card').innerHTML = html;
}

// ---------------------------------------------------------------------
// ৪. নেভিগেশন কন্ট্রোল লজিক
// ---------------------------------------------------------------------
function navigateToFolder(nextPath, banglaName) {
    breadcrumbs.push(banglaName);
    loadDirectory(nextPath);
}

function navigateBack() {
    breadcrumbs.pop();
    const pathParts = currentPath.split('/');
    pathParts.pop();
    const prevPath = pathParts.join('/');
    loadDirectory(prevPath);
}

function resetToHome() {
    breadcrumbs = [];
    isCombinedQuizActive = false;
    isQuizActive = false;
    loadDirectory("dataset");
}

function handleBackClick() {
    if (isQuizActive) {
        const leave = confirm("আপনি কি নিশ্চিতভাবে পেছনে যেতে চান?");
        if (!leave) return;
    }
    isQuizActive = false;

    if (isCombinedQuizActive) {
        isCombinedQuizActive = false;
        loadDirectory(currentPath);
        return;
    }

    breadcrumbs.pop();
    const pathParts = currentPath.split('/');
    pathParts.pop();
    const prevPath = pathParts.join('/');
    loadDirectory(prevPath);
}

function handleHomeClick() {
    if (isQuizActive) {
        const leave = confirm("আপনি কি নিশ্চিতভাবে মূল মেনুতে ফিরে যেতে চান?");
        if (!leave) return;
    }
    resetToHome();
}

// ---------------------------------------------------------------------
// ৫. কুইজ চালনা ও গেমপ্লে ইঞ্জিন
// ---------------------------------------------------------------------
async function loadCombinedQuiz(basePath, isFileLevel) {
    try {
        document.getElementById('quiz-card').innerHTML = `
            <h1>প্রশ্নপত্র তৈরি হচ্ছে...</h1>
            <p class="subtitle">অনুগ্রহ করে অপেক্ষা করুন, সব সাব-ফোল্ডার থেকে প্রশ্ন সংগ্রহ করা হচ্ছে।</p>
            <div style="text-align:center; margin-top:20px; color:#ff007f;">⏳ গভীর অনুসন্ধান চলছে...</div>
        `;

        let allQuestions = [];

        if (isFileLevel) {
            for (let key in currentMapping) {
                if (key === "term" || key === "subtitles" || key === "isLeafLevel") continue;
                const folderPath = `${basePath}/${key}`;
                const qList = await fetchAllQuestionsDeeply(folderPath);
                allQuestions = allQuestions.concat(qList);
            }
        } else {
            allQuestions = await fetchAllQuestionsDeeply(basePath);
        }

        if (allQuestions.length === 0) {
            alert("দুঃখিত! এই বিভাগের অধীনে কোনো কুইজ প্রশ্ন খুঁজে পাওয়া যায়নি।");
            loadDirectory(basePath);
            return;
        }

        startQuizSession(allQuestions, true);

    } catch (error) {
        console.error(error);
        alert("সম্মিলিত কুইজ তৈরি করার সময় একটি সমস্যা হয়েছে!");
        loadDirectory(basePath);
    }
}

async function fetchAllQuestionsDeeply(path) {
    let questionsCollected = [];
    const directQuestions = await fetchQuizDataSafe(`${path}/data.json`);
    if (directQuestions && directQuestions.length > 0) {
        questionsCollected = questionsCollected.concat(directQuestions);
    }

    const mapping = await fetchMappingSafe(path);
    if (mapping) {
        for (let key in mapping) {
            if (key === "term" || key === "subtitles" || key === "isLeafLevel") continue;
            const nextSubPath = `${path}/${key}`;
            const subQuestions = await fetchAllQuestionsDeeply(nextSubPath);
            questionsCollected = questionsCollected.concat(subQuestions);
        }
    }
    return questionsCollected;
}

async function fetchMappingSafe(path) {
    try {
        const res = await fetch(`${path}/mapping.json`);
        if (res.ok) return await res.json();
    } catch(e) { }
    return null;
}

async function fetchQuizDataSafe(filePath) {
    try {
        const res = await fetch(filePath);
        if (res.ok) {
            const data = await res.json();
            return Array.isArray(data) ? data : [];
        }
    } catch(e) { }
    return [];
}

async function loadQuizFile(filePath) {
    try {
        const response = await fetch(filePath);
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);

        const questions = await response.json();
        if (!Array.isArray(questions) || questions.length === 0) {
            alert("এই ফাইলে কোনো প্রশ্ন পাওয়া যায়নি!");
            return false;
        }

        startQuizSession(questions, false);
        return true;
    } catch (e) {
        console.error(e);
        alert("কুইজ ফাইলটি সফলভাবে লোড করা যায়নি!");
        return false;
    }
}

function startQuizSession(questions, isCombined) {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    uniqueQuestionsForReview = [...shuffled];
    quizQuestions = shuffled.map(q => ({ ...q, isRetry: false }));
    currentQIndex = 0;
    score = 0;
    isQuizActive = true;
    isCombinedQuizActive = isCombined;

    renderNavbar();
    renderGameplayScreen();
}

// 👈 বাকি প্রশ্ন ৭টির কম হলে একদম শেষে যুক্ত হবে, নইলে ৭টি প্রশ্নের পর
function requeueCurrentQuestion() {
    const currentQuestion = quizQuestions[currentQIndex];
    const retryCopy = { ...currentQuestion, isRetry: true };
    const remainingAfterCurrent = quizQuestions.length - 1 - currentQIndex;

    if (remainingAfterCurrent < REPEAT_OFFSET) {
        quizQuestions.push(retryCopy);
    } else {
        const insertIndex = currentQIndex + 1 + REPEAT_OFFSET;
        quizQuestions.splice(insertIndex, 0, retryCopy);
    }
}

function disableSkipButton() {
    const skipBtn = document.getElementById('skip-btn');
    if (skipBtn) {
        skipBtn.disabled = true;
        skipBtn.style.opacity = "0.5";
        skipBtn.style.cursor = "not-allowed";
    }
}

function convertToBanglaNumber(num) {
    const banglaDigits = {
        '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
        '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
    };
    const formatted = typeof num === 'number' ? Number(num.toFixed(2)).toString() : String(num);
    return formatted.replace(/[0-9]/g, digit => banglaDigits[digit]);
}

function renderGameplayScreen() {
    isHintUsed = false;
    isAnswered = false;
    const qData = quizQuestions[currentQIndex];
    const shuffledOptions = [...qData.options].sort(() => Math.random() - 0.5);

    const retryBadge = qData.isRetry 
        ? `<span style="background:#fef3c7; color:#92400e; border:1px solid #f59e0b; padding:2px 8px; border-radius:6px; font-size:12px; margin-left:8px;">🔄 পুনরাবৃত্তি প্রশ্ন (০ পয়েন্ট)</span>` 
        : "";

    let html = `
        <div class="hud-panel">
            <span>প্রশ্ন: ${convertToBanglaNumber(currentQIndex + 1)} / ${convertToBanglaNumber(quizQuestions.length)}</span>
            <span id="score-view">স্কোর: ${convertToBanglaNumber(score)}</span>
        </div>
        <h1 class="question-title">${convertToBanglaNumber(currentQIndex + 1)}. ${qData.question} ${retryBadge}</h1>
        
        <div class="options-list">
    `;

    shuffledOptions.forEach(opt => {
        const safeOpt = opt.replace(/"/g, "&quot;");
        html += `
            <label class="option-label" data-option="${safeOpt}" style="transition: background-color 0.2s, border-color 0.2s, color 0.2s;">
                <input type="radio" name="quiz_opt" value="${safeOpt}" onchange="onOptionSelect(this.value)">
                <span>${opt}</span>
            </label>
        `;
    });

    html += `
        </div>
        <div id="hint-box" class="hint-text">ইঙ্গিত (Hint): ${qData.hint}</div>
        
        <div class="btn-list btn-row">
            <button class="btn btn-hint flex-small" id="hint-btn" onclick="triggerHint()">ইঙ্গিত দেখুন (১)</button>
            <button class="btn btn-submit flex-large" onclick="evaluateAnswer()">পরবর্তী প্রশ্ন</button>
            <button class="btn btn-skip flex-small" id="skip-btn" onclick="skipQuestion()">এড়িয়ে যান(০)</button>
        </div>

        <button class="btn btn-quit" onclick="handleBackClick()">⚠️ কুইজ ত্যাগ করে পেছনে যান</button>
    `;
    document.getElementById('quiz-card').innerHTML = html;
}

function triggerHint() {
    isHintUsed = true;
    document.getElementById('hint-box').style.display = "block";
    document.getElementById('hint-btn').disabled = true;
    document.getElementById('hint-btn').style.opacity = "0.5";
}

function skipQuestion() {
    if (!isAnswered) {
        requeueCurrentQuestion();
    }
    currentQIndex++;
    checkNextFlow();
}

function onOptionSelect(selectedValue) {
    if (isAnswered) return;
    isAnswered = true;
    disableSkipButton(); // 👈 উত্তর নির্বাচন করার পর স্কিপ বাটন নিষ্ক্রিয়

    const currentQuestion = quizQuestions[currentQIndex];
    const rightAnswer = currentQuestion.answer;

    document.querySelectorAll('input[name="quiz_opt"]').forEach(input => {
        input.disabled = true;
    });

    document.querySelectorAll('.option-label').forEach(label => {
        const optionText = label.getAttribute('data-option');

        if (optionText === rightAnswer) {
            label.classList.add('option-correct');
            label.style.backgroundColor = "rgba(46, 213, 115, 0.18)";
            label.style.borderColor = "#2ed573";
            label.style.color = "#059669";
        } else if (optionText === selectedValue) {
            label.classList.add('option-wrong');
            label.style.backgroundColor = "rgba(255, 71, 87, 0.18)";
            label.style.borderColor = "#ff4757";
            label.style.color = "#e11d48";
        }
    });

    const isCorrect = selectedValue === rightAnswer;

    if (isCorrect) {
        if (!currentQuestion.isRetry) { // 👈 রিট্রাই প্রশ্নে সঠিক উত্তরে ০ পয়েন্ট যোগ হবে
            score += isHintUsed ? 0.75 : 1;
        }
        handleCorrectAnswer();
    } else {
        score -= 0.25;
        handleWrongAnswer();
        requeueCurrentQuestion();
    }

    const scoreEl = document.getElementById('score-view');
    if (scoreEl) {
        scoreEl.textContent = `স্কোর: ${convertToBanglaNumber(score)}`;
    }

    const cardBg = isCorrect ? "rgba(46, 213, 115, 0.12)" : "rgba(255, 71, 87, 0.10)";
    const borderColor = isCorrect ? "#2ed573" : "#ff4757";
    const retryNote = !isCorrect 
        ? `<p style="margin:6px 0 0; font-size:0.88em; color:#b45309; font-weight:600;">⏳ এই প্রশ্নটি পুনরায় জিজ্ঞাসা করা হবে ।</p>` 
        : "";

    const feedbackHtml = `
        <div id="instant-feedback" style="margin-top:15px; padding:12px 14px; border-radius:8px; background:${cardBg}; border-left:4px solid ${borderColor}; color:#1e272e;">
            <p style="margin:0; color:#1e272e;"><strong>সঠিক উত্তর:</strong> ${rightAnswer}</p>
            <p style="margin:6px 0 0; font-size:0.95em; color:#2f3542;">${currentQuestion.description || ""}</p>
            ${retryNote}
        </div>
    `;
    document.querySelector('.options-list').insertAdjacentHTML('afterend', feedbackHtml);
}

function evaluateAnswer() {
    if (!isAnswered) {
        const selected = document.querySelector('input[name="quiz_opt"]:checked');
        if (!selected) {
            alert("দয়া করে একটি উত্তর নির্বাচন করুন অথবা স্কিপ করুন!");
            return;
        }
        disableSkipButton();
        onOptionSelect(selected.value);
        return;
    }

    currentQIndex++;
    checkNextFlow();
}

function checkNextFlow() {
    if (currentQIndex < quizQuestions.length) {
        renderGameplayScreen();
    } else {
        renderFinalReview();
    }
}

// ---------------------------------------------------------------------
// ৬. কুইজ শেষ ও রিভিউ স্ক্রিন
// ---------------------------------------------------------------------
function renderFinalReview() {
    isQuizActive = false;
    document.getElementById('game-navbar').style.display = 'block';
    
    let html = `
        <h1 style="color:#059669;">খেলা শেষ!</h1>
        <p class="subtitle">আপনার মোট প্রাপ্ত স্কোর: <strong style="font-size:22px; color:#4f46e5;">${convertToBanglaNumber(score)}</strong> / ${convertToBanglaNumber(uniqueQuestionsForReview.length)}</p>
        <div class="review-box">
    `;

    uniqueQuestionsForReview.forEach((q, idx) => {
        html += `
            <div class="review-card">
                <h3>প্রশ্ন ${convertToBanglaNumber(idx + 1)}: ${q.question}</h3>
                <p class="review-ans">সঠিক উত্তর: ${q.answer}</p>
                <p class="hint-text" style="display:block;">ইঙ্গিত: ${q.hint}</p>
                <p class="review-desc">বিবরণী: ${q.description}</p>
                <p style="color:#64748b; font-size:11px; margin-top:5px; text-align:right;">উৎস: ${breadcrumbs.join(" ➔ ")}</p>
            </div>
        `;
    });

    html += `
        </div>
        <button class="btn btn-submit" style="width:100%; margin-top:20px;" onclick="resetToHome()">প্রধান মেনুতে ফিরে যান</button>
    `;
    document.getElementById('quiz-card').innerHTML = html;
}