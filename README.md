# Huey Workspace

A unified creative workspace for college student artists, built with Next.js and Tailwind CSS.

## Overview

Huey Workspace provides a single-page application where student artists can organize their creative projects. It combines an infinite canvas for visual arrangements with persistent local storage, enabling offline-first workflows without requiring any backend services.

## Tech Stack

- **Framework:** Next.js (App Router) with React
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Storage:** IndexedDB for images and coordinates, localStorage for UI preferences and text notes

## Getting Started

### Prerequisites

- Node.js 22 or later
- npm

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
```

The static export will be generated in the `out/` directory.

## Project Structure

```
app/          - Next.js App Router pages and layouts
components/   - Reusable UI components
hooks/        - Custom React hooks
lib/          - Utility functions and storage helpers
public/       - Static assets
```

## License

Private project - all rights reserved.
