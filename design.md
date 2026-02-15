# Pomli Design Document

## 1. Project Vision
**"Pomli"** is a Pomodoro timer application that creates an immersive "virtual office" environment. 
Instead of just a countdown, it simulates a workspace where digital avatars work alongside the user, accompanied by ambient sounds (e.g., rain, cafe noise) fetched from the Freesound API.

## 2. Architecture: Hybrid (React + Rust/WASM)
The application follows a clean separation of concerns:
- **Frontend (UI/Visualization):** React + TypeScript (Vite)
  - Responsible for rendering the UI, managing user interactions, and visualizing the "office simulation" (e.g., avatars working at desks).
  - Uses Web Audio API for sound playback.
- **Core Logic (Simulation Engine):** Rust (compiled to WASM)
  - Manages the precise state of the Pomodoro timer.
  - Simulates the behavior of office workers (agents).
    - *Example:* An agent might "type" (generating keyboard sounds), "take a break" (walk away), or "drink coffee".
  - Exposes a state object to the frontend via WASM.

## 3. Directory Structure
```
pomli/
├── core/                # Rust crate (Library)
│   ├── Cargo.toml       # Defines 'cdylib' for WASM
│   ├── src/lib.rs       # Simulation logic & Timer state
│   └── pkg/             # Generated WASM package (gitignored)
├── ui/                  # React application (Vite)
│   ├── index.html
│   ├── src/             # React components
│   ├── package.json
│   └── vite.config.ts
├── flake.nix            # Nix development environment (Rust + Node/Bun)
└── design.md            # This document
```

## 4. Key Features & Implementation Plan

### Phase 1: Separation & Basic Timer (Current Goal)
- Move existing Rust logic to `core/`.
- Initialize `ui/` with React + TypeScript.
- Compile Rust to WASM using `wasm-pack`.
- Import WASM in React and control the timer from the UI.

### Phase 2: Ambient Sound & Office Simulation (Future)
- **Sound:** The React frontend queries Freesound API based on the "mood" (e.g., "rainy office").
- **Visuals:** Use a canvas library (PixiJS or simple HTML/CSS animations) to show avatars.
- **Simulation:** Rust logic decides *when* an avatar performs an action, triggering a sound/animation event in React.

## 5. Technology Stack
- **Language:** Rust (Core Logic), TypeScript (Frontend)
- **Build Tools:** 
  - Rust: `cargo`, `wasm-pack`
  - Frontend: `vite`, `bun` (package manager)
- **Styling:** Tailwind CSS
- **APIs:** Freesound API (Audio)
