const apiKeyInput = document.getElementById('apiKey');
const saveButton = document.getElementById('saveButton');
const toggleButton = document.getElementById('toggleVisibility');
const statusDiv = document.getElementById('status');

async function loadApiKey() {
  const { apiKey } = await chrome.storage.local.get('apiKey');
  if (apiKey) {
    apiKeyInput.value = apiKey;
  }
}

function showStatus(message, isError = false) {
  statusDiv.textContent = message;
  statusDiv.className = `status ${isError ? 'error' : 'success'}`;
  statusDiv.style.display = 'block';

  setTimeout(() => {
    statusDiv.style.display = 'none';
  }, 3000);
}

saveButton.addEventListener('click', async () => {
  const apiKey = apiKeyInput.value.trim();

  if (!apiKey) {
    showStatus('Please enter an API key', true);
    return;
  }

  try {
    await chrome.storage.local.set({ apiKey });
    showStatus('API key saved successfully!');
  } catch (error) {
    showStatus('Failed to save API key', true);
    console.error('Error saving API key:', error);
  }
});

toggleButton.addEventListener('click', () => {
  if (apiKeyInput.type === 'password') {
    apiKeyInput.type = 'text';
    toggleButton.textContent = 'Hide';
  } else {
    apiKeyInput.type = 'password';
    toggleButton.textContent = 'Show';
  }
});

apiKeyInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    saveButton.click();
  }
});

loadApiKey();
