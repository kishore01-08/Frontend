// ✅ Backend base URL
const BASE_URL = "https://backend-3tyy.onrender.com/api";

/* ======================================================
   PAGE DETECTION (runs specific logic per page)
====================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const page = window.location.pathname.split("/").pop();

  if (page === "scourse.html") {
    setupChatbot();
  } else if (page === "list.html") {
    loadCourseDetails();
    setupChatbot(); // ✅ Also activate chatbot on list page
  }
});

/* ======================================================
   TOGGLE CHATBOT VISIBILITY
====================================================== */
function toggleChat() {
  const chatBox = document.getElementById("chat-box");
  if (!chatBox) return;
  chatBox.style.display = chatBox.style.display === "flex" ? "none" : "flex";
}

/* ======================================================
   OPEN COURSE LIST PAGE (used in "View Projects" buttons)
====================================================== */
function openList(course) {
  window.location.href = `list.html?course=${encodeURIComponent(course)}`;
}

/* ======================================================
   LOAD COURSE DETAILS (AI Intro + Projects)
====================================================== */
async function loadCourseDetails() {
  const params = new URLSearchParams(window.location.search);
  const course = params.get("course");
  const titleEl = document.getElementById("course-title");
  const descEl = document.getElementById("course-desc");
  const listEl = document.getElementById("project-list");

  if (!course || !titleEl || !descEl || !listEl) return;

  // Loading placeholders
  titleEl.textContent = course;
  descEl.textContent = "⏳ Loading course details...";
  listEl.innerHTML = "<div class='loading'>⏳ Loading project list...</div>";

  try {
    // 🧠 Fetch Course Intro
    const introRes = await fetch(`${BASE_URL}/course/intro/${course}`);
    const introData = await introRes.json();
    descEl.textContent = cleanAIText(introData.intro || "No introduction available.");

    // 🧠 Fetch Project Ideas
    const projRes = await fetch(`${BASE_URL}/course/projects/${course}`);
    const projData = await projRes.json();
    const rawProjects = projData.projects || "";
    const cleaned = cleanAIText(rawProjects);

    // Split by "Project" keywords (to separate blocks)
    const projects = cleaned.split(/(?=Project\s\d+:)/g).filter(p => p.trim() !== "");

    listEl.innerHTML = "";

    if (projects.length === 0) {
      listEl.innerHTML = "<p>No projects available.</p>";
      return;
    }

    // ✅ Render each project card
    projects.forEach(block => {
      const container = document.createElement("div");
      container.classList.add("project-card");

      // Format text (bold labels)
      const formattedHTML = formatProjectText(block);

      const contentEl = document.createElement("div");
      contentEl.classList.add("project-desc");
      contentEl.innerHTML = formattedHTML;

      container.appendChild(contentEl);
      listEl.appendChild(container);
    });
  } catch (err) {
    console.error("Error loading course details:", err);
    descEl.textContent = "⚠️ Failed to load AI content. Please try again.";
    listEl.innerHTML = "<p>⚠️ Could not load project list.</p>";
  }
}

/* ======================================================
   🧹 CLEAN AI TEXT — Removes Markdown/Symbols
====================================================== */
function cleanAIText(text) {
  return text
    .replace(/[*#>_`~-]+/g, "") // Remove markdown
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/* ======================================================
   🧠 FORMAT PROJECT TEXT — Bold Key Labels
====================================================== */
function formatProjectText(text) {
  return text
    .replace(/(Project\sIdea\s\d+:)/gi, "<strong>$1</strong>")
    .replace(/(Project\sTitle:)/gi, "<strong>$1</strong>")
    .replace(/(Description:)/gi, "<strong>$1</strong>")
    .replace(/(Technologies\sUsed:)/gi, "<strong>$1</strong>")
    .replace(/(Frontend:)/gi, "<strong>$1</strong>")
    .replace(/(Backend:)/gi, "<strong>$1</strong>")
    .replace(/(Database:)/gi, "<strong>$1</strong>")
    .replace(/(Realworld\sUse\sCase:)/gi, "<strong>$1</strong>")
    .replace(/\n/g, "<br>")
    .trim();
}

/* ======================================================
   💬 CHATBOT SETUP + CONNECTION
====================================================== */
function setupChatbot() {
  const chatBox = document.getElementById("chat-box");
  const chatContent = document.querySelector(".chat-content");
  const chatInput = document.querySelector(".chat-input input");
  const chatSendBtn = document.querySelector(".chat-input button");

  if (!chatBox || !chatInput || !chatSendBtn || !chatContent) {
    console.warn("Chatbot elements not found on this page.");
    return;
  }

  // Send button click
  chatSendBtn.addEventListener("click", () => {
    const message = chatInput.value.trim();
    if (message) {
      sendChatMessage(message, chatContent);
      chatInput.value = "";
    }
  });

  // Enter key press
  chatInput.addEventListener("keypress", e => {
    if (e.key === "Enter") {
      const message = chatInput.value.trim();
      if (message) {
        sendChatMessage(message, chatContent);
        chatInput.value = "";
      }
    }
  });
}

/* ======================================================
   🧠 CHATBOT BACKEND CALL
====================================================== */
async function sendChatMessage(message, chatContent) {
  appendChat("User", message, chatContent);
  appendChat("Assistant", "⏳ Thinking...", chatContent);

  try {
    const res = await fetch(`${BASE_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });

    const data = await res.json();
    const reply = data.reply || "⚠️ Sorry, I couldn't generate a response.";

    // Replace "Thinking..." with real response
    const lastMessage = chatContent.lastChild;
    lastMessage.innerHTML = `<strong>Assistant:</strong> ${reply}`;
  } catch (err) {
    console.error("Chat error:", err);
    appendChat("Assistant", "⚠️ Server error. Please try again.", chatContent);
  }
}

/* ======================================================
   APPEND MESSAGES TO CHAT UI
====================================================== */
function appendChat(sender, message, chatContent) {
  const msg = document.createElement("p");
  msg.innerHTML = `<strong>${sender}:</strong> ${message}`;
  chatContent.appendChild(msg);
  chatContent.scrollTop = chatContent.scrollHeight;
}
