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
const chatInput = document.getElementById('chatInput');
const sendButton = document.getElementById('sendButton');

// Conversation state
let conversationHistory = [];
let currentExcerpt = '';
let apiKey = '';
let selectedModel = '';

async function loadPendingText() {
  const { pendingText } = await chrome.storage.local.get('pendingText');
  if (pendingText) {
    await processText(pendingText);
    chrome.storage.local.remove('pendingText');
  }
}

async function processText(text) {
  // Reset conversation for new excerpt
  currentExcerpt = text;
  conversationHistory = [];

  contentDiv.innerHTML = `
    <h2>Excerpt</h2>
    <div class="excerpt-container">
      <div class="excerpt collapsed">${escapeHtml(text)}</div>
      <div class="excerpt-toggle">Show more</div>
    </div>
    <h2>Context</h2>
    <div id="conversation"></div>
  `;

  setupExcerptToggle();

  const storage = await chrome.storage.local.get(['apiKey', 'selectedModel']);
  apiKey = storage.apiKey;
  selectedModel = storage.selectedModel || 'gemini-2.5-flash-lite';

  if (!apiKey) {
    showError('API key not found. Please set your Google AI Studio API key in the extension options.');
    return;
  }

  // Send initial request with system prompt
  const initialPrompt = SYSTEM_PROMPT + text;
  await sendMessage(initialPrompt, true);
}

async function sendMessage(userMessage, isInitial = false) {
  // Add user message to history (except for initial system prompt)
  if (!isInitial) {
    conversationHistory.push({
      role: 'user',
      parts: [{ text: userMessage }]
    });
    appendMessageToUI('user', userMessage);
  }

  // Show loading state
  appendMessageToUI('loading', 'Thinking...');

  try {
    // Build contents array for API
    const contents = isInitial
      ? [{ parts: [{ text: userMessage }] }]
      : conversationHistory;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ contents })
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';

    // Remove loading indicator
    removeLoadingIndicator();

    // Add assistant response to history
    conversationHistory.push({
      role: 'model',
      parts: [{ text: aiResponse }]
    });

    // Display assistant response
    appendMessageToUI('assistant', aiResponse);
  } catch (error) {
    removeLoadingIndicator();
    appendMessageToUI('error', `Error: ${error.message}`);
  }
}

function appendMessageToUI(role, content) {
  const conversationDiv = document.getElementById('conversation');

  if (role === 'loading') {
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'response loading';
    loadingDiv.id = 'loading-indicator';
    loadingDiv.textContent = content;
    conversationDiv.appendChild(loadingDiv);
  } else if (role === 'user') {
    const userDiv = document.createElement('div');
    userDiv.className = 'user-message';
    userDiv.innerHTML = `<strong>You:</strong> ${escapeHtml(content)}`;
    conversationDiv.appendChild(userDiv);
  } else if (role === 'assistant') {
    const assistantDiv = document.createElement('div');
    assistantDiv.className = 'response';
    assistantDiv.innerHTML = `
      <div class="model-label">${selectedModel}</div>
      ${marked.parse(content)}
    `;
    conversationDiv.appendChild(assistantDiv);
  } else if (role === 'error') {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.textContent = content;
    conversationDiv.appendChild(errorDiv);
  }

  // Scroll to bottom of main content area
  contentDiv.scrollTop = contentDiv.scrollHeight;
}

function removeLoadingIndicator() {
  const loadingIndicator = document.getElementById('loading-indicator');
  if (loadingIndicator) {
    loadingIndicator.remove();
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
      toggleDiv.textContent = 'Show full excerpt';
      toggleDiv.classList.remove('expanded');
    }
  });
}

function handleSendMessage() {
  const message = chatInput.value.trim();
  if (!message) return;

  // Clear input
  chatInput.value = '';
  chatInput.style.height = 'auto';

  // Send message
  sendMessage(message, false);
}

// Event listeners for chat input
sendButton.addEventListener('click', handleSendMessage);

chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSendMessage();
  }
});

// Auto-resize textarea as user types
chatInput.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = chatInput.scrollHeight + 'px';
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'NEW_TEXT') {
    processText(message.text);
  }
});

loadPendingText();
