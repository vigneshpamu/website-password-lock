# 🔒 Website Password Lock

A powerful Chrome extension that adds password protection to specific websites. Only the websites you choose to lock will require a password - everything else works normally.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Selective Locking** | Add only the websites you want to protect |
| **Master Password** | One password unlocks all locked websites |
| **Full-Screen Block** | Locked sites are completely hidden until unlocked |
| **Password Verification** | Adding/removing websites requires your password |
| **Session Persistence** | Stay unlocked during your browsing session |
| **Modern UI** | Beautiful gradient backgrounds and smooth animations |
| **Secure by Default** | Settings changes require password confirmation |

---

## 🏗️ Architecture

```mermaid
graph TB
    subgraph "Chrome Extension"
        BG[Background Service Worker]
        POPUP[Popup Settings UI]
        CS[Content Script]
    end

    subgraph "Chrome Storage API"
        STORE[(chrome.storage.local)]
    end

    subgraph "Browser Tabs"
        TAB1[Normal Website]
        TAB2[Locked Website]
    end

    POPUP -->|Read/Write| STORE
    BG -->|Read/Write| STORE
    CS -->|Read| STORE
    CS -->|Inject Overlay| TAB2

    STORE -->|userPassword| POPUP
    STORE -->|lockedWebsites| POPUP
    STORE -->|Check if locked| CS

    style POPUP fill:#667eea,color:#fff
    style CS fill:#764ba2,color:#fff
    style BG fill:#f093fb,color:#fff
    style STORE fill:#4facfe,color:#fff
```

---

## 🔄 User Flows

### Initial Setup Flow

```mermaid
flowchart TD
    START([Install Extension]) --> CLICK[Click Extension Icon]
    CLICK --> SETPWD[Set Master Password]
    SETPWD --> VALIDATE{Password Valid?}
    VALIDATE -->|No| SETPWD
    VALIDATE -->|Yes| SAVE[Save Password]
    SAVE --> ADD[Add Websites to Lock]
    ADD --> CONFIRM[Verify Password]
    CONFIRM --> SUCCESS{Correct?}
    SUCCESS -->|No| CONFIRM
    SUCCESS -->|Yes| LOCKED[Website Added to Lock List]
    LOCKED --> READY([Ready to Use])

    style START fill:#667eea,color:#fff
    style READY fill:#28a745,color:#fff
    style LOCKED fill:#4facfe,color:#fff
```

### Website Lock/Unlock Flow

```mermaid
flowchart TD
    VISIT([User Visits Website]) --> CHECK[Content Script Checks Storage]
    CHECK --> LOCKED{Is Website<br/>in Lock List?}
    LOCKED -->|No| NORMAL[Normal Browsing]
    LOCKED -->|Yes| SESSION{Already Unlocked<br/>in Session?}
    SESSION -->|Yes| NORMAL
    SESSION -->|No| OVERLAY[Show Password Overlay]
    OVERLAY --> INPUT[User Enters Password]
    INPUT --> VERIFY{Password<br/>Correct?}
    VERIFY -->|No| ERROR[Show Error Message]
    ERROR --> INPUT
    VERIFY -->|Yes| UNLOCK[Remove Overlay]
    UNLOCK --> BROWSE[Allow Access]
    BROWSE --> STORE_SESSION[Store Session Flag]

    style VISIT fill:#667eea,color:#fff
    style OVERLAY fill:#764ba2,color:#fff
    style ERROR fill:#dc3545,color:#fff
    style BROWSE fill:#28a745,color:#fff
    style NORMAL fill:#6c757d,color:#fff
```

### Managing Locked Websites

```mermaid
flowchart TD
    SETTINGS([Open Settings]) --> CHOICE{Action}
    CHOICE -->|Add Website| ADD_FLOW
    CHOICE -->|Remove Website| REMOVE_FLOW
    CHOICE -->|Change Password| PWD_FLOW

    subgraph ADD_FLOW [Add Website Flow]
        A1[Enter Website URL] --> A2[Click Add]
        A2 --> A3[Verify Password Modal]
        A3 --> A4{Password Correct?}
        A4 -->|No| A3
        A4 -->|Yes| A5[Check Duplicate]
        A5 --> A6{Already Exists?}
        A6 -->|Yes| ERROR1[Show Error]
        A6 -->|No| A7[Add to List]
    end

    subgraph REMOVE_FLOW [Remove Website Flow]
        R1[Click Remove Button] --> R2[Verify Password Modal]
        R2 --> R3{Password Correct?}
        R3 -->|No| R2
        R3 -->|Yes| R4[Remove from List]
    end

    subgraph PWD_FLOW [Change Password Flow]
        P1[Enter Current Password] --> P2{Current<br/>Password Correct?}
        P2 -->|No| ERROR2[Show Error]
        P2 -->|Yes| P3[Enter New Password]
        P3 --> P4[Confirm Password]
        P4 --> P5{Passwords Match?}
        P5 -->|No| ERROR3[Show Error]
        P5 -->|Yes| P6[Save New Password]
    end

    style SETTINGS fill:#667eea,color:#fff
    style A7 fill:#28a745,color:#fff
    style R4 fill:#28a745,color:#fff
    style P6 fill:#28a745,color:#fff
    style ERROR1 fill:#dc3545,color:#fff
    style ERROR2 fill:#dc3545,color:#fff
    style ERROR3 fill:#dc3545,color:#fff
```

