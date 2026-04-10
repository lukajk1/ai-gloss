const apiKeyInput = document.getElementById('apiKey');
const modelSelect = document.getElementById('modelSelect');
const saveButton = document.getElementById('saveButton');
const toggleButton = document.getElementById('toggleVisibility');
const statusDiv = document.getElementById('status');

async function loadSettings() {
  const { apiKey, selectedModel } = await chrome.storage.local.get(['apiKey', 'selectedModel']);
  if (apiKey) {
    apiKeyInput.value = apiKey;
  }
  if (selectedModel) {
    modelSelect.value = selectedModel;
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
  const selectedModel = modelSelect.value;

  if (!apiKey) {
    showStatus('Please enter an API key', true);
    return;
  }

  try {
    await chrome.storage.local.set({ apiKey, selectedModel });
    showStatus('Settings saved successfully!');
  } catch (error) {
    showStatus('Failed to save settings', true);
    console.error('Error saving settings:', error);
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

loadSettings();
