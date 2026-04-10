const POPUP_WIDTH = 600;
const POPUP_HEIGHT = 900;

let popupWindowId = null;

// Create context menu on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'query-with-ai-gloss',
    title: 'Query with AI Gloss',
    contexts: ['selection']
  });
});

// Shared function to handle text processing
async function handleSelectedText(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: () => window.getSelection().toString()
    });

    const selectedText = results[0]?.result || '';

    if (!selectedText) {
      console.log('No text selected');
      return;
    }

    if (popupWindowId) {
      try {
        const existingWindow = await chrome.windows.get(popupWindowId);

        await chrome.windows.update(popupWindowId, { focused: true });

        const [popupTab] = await chrome.tabs.query({ windowId: popupWindowId });
        if (popupTab?.id) {
          await chrome.tabs.sendMessage(popupTab.id, {
            type: 'NEW_TEXT',
            text: selectedText
          });
        }
      } catch (error) {
        popupWindowId = null;
        createNewPopup(selectedText);
      }
    } else {
      createNewPopup(selectedText);
    }
  } catch (error) {
    console.error('Error handling selected text:', error);
  }
}

// Keyboard shortcut handler
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "send-to-popup") {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab?.id) {
        console.error('No active tab found');
        return;
      }

      await handleSelectedText(tab.id);
    } catch (error) {
      console.error('Error in command handler:', error);
    }
  }
});

// Context menu handler
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'query-with-ai-gloss' && tab?.id) {
    await handleSelectedText(tab.id);
  }
});

async function createNewPopup(text) {
  const window = await chrome.windows.create({
    url: chrome.runtime.getURL('popup.html'),
    type: 'popup',
    width: POPUP_WIDTH,
    height: POPUP_HEIGHT,
    focused: true
  });

  popupWindowId = window.id;

  chrome.storage.local.set({ pendingText: text });
}

chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === popupWindowId) {
    popupWindowId = null;
  }
});