---

## 📦 Installation

### Method 1: Load Unpacked (Development)

1. **Clone or download** this repository

2. **Open Chrome** and navigate to `chrome://extensions/`

3. **Enable Developer Mode** by toggling the switch in the top-right corner

4. **Click "Load unpacked"** and select the `website-password-lock` folder

5. **Pin the extension** to your toolbar for easy access

```
website-password-lock/
├── manifest.json       # Extension configuration
├── background.js       # Service worker
├── content.js          # Page injection script
├── styles.css          # Overlay styles
├── popup.html          # Settings UI
├── popup.js            # Settings logic
└── popup.css           # Settings styles
```

---

## 🚀 Usage Guide

### First Time Setup

1. **Click the extension icon** in your Chrome toolbar

2. **Set your master password**
   - Must be at least 4 characters
   - Use something memorable - there's no recovery option!

3. **Add websites to lock**
   - Enter the domain (e.g., `facebook.com`, `twitter.com`)
   - Enter your password to verify
   - Website is added to your lock list

### Daily Use

| Situation | What Happens |
|-----------|--------------|
| Visit a **locked** website | Full-screen password overlay appears |
| Visit an **unlocked** website | Normal browsing, nothing happens |
| Enter **correct** password | Overlay disappears, site unlocks for session |
| Enter **wrong** password | Error message, try again |
| **Revisit** same site | Already unlocked (session persistence) |

### Managing Websites

#### Add a Website
```
Settings → Enter URL → Add Website → Verify Password → Done!
```

#### Remove a Website
```
Settings → Click ✕ next to website → Verify Password → Done!
```

#### Change Password
```
Settings → Enter current password → Enter new password → Confirm → Done!
```

---

## 🔒 Security Features

### Password Protection

| Feature | Protection Level |
|---------|-----------------|
| Settings access | Password required for changes |
| Adding websites | Password verification required |
| Removing websites | Password verification required |
| Changing password | Current password required |
| Storage | Encrypted locally (Chrome managed) |

### Session Management

- **Per-tab session**: Each tab maintains its own unlock state
- **Session expires**: When you close the tab, you'll need to unlock again
- **No persistent cookies**: Security-focused design

---

## 🎨 UI Features

### Password Overlay
- Modern gradient background with animated shapes
- Glassmorphism card design
- Shows which website is being accessed
- Shake animation on wrong password
- Smooth slide-up entrance animation

### Settings Modal
- Clean, intuitive interface
- Real-time password status indicator
- Toast notifications for feedback
- Responsive design for all screen sizes

---

## 🛠️ Technical Details

### Content Script Injection
```javascript
Runs at: document_start
Purpose: Check if site is locked before content loads
Method: Hides document, shows overlay
```

### Storage Structure
```javascript
chrome.storage.local {
  userPassword: "string",      // Master password
  lockedWebsites: ["array"]    // List of locked domains
}
```

### Domain Matching
- Exact match: `facebook.com` = `facebook.com`
- Subdomain match: `www.facebook.com` = `facebook.com`
- Protocol agnostic: `https://` ignored

---

## ⚠️ Troubleshooting

### Website not locking?
- Make sure you entered just the domain (e.g., `facebook.com`)
- Check that the password is set first
- Try reloading the page

### Can't access settings?
- Reinstall the extension to reset everything
- Note: This will delete your password and locked websites list

### Overlay not appearing?
- Make sure the extension is enabled
- Check that the website is in your lock list
- Try refreshing the page

### Password not working?
- Clear the website from your lock list and add it again
- Or reinstall to reset everything

---

## 📄 License

MIT License - Free to use and modify

---

## 🤝 Contributing

Contributions welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

---

## 🔮 Future Enhancements

- [ ] Time-based locking (schedule certain sites)
- [ ] Usage time tracking
- [ ] Export/import settings
- [ ] Multiple password profiles
- [ ] Biometric authentication support

---

## 📞 Support

Having issues? Check the troubleshooting section above or reinstall the extension to start fresh.

**Made with ❤️ for productivity and focus**
