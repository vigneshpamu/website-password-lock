// Website Password Lock - Background Service Worker

// Initialize extension on install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Set default values on first install
    chrome.storage.local.get(['userPassword', 'lockedWebsites'], (result) => {
      if (!result.userPassword) {
        chrome.storage.local.set({ userPassword: '' });
      }
      if (!result.lockedWebsites) {
        chrome.storage.local.set({ lockedWebsites: [] });
      }
    });

    // Open the popup/settings page on install
    chrome.tabs.create({ url: 'popup.html' });
  }
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getSettings') {
    chrome.storage.local.get(['userPassword', 'lockedWebsites'], (result) => {
      sendResponse({
        userPassword: result.userPassword || '',
        lockedWebsites: result.lockedWebsites || []
      });
    });
    return true; // Keep message channel open for async response
  }

  if (request.action === 'saveSettings') {
    const { userPassword, lockedWebsites } = request.data;
    chrome.storage.local.set({
      userPassword: userPassword || '',
      lockedWebsites: lockedWebsites || []
    }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === 'refreshAllTabs') {
    // Notify all tabs to recheck their lock status
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        if (tab.id && tab.url) {
          chrome.tabs.sendMessage(tab.id, { action: 'applyLock' }).catch(() => {
            // Ignore errors for tabs where content script isn't loaded
          });
        }
      });
    });
    sendResponse({ success: true });
    return true;
  }
});

// Handle extension icon click (opens popup by default)
chrome.action.onClicked.addListener((tab) => {
  // Popup opens automatically - this is for any additional functionality
  chrome.storage.local.get(['lockedWebsites'], (result) => {
    const websites = result.lockedWebsites || [];
    // Could show a badge count of locked websites
    if (websites.length > 0) {
      chrome.action.setBadgeText({ text: websites.length.toString() });
      chrome.action.setBadgeBackgroundColor({ color: '#4285f4' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  });
});

// Update badge when storage changes
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.lockedWebsites) {
    const websites = changes.lockedWebsites.newValue || [];
    if (websites.length > 0) {
      chrome.action.setBadgeText({ text: websites.length.toString() });
      chrome.action.setBadgeBackgroundColor({ color: '#4285f4' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  }
});
