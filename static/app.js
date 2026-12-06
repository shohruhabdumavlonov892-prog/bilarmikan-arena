const BOT_USERNAME = "sengavamengasavol_bot";
const APP_NAME = "arena";

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const skyLayer = document.getElementById("skyLayer");
const visualArena = document.getElementById("visualArena");
const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const langBtn = document.getElementById("langBtn");
const langLabel = document.getElementById("langLabel");
const soundBtn = document.getElementById("soundBtn");
const createArenaBtn = document.getElementById("createArenaBtn");
const creatorBox = document.getElementById("creatorBox");
const cancelArenaBtn = document.getElementById("cancelArenaBtn");
const saveArenaBtn = document.getElementById("saveArenaBtn");
const shareBox = document.getElementById("shareBox");
const shareLinkInput = document.getElementById("shareLinkInput");
const copyLinkBtn = document.getElementById("copyLinkBtn");

const I18N = {
  uz: {
    header: "Bilarmikan Arena",
    owner: "Shohruhning Arenasi...",
    badge: "🔥 10 SAVOLLIK BELLASHUV",
    question: "Do‘stlaring seni qanchalik yaxshi biladi?",
    hint: "Ismlarni ko‘rish uchun ikki marta bos yoki + tugmasini bosing",
    score: "7/10 to‘g‘ri • 140 ball • #2 o‘rin",
    note: "Do‘stlaring javoblarini tekshirdi — natijalar yangilandi!",
    avg: "Bu arenada o‘rtacha natija: 6.8/10 (12 kishi)",
    ctaSub: "Endi o‘zingnikini yarat. Ko‘ramiz, seni kim yaxshiroq biladi 😉",
    ctaBtn: "Endi sen: arenangni yarat",
    copied: "Nusxalandi!"
  },
  ru: {
    header: "Арена Знатоков",
    owner: "Арена Шохруха...",
    badge: "🔥 БИТВА ИЗ 10 ВОПРОСОВ",
    question: "Насколько хорошо тебя знают друзья?",
    hint: "Нажми дважды или используй + для увеличения",
    score: "7/10 верно • 140 очков • #2 место",
    note: "Друзья обновили ответы — баллы пересчитаны!",
    avg: "Средний результат на арене: 6.8/10 (12 чел.)",
    ctaSub: "Теперь создай свою. Посмотрим, кто знает тебя лучше 😉",
    ctaBtn: "Теперь ты: создай свою арену",
    copied: "Скопировано!"
  }
};

let currentLang = "uz";
let zoomLevel = 1;
let soundOn = true;

function spawnSparkles() {
  for (let i = 0; i < 18; i++) {
    const dot = document.createElement("span");
    dot.className = "sparkle";
    const size = Math.floor(Math.random() * 5) + 3;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.top = `${Math.random() * 75}%`;
    dot.style.animationDelay = `${(Math.random() * 3).toFixed(1)}s`;
    skyLayer.appendChild(dot);
  }
}

function applyLang(lang) {
  currentLang = lang;
  const t = I18N[lang];
  langLabel.textContent = lang.toUpperCase();
  document.getElementById("headerTitle").textContent = t.header;
  document.getElementById("ownerText").textContent = t.owner;
  document.getElementById("arenaBadge").textContent = t.badge;
  document.getElementById("arenaQuestionPreview").textContent = t.question;
  document.getElementById("zoomHint").textContent = t.hint;
  document.getElementById("scoreLine").textContent = t.score;
  document.getElementById("activityNote").textContent = t.note;
  document.getElementById("avgLine").textContent = t.avg;
  document.getElementById("ctaSub").textContent = t.ctaSub;
  document.getElementById("ctaBtnText").textContent = t.ctaBtn;
}

function applyZoom() {
  visualArena.style.transform = `scale(${zoomLevel})`;
  visualArena.classList.toggle("zoomed", zoomLevel > 1);
}

zoomInBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  zoomLevel = Math.min(1.16, Number((zoomLevel + 0.08).toFixed(2)));
  applyZoom();
});

zoomOutBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  zoomLevel = Math.max(1, Number((zoomLevel - 0.08).toFixed(2)));
  applyZoom();
});

visualArena.addEventListener("dblclick", () => {
  zoomLevel = zoomLevel > 1 ? 1 : 1.12;
  applyZoom();
});

langBtn.addEventListener("click", () => {
  applyLang(currentLang === "uz" ? "ru" : "uz");
});

soundBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  soundBtn.textContent = soundOn ? "🔊" : "🔇";
});

createArenaBtn.addEventListener("click", () => {
  creatorBox.hidden = false;
});

cancelArenaBtn.addEventListener("click", () => {
  creatorBox.hidden = true;
});

saveArenaBtn.addEventListener("click", async () => {
  const title = document.getElementById("customTitleInput").value.trim() || "Mening Arenam";
  const question = document.getElementById("customQuestionInput").value.trim() || "Mening eng yaxshi jihatim qaysi?";

  document.getElementById("ownerText").textContent = `${title}...`;
  document.getElementById("arenaQuestionPreview").textContent = question;

  try {
    const res = await fetch("/api/arena", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, question, user_id: tg?.initDataUnsafe?.user?.id || null })
    });
    const data = await res.json();
    const code = data.code || data.id || Math.random().toString(36).slice(2, 8);
    shareLinkInput.value = `https://t.me/${BOT_USERNAME}/${APP_NAME}?startapp=${code}`;
  } catch (_) {
    const fallbackCode = Math.random().toString(36).slice(2, 8);
    shareLinkInput.value = `https://t.me/${BOT_USERNAME}/${APP_NAME}?startapp=${fallbackCode}`;
  }

  creatorBox.hidden = true;
  shareBox.hidden = false;
});

copyLinkBtn.addEventListener("click", async () => {
  if (!shareLinkInput.value) return;
  try {
    await navigator.clipboard.writeText(shareLinkInput.value);
  } catch (_) {
    shareLinkInput.select();
    document.execCommand("copy");
  }
  copyLinkBtn.textContent = I18N[currentLang].copied;
  setTimeout(() => {
    copyLinkBtn.textContent = "Nusxalash";
  }, 1500);
});

spawnSparkles();
applyLang("uz");
