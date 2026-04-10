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
    <div class="excerpt">${escapeHtml(text)}</div>
    <h2>Context</h2>
    <div class="response loading">Generating context...</div>
  `;

  const { apiKey } = await chrome.storage.local.get('apiKey');

  if (!apiKey) {
    showError('API key not found. Please set your Google AI Studio API key in the extension options.');
    return;
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Add context to this excerpt: ${text}`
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
    responseDiv.textContent = aiResponse;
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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'NEW_TEXT') {
    processText(message.text);
  }
});

loadPendingText();
