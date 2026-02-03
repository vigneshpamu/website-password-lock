// Website Password Lock - Popup Script
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // DOM Elements
  const passwordForm = document.getElementById('password-form');
  const currentPasswordGroup = document.getElementById('current-password-group');
  const currentPasswordInput = document.getElementById('current-password');
  const newPasswordInput = document.getElementById('new-password');
  const confirmPasswordInput = document.getElementById('confirm-password');
  const savePasswordBtn = document.getElementById('save-password-btn');
  const passwordStatus = document.getElementById('password-status');
  const statusIndicator = document.getElementById('status-indicator');
  const statusText = document.getElementById('status-text');

  const websiteForm = document.getElementById('website-form');
  const websiteUrlInput = document.getElementById('website-url');
  const websitesList = document.getElementById('websites-list');
  const noWebsitesMsg = document.getElementById('no-websites');

  // Modal elements
  const verifyModal = document.getElementById('verify-modal');
  const verifyForm = document.getElementById('verify-form');
  const verifyPasswordInput = document.getElementById('verify-password-input');
  const verifyCancelBtn = document.getElementById('verify-cancel');

  // State
  let isPasswordSet = false;
  let pendingAction = null; // Stores action to execute after verification

  // Initialize - Load current state
  init();

  function init() {
    loadPasswordStatus();
    loadLockedWebsites();
    setupModalHandlers();
  }

  // ========== Password Verification ==========

  function setupModalHandlers() {
    // Cancel button
    verifyCancelBtn.addEventListener('click', hideVerifyModal);

    // Form submission
    verifyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      verifyPassword();
    });

    // Close on backdrop click
    verifyModal.addEventListener('click', (e) => {
      if (e.target === verifyModal) {
        hideVerifyModal();
      }
    });
  }

  function showVerifyModal(action) {
    pendingAction = action;
    verifyPasswordInput.value = '';
    verifyModal.classList.add('show');
    verifyPasswordInput.focus();
  }

  function hideVerifyModal() {
    verifyModal.classList.remove('show');
    pendingAction = null;
    verifyPasswordInput.value = '';
  }

  function verifyPassword() {
    const enteredPassword = verifyPasswordInput.value;

    chrome.storage.local.get(['userPassword'], (result) => {
      const storedPassword = result.userPassword;

      if (!storedPassword) {
        showToast('No password is set. Please set a password first.', 'error');
        hideVerifyModal();
        return;
      }

      if (enteredPassword === storedPassword) {
        // Password correct - save pending action and hide modal
        const actionToExecute = pendingAction;
        hideVerifyModal();
        if (actionToExecute) {
          actionToExecute();
        }
      } else {
        // Password incorrect
        showToast('Incorrect password', 'error');
        verifyPasswordInput.value = '';
        verifyPasswordInput.focus();

        // Shake animation
        const modalContent = verifyModal.querySelector('.modal-content');
        modalContent.classList.add('shake');
        setTimeout(() => {
          modalContent.classList.remove('shake');
        }, 500);
      }
    });
  }

  // ========== Password Functions ==========

  function loadPasswordStatus() {
    chrome.storage.local.get(['userPassword'], (result) => {
      if (result.userPassword) {
        isPasswordSet = true;
        statusIndicator.classList.add('set');
        statusText.textContent = 'Password is set';
        savePasswordBtn.textContent = 'Change Password';
        currentPasswordGroup.style.display = 'block';
      } else {
        isPasswordSet = false;
        statusIndicator.classList.remove('set');
        statusText.textContent = 'No password set';
        savePasswordBtn.textContent = 'Set Password';
        currentPasswordGroup.style.display = 'none';
      }
    });
  }

  passwordForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const currentPassword = currentPasswordInput.value.trim();
    const newPassword = newPasswordInput.value.trim();
    const confirmPassword = confirmPasswordInput.value.trim();

    // If password is already set, verify current password first
    if (isPasswordSet) {
      if (!currentPassword) {
        showToast('Please enter your current password', 'error');
        currentPasswordInput.focus();
        return;
      }

      // Verify current password before proceeding
      chrome.storage.local.get(['userPassword'], (result) => {
        if (currentPassword !== result.userPassword) {
          showToast('Current password is incorrect', 'error');
          currentPasswordInput.value = '';
          currentPasswordInput.focus();
          return;
        }

        // Current password verified, proceed with change
        saveNewPassword(newPassword, confirmPassword);
      });
    } else {
      // No password set, just set new password
      saveNewPassword(newPassword, confirmPassword);
    }
  });

  function saveNewPassword(newPassword, confirmPassword) {
    // Validation
    if (!newPassword) {
      showToast('Please enter a password', 'error');
      return;
    }

    if (newPassword.length < 4) {
      showToast('Password must be at least 4 characters long', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }

    // Save password
    chrome.storage.local.set({ userPassword: newPassword }, () => {
      showToast('Password saved successfully!', 'success');
      currentPasswordInput.value = '';
      newPasswordInput.value = '';
      confirmPasswordInput.value = '';
      loadPasswordStatus();
    });
  }

  // ========== Website Functions ==========

  function loadLockedWebsites() {
    chrome.storage.local.get(['lockedWebsites'], (result) => {
      const websites = result.lockedWebsites || [];
      renderWebsitesList(websites);
    });
  }

  function renderWebsitesList(websites) {
    // Clear current list
    websitesList.innerHTML = '';

    if (websites.length === 0) {
      noWebsitesMsg.style.display = 'block';
      return;
    }

    noWebsitesMsg.style.display = 'none';

    websites.forEach((website, index) => {
      const websiteItem = createWebsiteItem(website, index);
      websitesList.appendChild(websiteItem);
    });
  }

  function createWebsiteItem(website, index) {
    const item = document.createElement('div');
    item.className = 'website-item';
    item.innerHTML = `
      <div class="website-info">
        <span class="website-icon">🌐</span>
        <span class="website-url">${escapeHtml(website)}</span>
      </div>
      <button class="btn-remove" data-index="${index}" title="Remove">
        ✕
      </button>
    `;

    // Add remove functionality
    const removeBtn = item.querySelector('.btn-remove');
    removeBtn.addEventListener('click', () => {
      if (isPasswordSet) {
        // Require password verification to remove
        showVerifyModal(() => removeWebsite(index));
      } else {
        // No password set, allow removal
        showSetPasswordWarning();
      }
    });

    return item;
  }

  websiteForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const url = websiteUrlInput.value.trim();

    if (!url) {
      showToast('Please enter a website URL', 'error');
      return;
    }

    // Validate URL format
    if (!isValidWebsiteFormat(url)) {
      showToast('Please enter a valid website (e.g., facebook.com)', 'error');
      return;
    }

    // Check if password is set before allowing to add websites
    if (!isPasswordSet) {
      showSetPasswordWarning();
      return;
    }

    // Require password verification to add
    showVerifyModal(() => addWebsite(url));
  });

  function addWebsite(url) {
    // Add to locked websites list
    chrome.storage.local.get(['lockedWebsites'], (result) => {
      let websites = result.lockedWebsites || [];

      // Normalize URL for comparison
      const normalizedUrl = normalizeWebsiteUrl(url);

      // Check for duplicates
      if (websites.some(site => normalizeWebsiteUrl(site) === normalizedUrl)) {
        showToast('This website is already in the lock list', 'error');
        return;
      }

      // Add new website
      websites.push(url);
      chrome.storage.local.set({ lockedWebsites: websites }, () => {
        showToast(`Added "${url}" to lock list`, 'success');
        websiteUrlInput.value = '';
        loadLockedWebsites();
      });
    });
  }

  function removeWebsite(index) {
    chrome.storage.local.get(['lockedWebsites'], (result) => {
      let websites = result.lockedWebsites || [];
      const removed = websites.splice(index, 1);

      chrome.storage.local.set({ lockedWebsites: websites }, () => {
        showToast(`Removed "${removed[0]}" from lock list`, 'success');
        loadLockedWebsites();
      });
    });
  }

  function showSetPasswordWarning() {
    showToast('Please set a password first to manage locked websites', 'error');
    newPasswordInput.focus();
  }

  // ========== Utility Functions ==========

  function isValidWebsiteFormat(url) {
    // Basic validation for domain format
    const pattern = /^([a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
    return pattern.test(url) || /^www\./.test(url);
  }

  function normalizeWebsiteUrl(url) {
    return url.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ========== Toast Notifications ==========

  function showToast(message, type = 'info') {
    // Remove existing toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
      existingToast.remove();
    }

    // Create new toast
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    // Remove after 3 seconds
    setTimeout(() => {
      toast.classList.add('hide');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ========== Message Listener from Background ==========

  chrome.runtime.onMessage.addListener((request, _sender, _sendResponse) => {
    if (request.action === 'refreshSettings') {
      loadPasswordStatus();
      loadLockedWebsites();
    }
  });
});
