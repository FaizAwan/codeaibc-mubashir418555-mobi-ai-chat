/* Mobi AI Chat - complete app logic (localStorage-based, no backend needed) */
(function () {
  "use strict";

  /* ---------- Storage helpers ---------- */
  const store = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
      catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    }
  };

  /* ---------- State ---------- */
  let chats = store.get("mobi_chats", []);   // [{id, title, messages:[{role,text,liked}]}]
  let currentId = store.get("mobi_current", null);
  let settings = store.get("mobi_settings", { theme: "light", language: "auto", personality: "friendly" });

  /* ---------- DOM ---------- */
  const $ = (id) => document.getElementById(id);
  const messagesEl = $("messages");
  const chatListEl = $("chat-list");
  const inputEl = $("message-input");
  const suggestedEl = $("suggested-prompts");

  /* ---------- Theme ---------- */
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", settings.theme);
    const icon = $("theme-icon");
    if (icon) icon.innerHTML = settings.theme === "dark"
      ? '<circle cx="12" cy="12" r="5" fill="currentColor"/>'
      : '<path fill="currentColor" d="M12 3a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1zm5.657 2.343a1 1 0 0 1 1.414 0l1.414 1.414a1 1 0 1 1-1.414 1.414L18.07 6.757a1 1 0 0 1 0-1.414zM21 11a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1zm-3.343 6.657a1 1 0 0 1 0 1.414l-1.414 1.414a1 1 0 1 1-1.414-1.414l1.414-1.414a1 1 0 0 1 1.414 0zM12 17a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1zm-5.657-2.343a1 1 0 0 1 0 1.414L4.93 17.485a1 1 0 1 1-1.414-1.414l1.414-1.414a1 1 0 0 1 1.414 0zM3 11a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1zm3.343-6.657a1 1 0 0 1 1.414 0L9.07 5.757a1 1 0 1 1-1.414 1.414L4.93 5.757a1 1 0 0 1 0-1.414z"/>';
  }
  $("theme-toggle").addEventListener("click", () => {
    settings.theme = settings.theme === "dark" ? "light" : "dark";
    store.set("mobi_settings", settings);
    applyTheme();
  });

  /* ---------- Chats ---------- */
  function saveChats() {
    store.set("mobi_chats", chats);
    store.set("mobi_current", currentId);
  }
  function currentChat() {
    return chats.find(c => c.id === currentId) || null;
  }
  function newChat() {
    const chat = { id: "c" + Date.now(), title: "New Chat", messages: [] };
    chats.unshift(chat);
    currentId = chat.id;
    saveChats();
    renderChatList();
    renderMessages();
    inputEl.focus();
  }
  function deleteChat(id) {
    if (!confirm("Delete this chat?")) return;
    chats = chats.filter(c => c.id !== id);
    if (currentId === id) currentId = chats[0]?.id ?? null;
    saveChats();
    renderChatList();
    renderMessages();
  }
  function renameChat(id) {
    const chat = chats.find(c => c.id === id);
    if (!chat) return;
    const name = prompt("Rename chat:", chat.title);
    if (name && name.trim()) { chat.title = name.trim(); saveChats(); renderChatList(); }
  }

  function renderChatList(filter = "") {
    chatListEl.innerHTML = "";
    const list = chats.filter(c => c.title.toLowerCase().includes(filter.toLowerCase()));
    if (!list.length) {
      const li = document.createElement("li");
      li.className = "chat-item";
      li.textContent = "No chats yet";
      chatListEl.appendChild(li);
      return;
    }
    list.forEach(chat => {
      const li = document.createElement("li");
      li.className = "chat-item" + (chat.id === currentId ? " active" : "");
      const span = document.createElement("span");
      span.textContent = chat.title;
      li.appendChild(span);

      const renameBtn = document.createElement("button");
      renameBtn.textContent = "✏️"; renameBtn.title = "Rename"; renameBtn.setAttribute("aria-label", "Rename chat");
      renameBtn.addEventListener("click", (e) => { e.stopPropagation(); renameChat(chat.id); });

      const delBtn = document.createElement("button");
      delBtn.textContent = "🗑️"; delBtn.title = "Delete"; delBtn.setAttribute("aria-label", "Delete chat");
      delBtn.addEventListener("click", (e) => { e.stopPropagation(); deleteChat(chat.id); });

      const actions = document.createElement("span");
      actions.style.marginLeft = "auto";
      actions.append(renameBtn, delBtn);
      li.appendChild(actions);
      li.addEventListener("click", () => {
        currentId = chat.id; saveChats(); renderChatList(); renderMessages();
        document.querySelector(".sidebar").classList.remove("open");
      });
      chatListEl.appendChild(li);
    });
  }

  /* ---------- Messages ---------- */
  function renderMessages() {
    messagesEl.innerHTML = "";
    const chat = currentChat();
    const hasMsgs = chat && chat.messages.length;
    suggestedEl.hidden = !!hasMsgs;
    $("chat-title").textContent = chat ? chat.title : "New Chat";
    if (!hasMsgs) return;
    chat.messages.forEach(m => appendMessageEl(m.role, m.text, m));
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function appendMessageEl(role, text, data) {
    const wrap = document.createElement("div");
    wrap.className = "message " + (role === "user" ? "user" : "ai");

    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.textContent = role === "user" ? "🧑" : "🤖";
    wrap.appendChild(avatar);

    const body = document.createElement("div");
    body.className = "msg-body";
    body.textContent = text;
    wrap.appendChild(body);

    if (role === "ai") {
      const actions = document.createElement("div");
      actions.className = "actions";
      const mkBtn = (label, title, fn) => {
        const b = document.createElement("button");
        b.textContent = label; b.title = title; b.setAttribute("aria-label", title);
        b.addEventListener("click", fn);
        return b;
      };
      actions.append(
        mkBtn("📋", "Copy answer", () => { navigator.clipboard?.writeText(text); }),
        mkBtn("🔊", "Read aloud", () => speak(text)),
        mkBtn("👍", "Like", () => { data.liked = 1; saveChats(); }),
        mkBtn("👎", "Dislike", () => { data.liked = -1; saveChats(); }),
        mkBtn("🔁", "Regenerate", () => regenerate())
      );
      wrap.appendChild(actions);
    }
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return wrap;
  }

  function showTyping() {
    const wrap = document.createElement("div");
    wrap.className = "message ai typing";
    wrap.id = "typing-msg";
    wrap.innerHTML = '<span class="avatar">🤖</span><span class="dots"><i></i><i></i><i></i></span>';
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function hideTyping() { $("typing-msg")?.remove(); }

  /* ---------- Language detection ---------- */
  function detectLanguage(text) {
    if (settings.language !== "auto") return settings.language;
    if (/[\u0600-\u06FF]/.test(text)) return "urdu";
    const roman = /\b(kya|kaise|kaisay|aap|tum|hai|hain|nahi|mujhe|mera|bhai|acha|theek|banao|batao|karo|karna|kar do|batao|matalab|zara)\b/i;
    if (roman.test(text)) return "roman";
    return "english";
  }

  /* ---------- Simulated AI brain (rule-based, offline) ---------- */
  function aiReply(userText) {
    const lang = detectLanguage(userText);
    const t = userText.toLowerCase();
    const p = settings.personality;
    let reply;

    // Math: simple arithmetic like 12 + 5 * 3
    const mathMatch = t.match(/^[\d\s+\-*/().^]+$/);
    if (mathMatch && /[+\-*/]/.test(mathMatch[0])) {
      try {
        const val = Function('"use strict";return (' + mathMatch[0].replace(/\^/g, "**") + ')')();
        reply = `Let's solve it step by step:\n1. Expression: ${mathMatch[0].trim()}\n2. Apply order of operations (BODMAS).\n3. Answer: ${val}\n\nYeh kaise aya? BODMAS ke mutabiq pehle brackets, phir division/multiplication, phir addition/subtraction.`;
      } catch { reply = "Sorry, I couldn't parse that maths expression. Try like: 12 + 5 * 3"; }
    }
    else if (/\b(joke|jokes|hasi|mazak|lataif|chutkula)\b/.test(t)) {
      reply = lang === "urdu" ? "ایک سوال: سب سے تیز کون چلتا ہے؟ جواب: سوچ، کیونکہ دماغ میں دوڑتی ہے! 😄"
        : lang === "roman" ? "Ek dost dosre se: 'Yaar tum kitne lazy ho?' Dosra: 'Main lazy nahi, main energy bachata hoon!' 😄"
        : "Why did the computer go to the doctor? Because it caught a virus! 😄 Want another one?";
    }
    else if (/\b(shayari|poem|poetry|ghazal|nazm)\b/.test(t)) {
      reply = "Chand ki roshni si aapki baat,\nDil ke kareeb hai aapki raat,\nJo bhi likho, likho dil se,\nHar lafz mein ho pyaari si baat. ✨";
    }
    else if (/\b(story|kahani)\b/.test(t)) {
      reply = "**A Story for You**\n\nOnce upon a time in a small village, a boy named Ali found a glowing stone in the river. Every night the stone whispered one wise sentence to him. Ali grew up listening, and became the kindest man in the village. On his last day, he gave the stone to a child and said: 'Wisdom is not in the stone — it is in listening.' 🌟\n\nKya aap chahte hain yeh story lambi ho ya kisi aur topic par ho?";
    }
    else if (/\b(youtube|title|thumbnail|hashtag)\b/.test(t)) {
      reply = "**YouTube Title Ideas**\n1. 10 Secrets Nobody Tells You!\n2. I Tried It For 30 Days — Shocking Result\n3. The Truth About " + (userText.slice(0, 30) || "This Topic") + "\n4. Beginner to Pro in 10 Minutes\n5. You Won't Believe What Happened Next\n\n**Hashtags:** #viral #trending #youtube #shorts #tips";
    }
    else if (/\b(homework|assignment|essay|likhne|application|science|physics|chemistry|biology)\b/.test(t)) {
      reply = "Sure! I can help with homework. 📚 Please share the exact question, and I'll explain it step by step — maths, science, essay ya application, sab kuch batao. (Aap Urdu ya Roman Urdu mein bhi likh sakte hain.)";
    }
    else if (/\b(code|coding|javascript|python|html|css|function|program)\b/.test(t)) {
      reply = "Here's a quick example:\n\nfunction greet(name) {\n  return 'Hello, ' + name + '!';\n}\nconsole.log(greet('Mubashir'));\n\nYeh function naam leta hai aur greeting return karta hai. Apna exact requirement batayein — language, problem — main pura code likh kar samjhaunga. 💻";
    }
    else if (/\b(business|marketing|ad|plan|startup|idea)\b/.test(t)) {
      reply = "**Marketing Ideas**\n1. Start with WhatsApp status marketing — free and powerful in Pakistan.\n2. Make short reels of your product.\n3. Offer a first-order discount.\n4. Collect reviews and post them weekly.\n\nApna product/business batayein, main full plan aur ad text likh doonga. 🚀";
    }
    else if (lang === "urdu") {
      reply = "آپ کا سوال سمجھ گیا۔ 🌟 براہ کرم تفصیل سے بتائیں کہ آپ کیا چاہتے ہیں — ہوم ورک، کہانی، کوڈ یا کاروبار — میں مدد کروں گا۔";
    }
    else if (lang === "roman") {
      reply = "Ji bilkul! 🌟 Aap ka sawaal samajh gaya. Thora tafseel se batayein — homework, story, code ya business — main poori madad karunga.";
    }
    else {
      reply = "Great question! 🌟 To give you the best answer, tell me a bit more about what you need — homework help, a story, code, business ideas, ya koi aur madad? Main English, Urdu aur Roman Urdu teeno mein jawab de sakta hoon.";
    }

    // Personality flavour
    if (p === "teacher") reply = "📚 Let's learn this properly:\n\n" + reply;
    if (p === "funny") reply += "\n\n😄 (Sheru Bhai style: mast sawaal tha bhai!)";
    if (p === "professional") reply = reply.replace(/😄|🌟|😊/g, "").trim();
    return reply;
  }

  /* ---------- Send flow ---------- */
  let busy = false;
  function send(text) {
    text = (text ?? inputEl.value).trim();
    if (!text || busy) return;
    let chat = currentChat();
    if (!chat) { newChat(); chat = currentChat(); }
    chat.title = chat.messages.length ? chat.title : text.slice(0, 30);
    const userMsg = { role: "user", text };
    chat.messages.push(userMsg);
    saveChats();
    appendMessageEl("user", text, userMsg);
    inputEl.value = "";
    suggestedEl.hidden = true;

    busy = true;
    showTyping();
    const reply = aiReply(text);
    setTimeout(() => {
      hideTyping();
      const aiMsg = { role: "ai", text: reply, liked: 0 };
      chat.messages.push(aiMsg);
      saveChats();
      appendMessageEl("ai", reply, aiMsg);
      renderChatList();
      busy = false;
    }, 700 + Math.random() * 600);
  }

  function regenerate() {
    const chat = currentChat();
    if (!chat || busy) return;
    // Remove last AI message, then re-answer the last user message
    if (chat.messages.length && chat.messages[chat.messages.length - 1].role === "ai") chat.messages.pop();
    const lastUser = [...chat.messages].reverse().find(m => m.role === "user");
    if (!lastUser) return;
    saveChats();
    renderMessages();
    busy = true; showTyping();
    const reply = aiReply(lastUser.text);
    setTimeout(() => {
      hideTyping();
      const aiMsg = { role: "ai", text: reply, liked: 0 };
      chat.messages.push(aiMsg);
      saveChats(); appendMessageEl("ai", reply, aiMsg); busy = false;
    }, 700);
  }

  $("send-btn").addEventListener("click", () => send());
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  });

  /* ---------- Suggested prompts ---------- */
  suggestedEl.querySelectorAll(".prompt-btn").forEach(btn => {
    btn.addEventListener("click", () => send(btn.textContent));
  });

  /* ---------- Search ---------- */
  $("search-chats").addEventListener("input", (e) => renderChatList(e.target.value));

  /* ---------- New chat ---------- */
  $("new-chat-btn").addEventListener("click", newChat);

  /* ---------- Image attach ---------- */
  $("attach-btn").addEventListener("click", () => $("image-input").click());
  $("image-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    inputEl.value = (inputEl.value ? inputEl.value + " " : "") + "[Photo: " + file.name + "] ";
    inputEl.focus();
    e.target.value = "";
  });

  /* ---------- Voice input (Web Speech API) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    const rec = new SR();
    rec.lang = "en-US"; rec.interimResults = false;
    let listening = false;
    const voiceBtn = $("voice-btn");
    voiceBtn.addEventListener("click", () => {
      if (listening) { rec.stop(); return; }
      rec.start(); listening = true;
      voiceBtn.textContent = "⏺"; voiceBtn.title = "Stop listening";
    });
    rec.addEventListener("result", (e) => {
      inputEl.value += e.results[0][0].transcript;
      inputEl.focus();
    });
    rec.addEventListener("end", () => {
      listening = false; voiceBtn.textContent = "🎤"; voiceBtn.title = "Voice input";
    });
    rec.addEventListener("error", () => {
      listening = false; voiceBtn.textContent = "🎤";
      alert("Voice input not available. Use Chrome and allow microphone access.");
    });
  } else {
    $("voice-btn").addEventListener("click", () => alert("Voice input is not supported in this browser. Try Chrome."));
  }

  /* ---------- Read aloud (speech synthesis) ---------- */
  function speak(text) {
    if (!("speechSynthesis" in window)) { alert("Read aloud is not supported in this browser."); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = /[\u0600-\u06FF]/.test(text) ? "ur-PK" : "en-US";
    speechSynthesis.speak(u);
  }

  /* ---------- Settings modal ---------- */
  const modal = document.createElement("dialog");
  modal.className = "modal";
  modal.innerHTML = `
    <h3>Settings</h3>
    <label>Language
      <select id="set-lang">
        <option value="auto">Auto detect</option>
        <option value="english">English</option>
        <option value="urdu">Urdu</option>
        <option value="roman">Roman Urdu</option>
      </select>
    </label>
    <label>AI Personality
      <select id="set-personality">
        <option value="friendly">Friendly</option>
        <option value="teacher">Teacher</option>
        <option value="funny">Funny</option>
        <option value="professional">Professional</option>
      </select>
    </label>
    <button id="set-save" class="btn-primary">Save</button>
    <button id="set-close">Close</button>`;
  document.body.appendChild(modal);
  $("settings-btn").addEventListener("click", () => {
    $("set-lang").value = settings.language;
    $("set-personality").value = settings.personality;
    modal.showModal();
  });
  modal.querySelector("#set-save").addEventListener("click", () => {
    settings.language = $("set-lang").value;
    settings.personality = $("set-personality").value;
    store.set("mobi_settings", settings);
    modal.close();
  });
  modal.querySelector("#set-close").addEventListener("click", () => modal.close());

  /* ---------- Mobile sidebar toggle ---------- */
  const menuBtn = document.createElement("button");
  menuBtn.id = "menu-btn"; menuBtn.className = "icon-btn";
  menuBtn.setAttribute("aria-label", "Open chat list");
  menuBtn.textContent = "☰";
  document.querySelector(".app-header").prepend(menuBtn);
  menuBtn.addEventListener("click", () => document.querySelector(".sidebar").classList.toggle("open"));

  /* ---------- Init ---------- */
  applyTheme();
  if (!chats.length) newChat(); else { renderChatList(); renderMessages(); }
})();