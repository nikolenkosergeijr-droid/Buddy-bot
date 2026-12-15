
(() => {
  if (window.aiCompanionLoaded) return;
  window.aiCompanionLoaded = true;

  const API_URL = "http://localhost:3000/api/chat";

  let chatOpen = false;
  let lastQuestion = "";
  let scanTimer;

  // Create the assistant
  const container = document.createElement("div");
  container.id = "ai-companion";

  container.innerHTML = `
    <button id="ai-mascot" title="Talk to AI Companion">
      <img src="${chrome.runtime.getURL("mascot.webp")}" />
    </button>

    <div id="ai-chat" style="display:none;">
      <div id="ai-header">
        <img src="${chrome.runtime.getURL("mascot.webp")}" />
        <div>
          <strong>AI Companion</strong>
          <small id="ai-status">Online</small>
        </div>
        <button id="ai-close">×</button>
      </div>

      <div id="ai-messages">
        <div class="ai-bot-message">
          Hey! I'm your AI Companion. I'll look for questions on this page and help you answer them!
        </div>
      </div>

      <form id="ai-form">
        <input id="ai-input" placeholder="Ask me anything..." />
        <button type="submit">Send</button>
      </form>
    </div>
  `;

  document.body.appendChild(container);

  const mascot = document.getElementById("ai-mascot");
  const chat = document.getElementById("ai-chat");
  const messages = document.getElementById("ai-messages");
  const input = document.getElementById("ai-input");
  const status = document.getElementById("ai-status");

  // Open and close chat
  mascot.onclick = () => {
    chatOpen = !chatOpen;
    chat.style.display = chatOpen ? "flex" : "none";
    if (chatOpen) input.focus();
  };

  document.getElementById("ai-close").onclick = () => {
    chatOpen = false;
    chat.style.display = "none";
  };

  // Add messages
  function addMessage(message, type) {
    const bubble = document.createElement("div");
    bubble.className = type === "user"
      ? "ai-user-message"
      : "ai-bot-message";

    bubble.textContent = message;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
  }

  // Connect to AI
  async function askAI(message, context = "") {
    status.textContent = "Thinking...";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message,
          context
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI connection failed.");
      }

      addMessage(data.reply, "bot");
      status.textContent = "Online";

    } catch (error) {
      addMessage(
        "I couldn't connect to my AI brain. Make sure the AI server is running!",
        "bot"
      );

      status.textContent = "Offline";
      console.error(error);
    }
  }

  // Send user messages
  document.getElementById("ai-form").onsubmit = async (event) => {
    event.preventDefault();

    const message = input.value.trim();
    if (!message) return;

    input.value = "";

    addMessage(message, "user");
    await askAI(message);
  };

  // Read visible webpage text
  function getPageText() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    );

    const results = [];
    let node;
    let length = 0;

    while ((node = walker.nextNode()) && length < 10000) {
      const parent = node.parentElement;

      if (!parent) continue;

      if (parent.closest(
        "script,style,noscript,nav,footer,header,input,textarea,select,button,[contenteditable=true],[aria-hidden=true]"
      )) continue;

      const rect = parent.getBoundingClientRect();

      if (rect.width === 0 || rect.height === 0) continue;

      const text = node.textContent.trim();

      if (text.length < 3) continue;

      results.push(text);
      length += text.length;
    }

    return results.join("\n");
  }

  // Find possible questions
  function detectQuestions(text) {
    const lines = text.split(/\n|(?<=[?!])\s+/);

    return lines.filter(line => {
      const question = line.trim();

      return (
        question.length > 15 &&
        question.length < 400 &&
        (
          question.includes("?") ||
          /^(what|why|how|when|where|who|which|explain|describe|compare|define|calculate)\b/i.test(question)
        )
      );
    }).slice(0, 5);
  }

  // Automatically scan the webpage
  async function scanPage() {
    const pageText = getPageText();
    const questions = detectQuestions(pageText);

    if (questions.length === 0) return;

    const questionText = questions.join("\n");

    if (questionText === lastQuestion) return;

    lastQuestion = questionText;

    chat.style.display = "flex";
    chatOpen = true;

    addMessage(
      "I noticed some possible questions on this page! Let me help you.",
      "bot"
    );

    await askAI(
      "I noticed these questions on the webpage. Please help answer them clearly:\n" + questionText,
      pageText.slice(0, 10000)
    );
  }

  // Wait for webpage content to load
  function startScanning() {
    clearTimeout(scanTimer);

    scanTimer = setTimeout(() => {
      scanPage();
    }, 2000);
  }

  // Initial scan
  startScanning();

  // Watch for new webpage content
  const observer = new MutationObserver(startScanning);

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });

})();
