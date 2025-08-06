# Jeopardy Buzzer System - Node.js/Express Version

A modern TypeScript/Node.js implementation of the Jeopardy buzzer system, converted from the original Python Flask version.

## Features

- 🎯 Real-time buzzer detection from Arduino
- 📊 Live score tracking with visual feedback
- 🚨 Visual buzzer indicators with animations
- ⚡ Fast response times with Express.js
- 🔄 State synchronization between Arduino and web interface
- 📱 Responsive web interface
- 📋 **Interactive Jeopardy Board** with question display
- 🎮 **Game Management** - track which questions have been answered

## Prerequisites

- Node.js 18+ and npm
- Arduino with the buzzer hardware setup
- Serial connection to Arduino (USB)

## Installation

1. **Clone and navigate to the project:**

   ```bash
   cd "ai test/jeopardy-buzzer-node"
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Update the serial port:**
   Edit `src/types.ts` and change the `SERIAL_CONFIG.port` to match your Arduino port:
   ```typescript
   export const SERIAL_CONFIG = {
     port: "/dev/tty.usbserial-A5069RR4", // Change this!
     baudRate: 115200,
   } as const;
   ```

## Development

**Start in development mode (with auto-reload):**

```bash
npm run dev
```

The server will start on http://localhost:3000

## Production

**Build and run:**

```bash
npm run build
npm start
```

## Usage

### Host Control (/)

1. **Set Question Value:** Choose points (100-500) and enable Daily Double if needed
2. **Activate Buzzers:** Click "I'm Ready – Enable Buzzers"
3. **Buzzer Events:** When someone buzzes, their row highlights and others are disabled
4. **Score Management:** Click ✅ Correct or ❌ Wrong to update scores
5. **Reset:** Use reset buttons to clear scores or buzzers

### Jeopardy Board (/board)

1. **View Questions:** Click "View Jeopardy Board" from the host control page
2. **Select Questions:** Click any dollar amount to reveal the question
3. **Show Answer:** Click "Show Answer" when ready to reveal
4. **Mark Complete:** Mark questions as correct/incorrect to remove from board
5. **Reset Board:** Clear all answered questions to start fresh

The board automatically tracks which questions have been answered and displays them with a checkmark.

## API Endpoints

### Game Control

- `GET /` - Main host control interface
- `POST /` - Set question value and daily double
- `GET /ready` - Activate buzzers
- `GET /correct/:team` - Award points to team
- `GET /incorrect/:team` - Deduct points from team
- `GET /reset_scores` - Reset all scores to zero
- `GET /reset_buzzers` - Clear buzzer state
- `GET /get_state` - Get current game state (JSON)

### Board Management

- `GET /board` - Jeopardy board interface
- `GET /api/board` - Get board data with categories and questions
- `GET /api/question/:category/:points` - Get specific question data
- `POST /api/mark-question` - Mark a question as answered
- `POST /api/reset-board` - Reset all questions to unanswered

### Debug

- `GET /debug_state` - Debug view of current state

## Architecture

- **Express.js** - Web server and API
- **TypeScript** - Type safety and modern JavaScript
- **SerialPort** - Arduino communication
- **Event-driven** - Real-time updates using EventEmitter

## Differences from Python Version

✅ **Improvements:**

- Type safety with TypeScript
- Better error handling
- Modern async/await syntax
- Cleaner separation of concerns
- Enhanced web interface with animations
- Better state management

🔄 **Same Functionality:**

- All original features preserved
- Same Arduino communication protocol
- Same game logic and scoring
- Same API endpoints (for compatibility)

## Troubleshooting

**Serial Port Issues:**

- Check Arduino is connected and port is correct in `src/types.ts`
- On macOS: Use `ls /dev/tty.usb*` to find the port
- On Windows: Check Device Manager for COM port
- On Linux: Use `ls /dev/ttyUSB*` or `/dev/ttyACM*`

**Connection Problems:**

- Visit http://localhost:3000/debug_state to check connection status
- Restart the Arduino and Node.js server
- Check the console for error messages

## Development Notes

The Arduino code remains unchanged - this is a drop-in replacement for the Python Flask server that maintains the same communication protocol.
