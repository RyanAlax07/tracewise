const form = document.querySelector("#analyze-form");
const input = document.querySelector("#trace-input");
const analyzeButton = document.querySelector("#analyze-button");
const statusMessage = document.querySelector("#status-message");
const resultCard = document.querySelector("#result");
const charCount = document.querySelector("#char-count");
const privacyCopy = document.querySelector("#privacy-copy");
const privacyNote = document.querySelector("#privacy-note");
const modePill = document.querySelector("#mode-pill");
const modeLabel = document.querySelector("#mode-label");

const samples = {
  type: `TypeError: Cannot read properties of undefined (reading 'id')
    at renderUser (src/components/UserCard.js:18:22)
    at updateView (src/app.js:42:9)
    at processQueue (src/runtime.js:101:5)`,
  module: `Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'date-fn' imported from /workspace/src/report.js
    at packageResolve (node:internal/modules/esm/resolve:859:9)
    at moduleResolve (node:internal/modules/esm/resolve:926:18)
    at defaultResolve (node:internal/modules/esm/resolve:1156:11)`,
  network: `Error: connect ECONNREFUSED 127.0.0.1:5432
    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1607:16)`,
};

let latestResult = null;

function setBusy(busy) {
  analyzeButton.disabled = busy;
  analyzeButton.querySelector(".button-label").textContent = busy ? "Reading the trace…" : "Explain this error";
}

function setMessage(message, kind = "") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${kind}`.trim();
}

function updateCount() {
  charCount.textContent = `${input.value.length.toLocaleString()} / 12,000`;
}

function addFrame(frame) {
  const item = document.createElement("li");
  const fn = document.createElement("span");
  fn.className = "frame-function";
  fn.textContent = `${frame.function} `;
  const location = document.createElement("span");
  location.textContent = `${frame.file}:${frame.line}${frame.column ? `:${frame.column}` : ""}`;
  item.append(fn, location);
  return item;
}

function renderResult(result) {
  latestResult = result;
  document.querySelector("#result-title").textContent = result.title;
  document.querySelector("#result-summary").textContent = result.summary;
  document.querySelector("#result-cause").textContent = result.likelyCause;
  const steps = document.querySelector("#result-steps");
  steps.replaceChildren(...result.nextSteps.map((step) => {
    const item = document.createElement("li");
    item.textContent = step;
    return item;
  }));

  const framesSection = document.querySelector("#frames-section");
  const frames = document.querySelector("#result-frames");
  frames.replaceChildren(...result.frames.map(addFrame));
  framesSection.hidden = result.frames.length === 0;

  const mode = document.querySelector("#result-mode");
  mode.textContent = result.mode === "ai" ? "AI-ASSISTED" : "LOCAL";
  mode.classList.toggle("ai", result.mode === "ai");
  resultCard.hidden = false;
  resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function loadHealth() {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) return;
    const health = await response.json();
    if (health.aiEnabled) {
      modePill.classList.add("ai");
      modeLabel.textContent = "AI enabled";
      privacyNote.classList.add("external");
      privacyCopy.textContent = "AI is enabled. Submitted traces go to your configured provider.";
    }
  } catch {
    // Health is an enhancement; local analysis remains available if it is unreachable.
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const stackTrace = input.value.trim();
  if (!stackTrace) {
    setMessage("Paste a stack trace or pick a sample to get started.");
    input.focus();
    return;
  }

  resultCard.hidden = true;
  setMessage("");
  setBusy(true);
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stackTrace }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Analysis could not be completed.");
    renderResult(payload);
    setMessage("Analysis ready. Check the suggestions against your code.", "success");
  } catch (error) {
    setMessage(error.message || "Could not reach Tracewise. Check your connection and try again.");
  } finally {
    setBusy(false);
  }
});

input.addEventListener("input", updateCount);
document.querySelectorAll("[data-sample]").forEach((button) => {
  button.addEventListener("click", () => {
    input.value = samples[button.dataset.sample];
    updateCount();
    input.focus();
    setMessage("");
  });
});

document.querySelector("#copy-button").addEventListener("click", async () => {
  if (!latestResult) return;
  const text = [
    latestResult.title,
    "",
    `In plain English: ${latestResult.summary}`,
    `Likely cause: ${latestResult.likelyCause}`,
    "",
    "Good next steps:",
    ...latestResult.nextSteps.map((step, index) => `${index + 1}. ${step}`),
  ].join("\n");
  try {
    await navigator.clipboard.writeText(text);
    setMessage("Analysis copied to clipboard.", "success");
  } catch {
    setMessage("Clipboard access is unavailable in this browser.");
  }
});

document.querySelector("#clear-button").addEventListener("click", () => {
  resultCard.hidden = true;
  latestResult = null;
  setMessage("");
  input.focus();
});

updateCount();
loadHealth();
