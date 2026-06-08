# 📌 Sticky Todo — Electron Desktop App

A modern, floating sticky-note todo app for Windows, macOS, and Linux built with Electron.

---

## 📁 Project Structure

```
<p align="center">
  <img src="./assets/1t.png" alt="Sticky Todo Desktop App" width="900">
</p>

sticky-todo-electron/
├── main.js          ← Electron main process (window, tray, IPC)
├── preload.js       ← Secure bridge between main and renderer
├── store.js         ← Persistent JSON storage utility
├── package.json     ← App config + build scripts
└── src/
    ├── index.html   ← UI layout
    ├── style.css    ← Glassmorphism styling
    └── script.js    ← All app logic (tasks, drag, theme, etc.)
```

---

## 🚀 Quick Start (Run Locally)

### 1. Prerequisites
- [Node.js](https://nodejs.org/) v16 or higher
- npm (comes with Node.js)

### 2. Install dependencies
```bash
cd sticky-todo-electron
npm install
```

### 3. Run the app
```bash
npm start
```

The app will appear as a floating window in the top-right of your screen.

---

## 📦 Build Installer

### Windows (.exe installer)
```bash
npm run build:win
```

### macOS (.dmg)
```bash
npm run build:mac
```

### Linux (.AppImage)
```bash
npm run build:linux
```

Built files will appear in the `dist/` folder.

---

## ✨ Features

| Feature | Details |
|---|---|
| Always on Top | Floats above all other windows |
| Frameless Window | Custom macOS-style title bar |
| System Tray | Hide to tray, restore with one click |
| Dark / Light Mode | Toggle with moon/sun button |
| Add Tasks | Enter key or + button |
| Priority Labels | 🔴 High / 🟡 Medium / 🟢 Low |
| Due Dates | With overdue ⚠️ warning |
| Inline Edit | Click edit icon to rename |
| Drag & Drop | Reorder tasks by dragging |
| Search | Live filter as you type |
| Filter | All / Active / Done tabs |
| Clear Done | Remove all completed at once |
| Persistent Storage | All data saved to disk via Electron store |
| Resize | Drag edges to resize the window |
| Draggable | Move window anywhere on screen |

---

## 🎨 Tech Stack

- **Electron** — Desktop app framework
- **Vanilla JS** — No frontend framework needed
- **Poppins** — Google Font
- **Glassmorphism CSS** — backdrop-filter blur + transparency
- **electron-builder** — Cross-platform installer packaging

---

## 💡 Tips

- **Red dot** → Hides app to system tray (doesn't quit)
- **Yellow dot** → Minimizes to taskbar
- **Green dot** → Toggles "Always on Top" (turns purple when pinned)
- Right-click the **system tray icon** for options (Show, Always on Top, Quit)
- All tasks and preferences survive app restarts

---

## 🛠 Troubleshooting

**Fonts not loading offline?**
Remove the Google Fonts link from `index.html` and use a locally installed `Poppins` font or switch to `system-ui`.

**App not starting?**
Make sure you ran `npm install` first. Check Node.js version is ≥ 16.

**Build fails on Windows?**
Run terminal as Administrator or ensure no antivirus is blocking.
