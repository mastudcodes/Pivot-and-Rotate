const API_BASE = "http://localhost:8080";

const topicList = document.getElementById("topic-list");
const problemText = document.getElementById("problem-text");
const refreshBtn = document.getElementById("refresh-btn");
const DEBUG_RUN_ID = "run-1";

function debugLog(hypothesisId, location, message, data = {}) {
  // #region agent log
  fetch("http://127.0.0.1:7693/ingest/8dda0e6b-5914-41a2-a064-c5c2a9f387de", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "3f0adf"
    },
    body: JSON.stringify({
      sessionId: "3f0adf",
      runId: DEBUG_RUN_ID,
      hypothesisId,
      location,
      message,
      data,
      timestamp: Date.now()
    })
  }).catch(() => {});
  // #endregion
}

async function fetchTopics() {
  debugLog("H4", "frontend/script.js:28", "fetchTopics start", { apiBase: API_BASE });
  try {
    const res = await fetch(`${API_BASE}/api/topics`);
    if (!res.ok) {
      throw new Error("Could not fetch topics.");
    }
    const data = await res.json();
    debugLog("H4", "frontend/script.js:35", "fetchTopics success", { topicCount: (data.topics || []).length });
    renderTopics(data.topics || []);
  } catch (error) {
    debugLog("H4", "frontend/script.js:38", "fetchTopics error", { error: error.message });
    topicList.innerHTML = `<div class="topic-item"><strong>API Offline</strong><p>${error.message}</p></div>`;
  }
}

async function fetchChallenge() {
  debugLog("H5", "frontend/script.js:44", "fetchChallenge start", { apiBase: API_BASE });
  try {
    problemText.textContent = "Loading challenge...";
    const res = await fetch(`${API_BASE}/api/challenge`);
    if (!res.ok) {
      throw new Error("Could not fetch challenge.");
    }
    const data = await res.json();
    debugLog("H5", "frontend/script.js:52", "fetchChallenge success", { hasQuestion: !!data.question });
    problemText.textContent = data.question || "No challenge available right now.";
  } catch (error) {
    debugLog("H5", "frontend/script.js:55", "fetchChallenge error", { error: error.message });
    problemText.textContent = `Backend not running: ${error.message}`;
  }
}

function renderTopics(topics) {
  if (!topics.length) {
    topicList.innerHTML = `<div class="topic-item"><strong>No topics yet</strong><p>Add topics in C++ backend response.</p></div>`;
    return;
  }

  topicList.innerHTML = topics
    .map(
      (topic) => `
        <article class="topic-item">
          <strong>${topic.title}</strong>
          <p>${topic.description}</p>
        </article>
      `
    )
    .join("");
}

if (!topicList || !problemText || !refreshBtn) {
  debugLog("H3", "frontend/script.js:77", "DOM element missing", {
    topicList: !!topicList,
    problemText: !!problemText,
    refreshBtn: !!refreshBtn
  });
} else {
  debugLog("H3", "frontend/script.js:83", "DOM wired", {});
  refreshBtn.addEventListener("click", fetchChallenge);
  fetchTopics();
  fetchChallenge();
}

