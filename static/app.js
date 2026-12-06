const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

// BotFather'da yaratgan bot username va Mini App short name'ini yozing
const BOT_USERNAME = "sengavamengasavol_bot";
const APP_NAME = "Bilarmikan arena";

const tgUser = tg?.initDataUnsafe?.user;
const currentTgId = String(
  tgUser?.id ||
    "web_" +
      (localStorage.getItem("guest_id") ||
        (() => {
          const id = Math.random().toString(36).slice(2, 10);
          localStorage.setItem("guest_id", id);
          return id;
        })())
);
const defaultName = tgUser?.first_name || "";

let startCode =
  tg?.initDataUnsafe?.start_param ||
  new URLSearchParams(window.location.search).get("startapp") ||
  "";

let currentArenaData = null;
let selectedAnswers = [];

const viewArena = document.getElementById("view-arena");
const viewQuiz = document.getElementById("view-quiz");
const viewCreate = document.getElementById("view-create");

function showView(section) {
  [viewArena, viewQuiz, viewCreate].forEach((el) => el.classList.add("hidden"));
  section.classList.remove("hidden");
}

function makeShareUrl(code) {
  return `https://t.me/${BOT_USERNAME}/${APP_NAME}?startapp=${code}`;
}

function shareLink(code, messageText) {
  const url = makeShareUrl(code);
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(messageText)}`;
  if (tg?.openTelegramLink) {
    tg.openTelegramLink(shareUrl);
  } else {
    window.open(shareUrl, "_blank");
  }
}

async function loadArena(code) {
  const res = await fetch(`/api/arena/${encodeURIComponent(code)}`);
  if (!res.ok) {
    showCreateView();
    return;
  }

  currentArenaData = await res.json();
  document.getElementById("arena-title").textContent = `${currentArenaData.owner_name}ning cho'qqisi`;

  const listEl = document.getElementById("leaders-list");
  listEl.innerHTML = "";

  if (!currentArenaData.leaders.length) {
    listEl.innerHTML = `<div class="leader-item"><span>Hali hech kim javob bermagan. Birinchi bo'l!</span></div>`;
  } else {
    currentArenaData.leaders.forEach((item, index) => {
      const div = document.createElement("div");
      div.className = "leader-item" + (index === 0 ? " top-one" : "");
      const medal = index === 0 ? "👑" : `#${index + 1}`;
      div.innerHTML = `
        <span>${medal} ${item.player_name}</span>
        <span>${item.score}/${item.total}</span>
      `;
      listEl.appendChild(div);
    });
  }

  showView(viewArena);
}

function openQuiz() {
  if (!currentArenaData) return;
  selectedAnswers = currentArenaData.questions.map(() => -1);

  const wrap = document.getElementById("quiz-questions");
  wrap.innerHTML = "";

  currentArenaData.questions.forEach((q, qIdx) => {
    const block = document.createElement("div");
    block.className = "q-block";
    block.innerHTML = `<div class="label">${qIdx + 1}. ${q.question_text}</div>`;

    q.options.forEach((optText, oIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.textContent = optText;
      btn.onclick = () => {
        selectedAnswers[qIdx] = oIdx;
        block.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
      };
      block.appendChild(btn);
    });

    wrap.appendChild(block);
  });

  showView(viewQuiz);
}

async function submitQuiz() {
  const name = tgUser?.first_name || prompt("Ismingni kiriting:") || "Do'st";

  const res = await fetch(`/api/arena/${encodeURIComponent(startCode)}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      player_tg_id: currentTgId,
      player_name: name,
      selected_indices: selectedAnswers,
    }),
  });

  const data = await res.json();
  alert(`Natijangiz: ${data.score} / ${data.total} to'g'ri!`);
  await loadArena(startCode);
}

function addQuestionBlock(qText = "", o1 = "", o2 = "", o3 = "", correctIdx = 0) {
  const wrap = document.getElementById("create-questions");
  const idx = wrap.children.length + 1;

  const div = document.createElement("div");
  div.className = "q-block";
  div.innerHTML = `
    <label class="label">Savol #${idx}</label>
    <input type="text" class="new-q" value="${qText}" placeholder="Masalan: Eng yaxshi ko'rgan taomim?" />
    <input type="text" class="new-o1" value="${o1}" placeholder="1-variant (masalan: Osh)" />
    <input type="text" class="new-o2" value="${o2}" placeholder="2-variant (masalan: Manti)" />
    <input type="text" class="new-o3" value="${o3}" placeholder="3-variant (masalan: Lag'mon)" />
    <label class="label">To'g'ri javob qaysi?</label>
    <select class="new-correct">
      <option value="0" ${correctIdx === 0 ? "selected" : ""}>1-variant</option>
      <option value="1" ${correctIdx === 1 ? "selected" : ""}>2-variant</option>
      <option value="2" ${correctIdx === 2 ? "selected" : ""}>3-variant</option>
    </select>
  `;
  wrap.appendChild(div);
}

function showCreateView() {
  document.getElementById("owner-name").value = defaultName;
  const wrap = document.getElementById("create-questions");
  if (!wrap.children.length) {
    addQuestionBlock("Eng yaxshi ko'rgan taomim?", "Osh", "Manti", "Shashlik", 0);
    addQuestionBlock("Qaysi vaqtda uxlayman?", "23:00 da", "01:00 dan keyin", "21:00 da", 1);
    addQuestionBlock("Eng yoqtirgan ichimligim?", "Choy", "Kofe", "Sharbat", 0);
  }
  showView(viewCreate);
}

async function createArena() {
  const ownerName = document.getElementById("owner-name").value;
  const blocks = [...document.querySelectorAll("#create-questions .q-block")];

  const questions = blocks.map((b) => ({
    question_text: b.querySelector(".new-q").value,
    opt1: b.querySelector(".new-o1").value,
    opt2: b.querySelector(".new-o2").value,
    opt3: b.querySelector(".new-o3").value,
    correct_idx: Number(b.querySelector(".new-correct").value),
  }));

  const res = await fetch("/api/arena", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      owner_tg_id: currentTgId,
      owner_name: ownerName,
      questions,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.detail || "Xatolik yuz berdi");
    return;
  }

  const link = makeShareUrl(data.code);
  document.getElementById("share-link-input").value = link;
  document.getElementById("created-result").classList.remove("hidden");

  document.getElementById("btn-send-telegram").onclick = () => {
    shareLink(data.code, "Mening cho'qqimga kir va kim eng ko'p topishini sinab ko'r!");
  };
}

document.getElementById("btn-start-quiz").addEventListener("click", openQuiz);
document.getElementById("btn-submit-quiz").addEventListener("click", submitQuiz);
document.getElementById("btn-back-arena").addEventListener("click", () => showView(viewArena));
document.getElementById("btn-share-arena").addEventListener("click", () => {
  if (currentArenaData) {
    shareLink(currentArenaData.code, `${currentArenaData.owner_name}ning cho'qqisiga kir va eng tepaga chiq!`);
  }
});
document.getElementById("btn-make-mine").addEventListener("click", () => {
  startCode = "";
  showCreateView();
});
document.getElementById("btn-add-question").addEventListener("click", () => addQuestionBlock());
document.getElementById("btn-create-submit").addEventListener("click", createArena);

if (startCode) {
  loadArena(startCode);
} else {
  showCreateView();
}
