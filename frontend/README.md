# Svelte + Vite Jeopardy Frontend

This directory contains the modernized Svelte frontend for the Jeopardy application.

## Structure

```
frontend/
├── src/
│   ├── components/       # Svelte components
│   │   ├── GameBoard.svelte
│   │   ├── QuestionCell.svelte
│   │   ├── QuestionModal.svelte
│   │   ├── ScoreDisplay.svelte
│   │   ├── BuzzerStatus.svelte
│   │   └── Toast.svelte
│   ├── stores/          # State management
│   │   ├── gameStore.ts
│   │   └── websocket.ts
│   ├── lib/             # Utilities
│   │   └── api.ts
│   ├── types.ts         # TypeScript types
│   ├── App.svelte       # Root component
│   ├── main.ts          # Entry point
│   └── app.css          # Global styles
└── index.html           # HTML template
```

## Key Features

- **Component-based architecture**: Clean separation of concerns
- **WebSocket support**: Real-time updates (with polling fallback)
- **Reactive state management**: Svelte stores for game state
- **Type-safe**: Full TypeScript support
- **Hot module replacement**: Instant dev feedback with Vite
