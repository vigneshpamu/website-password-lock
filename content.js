// Website Password Lock - Content Script
(function() {
  'use strict';

  let overlayCreated = false;

  // Function to extract domain from URL for matching
  function extractDomain(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch (e) {
      return null;
    }
  }

  // Function to check if current URL matches any locked website
  function isUrlLocked(lockedWebsites, currentUrl) {
    if (!lockedWebsites || lockedWebsites.length === 0) {
      return false;
    }

    const currentDomain = extractDomain(currentUrl);
    if (!currentDomain) {
      return false;
    }

    return lockedWebsites.some(website => {
      // Remove whitespace and protocol for comparison
      const cleanWebsite = website.trim().replace(/^https?:\/\//, '').replace(/^www\./, '');
      const cleanCurrentDomain = currentDomain.replace(/^www\./, '');

      // Check for exact match or subdomain match
      return cleanCurrentDomain === cleanWebsite ||
             cleanCurrentDomain.endsWith('.' + cleanWebsite);
    });
  }

  // Helper function to escape HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Function to create and show the password overlay
  function createPasswordOverlay() {
    if (overlayCreated) {
      return;
    }

    overlayCreated = true;

    // IMMEDIATELY hide the entire document to prevent content from rendering
    document.documentElement.style.visibility = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    // Get current website domain for display
    const currentDomain = window.location.hostname;

    // Create overlay container
    const overlay = document.createElement('div');
    overlay.id = 'password-lock-overlay';
    overlay.innerHTML = `
      <div class="lock-background">
        <div class="lock-background-shapes">
          <div class="shape shape-1"></div>
          <div class="shape shape-2"></div>
          <div class="shape shape-3"></div>
        </div>
      </div>
      <div class="lock-container">
        <div class="lock-box">
          <div class="lock-icon-wrapper">
            <svg class="lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h2 class="lock-title">Website Locked</h2>
          <p class="lock-subtitle">This website is password protected</p>
          <div class="website-badge">
            <svg class="globe-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="2" y1="12" x2="22" y2="12"/>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
            <span class="website-domain">${escapeHtml(currentDomain)}</span>
          </div>
          <form id="password-form" class="password-form">
            <div class="input-wrapper">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <input
                type="password"
                id="password-input"
                class="password-input"
                placeholder="Enter password to unlock"
                autocomplete="off"
                autofocus
              >
            </div>
            <button type="submit" class="unlock-button">
              <span>Unlock Website</span>
              <svg class="button-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>
          </form>
          <div id="error-message" class="error-message"></div>
        </div>
      </div>
    `;

    // Append to document element (before body exists)
    document.documentElement.appendChild(overlay);

    // Make only the overlay visible
    overlay.style.visibility = 'visible';

    // Focus the password input
    setTimeout(() => {
      const input = document.getElementById('password-input');
      if (input) {
        input.focus();
      }
    }, 100);

    // Handle form submission
    const form = document.getElementById('password-form');
    form.addEventListener('submit', handlePasswordSubmit);

    // Use MutationObserver to ensure overlay stays on top
    observeOverlay();
  }

  // Function to handle password submission
  function handlePasswordSubmit(e) {
    e.preventDefault();

    const passwordInput = document.getElementById('password-input');
    const enteredPassword = passwordInput.value;
    const errorDiv = document.getElementById('error-message');

    chrome.storage.local.get(['userPassword'], (result) => {
      const storedPassword = result.userPassword;

      // Check if password is set
      if (!storedPassword) {
        showError('Please set a password in extension settings first');
        return;
      }

      // Validate password
      if (enteredPassword === storedPassword) {
        // Password correct - remove overlay
        removeOverlay();
        // Store session flag for this tab
        sessionStorage.setItem('website-lock-unlocked', Date.now().toString());
      } else {
        // Password incorrect - show error
        showError('Incorrect password. Please try again.');
        passwordInput.value = '';
        passwordInput.focus();
      }
    });
  }

  // Function to show error message
  function showError(message) {
    const errorDiv = document.getElementById('error-message');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';

    // Shake animation
    const lockBox = document.querySelector('.lock-box');
    lockBox.classList.add('shake');
    setTimeout(() => {
      lockBox.classList.remove('shake');
    }, 500);
  }

  // Function to remove the overlay
  function removeOverlay() {
    const overlay = document.getElementById('password-lock-overlay');
    if (overlay) {
      overlay.style.opacity = '0';
      setTimeout(() => {
        overlay.remove();
        overlayCreated = false;
        // Restore document visibility - allow the page to show now
        document.documentElement.style.visibility = '';
        document.documentElement.style.overflow = '';
      }, 300);
    }
  }

  // MutationObserver to keep overlay on top
  function observeOverlay() {
    const observer = new MutationObserver(() => {
      const overlay = document.getElementById('password-lock-overlay');
      if (overlay && overlayCreated) {
        // Ensure overlay is the last child of body
        if (document.body && document.body.lastChild !== overlay) {
          document.body.appendChild(overlay);
        }
      }
    });

    // Start observing when document is ready
    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    } else {
      // Wait for body to be available
      const initObserver = new MutationObserver(() => {
        if (document.body) {
          observer.observe(document.body, {
            childList: true,
            subtree: true
          });
          initObserver.disconnect();
        }
      });
      initObserver.observe(document.documentElement, {
        childList: true
      });
    }
  }

  // Main initialization
  function init() {
    // Check if already unlocked in this session
    if (sessionStorage.getItem('website-lock-unlocked')) {
      return;
    }

    const currentUrl = window.location.href;

    // Get locked websites list from storage
    chrome.storage.local.get(['lockedWebsites'], (result) => {
      const lockedWebsites = result.lockedWebsites || [];

      // Check if current URL should be locked
      if (isUrlLocked(lockedWebsites, currentUrl)) {
        // Wait for DOM to be ready before creating overlay
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', createPasswordOverlay);
        } else {
          createPasswordOverlay();
        }
      }
    });
  }

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (request.action === 'checkLock') {
      const currentUrl = window.location.href;
      chrome.storage.local.get(['lockedWebsites'], (result) => {
        const lockedWebsites = result.lockedWebsites || [];
        sendResponse({ isLocked: isUrlLocked(lockedWebsites, currentUrl) });
      });
      return true; // Keep message channel open for async response
    }

    if (request.action === 'applyLock') {
      // Clear session storage and recheck
      sessionStorage.removeItem('website-lock-unlocked');
      init();
      sendResponse({ success: true });
      return true;
    }
  });

  // Initialize the content script
  init();

})();
