const chatLog = document.getElementById("chatLog");
const composer = document.getElementById("composer");
const input = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const clearBtn = document.getElementById("clearBtn");
const counter = document.getElementById("counter");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const modeBadge = document.getElementById("modeBadge");
const startBtn = document.getElementById("startBtn");

const SUGGESTIONS = [
  "共青团的性质是什么？",
  "大学生入团的基本流程是什么？",
  "大学生入党的完整流程是怎样的？",
  "团组织关系怎么转到新学校？",
];

const WELCOME =
  "同学你好，我是青语，你的党团事务小助手。党团理论、入团入党流程、团费与组织关系，都可以问我。我会先给结论，再讲依据；遇到复杂个人情况，我会建议你找辅导员或学院团委确认。";

let history = [];
let busy = false;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgIcon(pathData, viewBox = "0 0 24 24") {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", pathData);
  svg.appendChild(path);
  return svg;
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    chatLog.scrollTop = chatLog.scrollHeight;
  });
}

function makeSuggestions() {
  const box = el("div", "suggest");
  for (const text of SUGGESTIONS) {
    const button = el("button", null, text);
    button.type = "button";
    button.addEventListener("click", () => sendQuestion(text));
    box.appendChild(button);
  }
  return box;
}

function buildWelcome() {
  const article = el("article", "msg msg-bot");
  const avatar = el("span", "avatar small", "青");
  avatar.setAttribute("aria-hidden", "true");
  const bubble = el("div", "bubble");
  bubble.appendChild(el("p", null, WELCOME));
  bubble.appendChild(makeSuggestions());
  article.append(avatar, bubble);
  return article;
}

function appendUser(text) {
  const article = el("article", "msg msg-user");
  const bubble = el("div", "bubble");
  bubble.appendChild(el("p", null, text));
  article.appendChild(bubble);
  chatLog.appendChild(article);
  scrollToBottom();
}

function appendTyping() {
  const article = el("article", "msg msg-bot");
  article.dataset.typing = "true";
  const avatar = el("span", "avatar small", "青");
  avatar.setAttribute("aria-hidden", "true");
  const bubble = el("div", "bubble");
  const typing = el("div", "typing");
  typing.setAttribute("aria-label", "青语正在输入");
  typing.append(el("i"), el("i"), el("i"));
  bubble.appendChild(typing);
  article.append(avatar, bubble);
  chatLog.appendChild(article);
  scrollToBottom();
  return article;
}

function removeTyping() {
  const node = chatLog.querySelector("[data-typing='true']");
  if (node) node.remove();
}

function sectionBlock(title, content) {
  const section = el("div", "answer-section");
  section.appendChild(el("h4", null, title));
  if (Array.isArray(content)) {
    const list = el("ol");
    for (const item of content) list.appendChild(el("li", null, item));
    section.appendChild(list);
  } else {
    section.appendChild(el("p", null, content));
  }
  return section;
}

function notesBlock(notes) {
  const section = el("div", "answer-section");
  section.appendChild(el("h4", null, "注意事项"));
  const list = el("ul");
  for (const item of notes) list.appendChild(el("li", null, item));
  section.appendChild(list);
  return section;
}

function appendBot(payload) {
  const article = el("article", "msg msg-bot");
  const avatar = el("span", "avatar small", "青");
  avatar.setAttribute("aria-hidden", "true");
  const bubble = el("div", "bubble");

  if (payload.fallback) {
    const box = el("div", "answer-fallback");
    box.appendChild(
      svgIcon("M12 3 2.6 20h18.8L12 3Zm0 6v5m0 3.2v.2"),
    );
    box.appendChild(el("p", null, payload.reply));
    bubble.appendChild(box);
  } else if (payload.sections) {
    bubble.appendChild(el("p", null, payload.reply));
    const wrap = el("div", "answer-sections");
    wrap.appendChild(sectionBlock("办理条件", payload.sections.condition));
    wrap.appendChild(sectionBlock("所需材料", payload.sections.materials));
    wrap.appendChild(sectionBlock("办理流程", payload.sections.steps));
    wrap.appendChild(notesBlock(payload.sections.notes || []));
    bubble.appendChild(wrap);
  } else {
    const text = String(payload.reply || "").replace(/\*\*/g, "");
    for (const paragraph of text.split(/\n{2,}/)) {
      const trimmed = paragraph.trim();
      if (trimmed) bubble.appendChild(el("p", null, trimmed));
    }
  }

  if (payload.sources && payload.sources.length) {
    const sources = el("div", "sources");
    sources.appendChild(el("span", null, "依据："));
    for (const source of payload.sources) {
      sources.appendChild(el("span", "source-chip", source.title));
    }
    bubble.appendChild(sources);
  }

  article.append(avatar, bubble);
  chatLog.appendChild(article);
  scrollToBottom();
  window.setTimeout(scrollToBottom, 180);
}

function setBusy(value) {
  busy = value;
  sendBtn.disabled = value;
  input.disabled = value;
  statusDot.classList.toggle("busy", value);
  statusText.textContent = value ? "正在整理答案…" : "已就绪";
  chatLog.setAttribute("aria-busy", value ? "true" : "false");
}

function updateCounter() {
  counter.textContent = `${input.value.length}/2000`;
}

function resetComposer() {
  input.value = "";
  updateCounter();
  input.focus();
}

async function sendQuestion(raw) {
  const text = String(raw || "").trim();
  if (!text || busy) return;
  if (text.length > 2000) {
    appendUser(text.slice(0, 2000));
    appendBot({ reply: "问题太长了，请控制在 2000 字以内再问我一次。", sources: [] });
    resetComposer();
    return;
  }

  appendUser(text);
  history.push({ role: "user", content: text });
  resetComposer();
  setBusy(true);
  appendTyping();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history: history.slice(-10, -1) }),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    removeTyping();
    appendBot(payload);
    history.push({ role: "assistant", content: payload.reply });
    if (payload.degraded) {
      statusText.textContent = "已切换本地知识库";
    }
  } catch (error) {
    removeTyping();
    appendBot({
      reply: "网络好像开小差了，请稍后再试。如果反复失败，可以刷新页面重新开始。",
      sources: [],
    });
  } finally {
    setBusy(false);
  }
}

function clearChat() {
  if (busy) return;
  history = [];
  chatLog.replaceChildren(buildWelcome());
  resetComposer();
  scrollToBottom();
}

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  sendQuestion(input.value);
});

input.addEventListener("input", updateCounter);

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendQuestion(input.value);
  }
});

clearBtn.addEventListener("click", clearChat);

startBtn.addEventListener("click", () => {
  document.getElementById("chat").scrollIntoView({ behavior: "smooth", block: "start" });
  window.setTimeout(() => input.focus(), 350);
});

document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-q]");
  if (trigger) {
    sendQuestion(trigger.dataset.q);
  }
});

fetch("/api/health")
  .then((response) => response.json())
  .then((data) => {
    if (data.mode === "ai") {
      modeBadge.textContent = "AI 增强";
      modeBadge.classList.add("ai");
    } else {
      modeBadge.textContent = "本地知识库";
      modeBadge.classList.remove("ai");
    }
  })
  .catch(() => {
    modeBadge.textContent = "连接异常";
    statusDot.classList.add("off");
  });

const initialQuestion = new URLSearchParams(window.location.search).get("q");
if (initialQuestion && initialQuestion.trim()) {
  input.value = initialQuestion.trim().slice(0, 2000);
  window.setTimeout(() => {
    sendQuestion(input.value);
    document.getElementById("chat").scrollIntoView({ block: "start" });
  }, 300);
}

updateCounter();
