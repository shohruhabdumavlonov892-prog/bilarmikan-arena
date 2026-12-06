const BOT_USERNAME = "sengavamengasavol_bot";
const APP_NAME = "arena";

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const QUESTIONS = [
  {
    emoji: "📚",
    text: (name) => `Agar bir kunga o‘qituvchi bo‘lsa, ${name}...`,
    options: [
      "Uyga vazifa bermaydi",
      "Hammadan qattiq so‘raydi",
      "Darsni kinoga aylantiradi",
      "O‘zi ham darsga kechikadi"
    ]
  },
  {
    emoji: "⚡",
    text: (name) => `Kutilmaganda 100 million so‘m yutib olsa, ${name} birinchi nima qiladi?`,
    options: [
      "Do‘stlarga ziyofat beradi",
      "Yarmini jamg‘aradi",
      "Yangi texnika oladi",
      "Hamma gapni sir tutadi"
    ]
  },
  {
    emoji: "🌙",
    text: (name) => `Tungi soat 3:00 da uxlamay o‘tirgan bo‘lsa, ${name} nimadir qilyapti?`,
    options: [
      "Yangi loyiha yoki kod yozadi",
      "Kino yoki futbol ko‘radi",
      "Choy ichib xayol suradi",
      "Ertaga reja tuzadi"
    ]
  },
  {
    emoji: "🎤",
    text: (name) => `Do‘stlar davrasida ${name} qanday rolda bo‘ladi?`,
    options: [
      "Hazil bilan kayfiyat ko‘taradi",
      "Barchani tinglab xulosa aytadi",
      "Yangi g‘oya o‘ylab topadi",
      "Eng oxirida qo‘shiladi"
    ]
  },
  {
    emoji: "🚀",
    text: (name) => `Agar vaqt mashinasi bo‘lsa, ${name} qayerga yo‘l olardi?`,
    options: [
      "Kelajakdagi texnologiyalarga",
      "Tarixiy buyuk voqealarga",
      "Eng qiziq talabalik kuniga",
      "Tinch bir orolga"
    ]
  }
];

const starsLayer = document.getElementById("starsLayer");
const nameStep = document.getElementById("nameStep");
const quizStep = document.getElementById("quizStep");
const resultStep = document.getElementById("resultStep");

const playerNameInput = document.getElementById("playerNameInput");
const continueBtn = document.getElementById("continueBtn");

const counterPill = document.getElementById("counterPill");
const questionTitle = document.getElementById("questionTitle");
const questionEmoji = document.getElementById("questionEmoji");
const optionsGrid = document.getElementById("optionsGrid");
const nextQuestionBtn = document.getElementById("nextQuestionBtn");

const resultHeading = document.getElementById("resultHeading");
const resultSummary = document.getElementById("resultSummary");
const shareUrlInput = document.getElementById("shareUrlInput");
const copyBtn = document.getElementById("copyBtn");
const restartBtn = document.getElementById("restartBtn");

let playerName = "Shohruh";
let qIndex = 0;
const answers = [];

function renderStars() {
  for (let i = 0; i < 24; i++) {
    const star = document.createElement("span");
    star.className = "star-dot";
    const px = Math.floor(Math.random() * 3) + 2;
    star.style.width = `${px}px`;
    star.style.height = `${px}px`;
    star.style.left = `${Math.random() * 100}%`;
    star.style.top = `${Math.random() * 85}%`;
    star.style.animationDelay = `${(Math.random() * 3).toFixed(1)}s`;
    starsLayer.appendChild(star);
  }
}

function showView(target) {
  nameStep.hidden = target !== "name";
  quizStep.hidden = target !== "quiz";
  resultStep.hidden = target !== "result";
}

function renderQuestion() {
  const item = QUESTIONS[qIndex % QUESTIONS.length];
  counterPill.textContent = `SAVOL ${qIndex + 1}/${QUESTIONS.length}`;
  questionTitle.textContent = item.text(playerName);
  questionEmoji.textContent = item.emoji;
  optionsGrid.innerHTML = "";

  item.options.forEach((optText) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-card";
    btn.textContent = optText;
    btn.addEventListener("click", () => {
      btn.classList.add("selected");
      answers.push({ question: item.text(playerName), choice: optText });

      setTimeout(() => {
        if (qIndex + 1 < QUESTIONS.length) {
          qIndex += 1;
          renderQuestion();
        } else {
          finishQuiz();
        }
      }, 180);
    });
    optionsGrid.appendChild(btn);
  });
}

async function finishQuiz() {
  showView("result");
  resultHeading.textContent = `${playerName}ning Arenasi tayyor!`;
  resultSummary.textContent = `${answers.length} ta savolga javob berildi. Endi bu havolani do‘stlaringizga yuboring!`;

  let code = Math.random().toString(36).slice(2, 8);
  try {
    const res = await fetch("/api/arena", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        owner_name: playerName,
        answers,
        user_id: tg?.initDataUnsafe?.user?.id || null
      })
    });
    if (res.ok) {
      const data = await res.json();
      code = data.code || data.id || code;
    }
  } catch (_) {
    // Lokal fallback kod ishlatiladi
  }

  shareUrlInput.value = `https://t.me/${BOT_USERNAME}/${APP_NAME}?startapp=${code}`;
}

continueBtn.addEventListener("click", () => {
  const cleaned = playerNameInput.value.trim();
  playerName = cleaned || "Shohruh";
  qIndex = 0;
  answers.length = 0;
  showView("quiz");
  renderQuestion();
});

nextQuestionBtn.addEventListener("click", () => {
  qIndex = (qIndex + 1) % QUESTIONS.length;
  renderQuestion();
});

copyBtn.addEventListener("click", async () => {
  if (!shareUrlInput.value) return;
  try {
    await navigator.clipboard.writeText(shareUrlInput.value);
  } catch (_) {
    shareUrlInput.select();
    document.execCommand("copy");
  }
  copyBtn.textContent = "Nusxalandi!";
  setTimeout(() => {
    copyBtn.textContent = "Havolani nusxalash";
  }, 1500);
});

restartBtn.addEventListener("click", () => {
  showView("name");
});

renderStars();
showView("name");
