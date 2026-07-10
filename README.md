# Huey - Creative Workspace for Student Artists

Huey is a unified, single-page web workspace designed for college student artists. It features a dual-pane, toggleable interface that fuses rich-text note-taking and canvas-based moodboarding, allowing students to seamlessly cross-reference visual assets and project deadlines side by side.

## Features

- **Toggleable Split-Screen Layout:** Switch between Notes Only, Dual View, or Moodboard Only modes
- **Drag-and-Drop Moodboard:** Drag local images and color swatches freely onto the canvas
- **Project Notes & Deadlines:** Embed trackable project deadlines directly within workspace notes
- **Color Palette Tool:** Generate customizable color blocks with a built-in hex color picker
- **100% Client-Side:** All data stays on your machine with zero server dependencies

## Getting Started

No server, build tools, or installation required. Just open the app in your browser:

1. Clone (or download) this repository
2. Open `index.html` in any modern web browser

That's it! The application runs entirely in the browser.

## How It Works

Huey is a pure frontend application. There is no server-side code and no external API dependencies. All user data (notes, deadlines, moodboard positions, images) is persisted locally in the browser using:

- **localStorage** for settings, view preferences, note contents, and deadlines (stored as JSON strings)
- **IndexedDB** for image blob storage and moodboard element configurations (positions, sizes)

Because there is no backend, 100% of your data remains on your local machine. Nothing is transmitted over the network.

## Technologies

- HTML5
- Bootstrap 5 (responsive layout, modals, form controls)
- Vanilla JavaScript (application logic, Drag and Drop API, FileReader API)
- CSS Flexbox/Grid (dynamic split-pane layout)
- localStorage and IndexedDB (client-side persistence)

## Project Structure

```
kiro-web-huey/
├── index.html         # Main application entry point
├── assets/            # Static assets
│   ├── app.css        # Custom styles and split-pane layout
│   └── app.js         # Application logic, drag-and-drop, persistence
└── README.md          # This file
```

## Browser Compatibility

Works in all modern browsers (Chrome, Firefox, Safari, Edge). Requires JavaScript enabled.

## Storage Limitations

- localStorage has a browser-enforced quota of approximately 5MB
- IndexedDB allows significantly more storage for image blobs
- The app will warn users if storage limits are approached

## License

MIT
