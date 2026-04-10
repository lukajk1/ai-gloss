const SYSTEM_PROMPT = `Make a clear summary of what is being expressed in this excerpt from an academic or historical text, providing any basic context for more esoteric terms, phrases, figures, or institutions referenced.

Format as:

First, identify the source (choose the appropriate phrasing):
- If you're certain: "This excerpt is from [work/author]..."
- If you're uncertain but have a strong guess: "This excerpt is almost certainly from [work/author]..."
- If you don't know: "This excerpt appears to be from [general context/time period]..."

Then summarize what the author is expressing (choose appropriate verb like expressing, arguing, explaining, describing, etc.):
"[Author name if known] is [verb] that..."

Excerpt: `;


// 1. Identify where the excerpt is from if you are quite certain of its origin.
// 2. Provide said clear summary and (if necessary) explanation of terms.
// 3. Keep it concise - this is a quick reference lookup, not a comprehensive explanation.


const contentDiv = document.getElementById('content');

async function loadPendingText() {
  const { pendingText } = await chrome.storage.local.get('pendingText');
  if (pendingText) {
    await processText(pendingText);
    chrome.storage.local.remove('pendingText');
  }
}

async function processText(text) {
  contentDiv.innerHTML = `
    <h2>Excerpt</h2>
    <div class="excerpt-container">
      <div class="excerpt collapsed">${escapeHtml(text)}</div>
      <div class="excerpt-toggle">Show more</div>
    </div>
    <h2>Context</h2>
    <div class="response loading">Generating context...</div>
  `;

  setupExcerptToggle();

  const { apiKey, selectedModel } = await chrome.storage.local.get(['apiKey', 'selectedModel']);

  if (!apiKey) {
    showError('API key not found. Please set your Google AI Studio API key in the extension options.');
    return;
  }

  const model = selectedModel || 'gemini-2.5-flash-lite';

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: SYSTEM_PROMPT + text
            }]
          }]
        })
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';

    const responseDiv = contentDiv.querySelector('.response');
    responseDiv.innerHTML = marked.parse(aiResponse);
    responseDiv.classList.remove('loading');
  } catch (error) {
    showError(`Error: ${error.message}`);
  }
}

function showError(message) {
  contentDiv.innerHTML = `<div class="error">${escapeHtml(message)}</div>`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function setupExcerptToggle() {
  const excerptDiv = contentDiv.querySelector('.excerpt');
  const toggleDiv = contentDiv.querySelector('.excerpt-toggle');

  if (!excerptDiv || !toggleDiv) return;

  toggleDiv.addEventListener('click', () => {
    if (excerptDiv.classList.contains('collapsed')) {
      excerptDiv.classList.remove('collapsed');
      toggleDiv.textContent = 'Show less';
      toggleDiv.classList.add('expanded');
    } else {
      excerptDiv.classList.add('collapsed');
      toggleDiv.textContent = 'Show more';
      toggleDiv.classList.remove('expanded');
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'NEW_TEXT') {
    processText(message.text);
  }
});

loadPendingText();
