// ── CONFIG ──────────────────────────────────────────
// Paste your Anthropic API key here
const API_KEY = "YOUR_API_KEY_HERE";
const MODEL   = "claude-sonnet-4-20250514";

// ── STATE ────────────────────────────────────────────
let conversations = JSON.parse(localStorage.getItem("chats") || "[]");
let currentId     = null;
let isLoading     = false;

// ── INIT ─────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
  renderHistory();
  if (conversations.length > 0) loadConversation(conversations[0].id);
  if (API_KEY === "YOUR_API_KEY_HERE") showApiBanner();
});

function showApiBanner() {
  const banner = document.createElement("div");
  banner.className = "api-banner";
  banner.innerHTML = `⚠ Add your Anthropic API key in <code>app.js</code> (line 3) to enable chat.
    Get one at <a href="https://console.anthropic.com" target="_blank">console.anthropic.com</a>`;
  document.getElementById("messages").prepend(banner);
}

function getConversation(id) {
  return conversations.find(c => c.id === id);
}

function newChat() {
  const id = "chat_" + Date.now();
  conversations.unshift({ id, title: "New Conversation", messages: [] });
  saveChats();
  loadConversation(id);
}

function loadConversation(id) {
  currentId = id;
  const conv = getConversation(id);
  if (!conv) return;

  document.getElementById("headerTitle").textContent = conv.title;
  const container = document.getElementById("messages");
  container.innerHTML = "";

  if (conv.messages.length === 0) {
    container.innerHTML = `
      <div class="welcome-screen" id="welcomeScreen">
        <div class="welcome-icon">✦</div>
        <h1>What can I help with?</h1>
        <p>Ask me anything — code, writing, analysis, ideas.</p>
        <div class="suggestions">
          <button class="suggest-pill" onclick="fillSuggestion('Explain how APIs work in simple terms')">Explain APIs simply</button>
          <button class="suggest-pill" onclick="fillSuggestion('Write a Python function to sort a list')">Python sort function</button>
          <button class="suggest-pill" onclick="fillSuggestion('Give me 5 startup ideas for 2025')">Startup ideas 2025</button>
          <button class="suggest-pill" onclick="fillSuggestion('Review this code for bugs: ')">Code review</button>
        </div>
      </div>`;
  } else {
    conv.messages.forEach(msg => appendBubble(msg.role, msg.content, false));
  }

  renderHistory();
  scrollToBottom();
}

function clearChat() {
  const conv = getConversation(currentId);
  if (!conv) return;
  conv.messages = [];
  conv.title = "New Conversation";
  saveChats();
  loadConversation(currentId);
}

async function sendMessage() {
  const input = document.getElementById("userInput");
  const text  = input.value.trim();
  if (!text || isLoading) return;

  const welcome = document.getElementById("welcomeScreen");
  if (welcome) welcome.remove();

  if (!currentId) newChat();

  const conv = getConversation(currentId);
  conv.messages.push({ role: "user", content: text });
  if (conv.messages.length === 1) {
    conv.title = text.slice(0, 42) + (text.length > 42 ? "…" : "");
    document.getElementById("headerTitle").textContent = conv.title;
  }

  input.value = "";
  input.style.height = "auto";
  appendBubble("user", text);
  saveChats();
  renderHistory();

  const typingId = showTyping();
  isLoading = true;
  document.getElementById("sendBtn").disabled = true;

  try {
    const reply = await callClaude(conv.messages);
    removeTyping(typingId);
    conv.messages.push({ role: "assistant", content: reply });
    appendBubble("assistant", reply);
    saveChats();
  } catch (err) {
    removeTyping(typingId);
    appendBubble("assistant", `❌ Error: ${err.message}`);
  } finally {
    isLoading = false;
    document.getElementById("sendBtn").disabled = false;
  }
}

async function callClaude(messages) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type":      "application/json",
      "x-api-key":         API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model: MODEL, max_tokens: 2048, messages }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${res.status}`);
  }

  const data = await res.json();
  return data.content[0].text;
}

function appendBubble(role, content, animate = true) {
  const container = document.getElementById("messages");
  const div = document.createElement("div");
  div.className = `message ${role}`;
  if (!animate) div.style.animation = "none";

  const avatar = `<div class="msg-avatar">${role === "assistant" ? "✦" : "U"}</div>`;
  const bubble = `<div class="msg-bubble">${formatContent(content)}</div>`;

  div.innerHTML = role === "assistant" ? avatar + bubble : bubble + avatar;
  container.appendChild(div);
  scrollToBottom();
}

function formatContent(text) {
  text = text.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) =>
    `<pre><code>${escapeHtml(code.trim())}</code></pre>`);
  text = text.replace(/`([^`]+)`/g, (_, c) => `<code>${escapeHtml(c)}</code>`);
  text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\n/g, "<br>");
  return text;
}

function escapeHtml(s) {
  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

function showTyping() {
  const id = "typing_" + Date.now();
  const container = document.getElementById("messages");
  const div = document.createElement("div");
  div.id = id;
  div.className = "message assistant";
  div.innerHTML = `
    <div class="msg-avatar">✦</div>
    <div class="msg-bubble">
      <div class="typing-dot"><span></span><span></span><span></span></div>
    </div>`;
  container.appendChild(div);
  scrollToBottom();
  return id;
}

function removeTyping(id) { document.getElementById(id)?.remove(); }

function scrollToBottom() {
  const c = document.getElementById("messages");
  c.scrollTop = c.scrollHeight;
}

function renderHistory() {
  const el = document.getElementById("chatHistory");
  el.innerHTML = conversations.map(c => `
    <div class="history-item ${c.id === currentId ? "active" : ""}"
         onclick="loadConversation('${c.id}')">
      ${escapeHtml(c.title)}
    </div>`).join("");
}

function handleKey(e) {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
}

function autoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 160) + "px";
}

function fillSuggestion(text) {
  const input = document.getElementById("userInput");
  input.value = text;
  input.focus();
  autoResize(input);
}

function saveChats() {
  localStorage.setItem("chats", JSON.stringify(conversations));
}