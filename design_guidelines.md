# Voice Agent Design Guidelines

## Design Approach
**System-Based Approach**: Drawing from Material Design principles for clean, functional interfaces with strong visual feedback. Reference modern communication tools (Zoom, Discord) and AI voice interfaces for established interaction patterns.

**Core Principle**: Minimal, distraction-free interface that keeps focus on the voice interaction while providing clear, immediate visual feedback.

## Typography
- **Primary Font**: Inter or Roboto via Google Fonts CDN
- **Heading (Status/Labels)**: 14px, medium weight (500), subtle gray
- **Large Action Text**: 18px, semi-bold (600), high contrast
- **Micro Labels**: 12px, regular weight, secondary gray

## Layout System
**Spacing Primitives**: Use Tailwind units of 2, 4, 8, and 16 consistently
- Component padding: p-4, p-8
- Section gaps: gap-4, gap-8
- Button spacing: px-8, py-4
- Container max-width: max-w-2xl for centered content

## Component Library

### Main Interface Container
- Centered card-style interface (max-w-2xl)
- Clean background with subtle border
- Generous padding (p-8 to p-12)
- Rounded corners (rounded-2xl)

### Connection Status Bar
Top-aligned status indicator showing:
- Connection state (Connected/Disconnected/Connecting)
- Model name (gpt-realtime)
- Small status dot with pulse animation when active
- Compact horizontal layout with gap-2 spacing

### Voice Control Section
Center-stage large circular button for primary voice interaction:
- 120px × 120px circular button
- Microphone icon (from Heroicons)
- Clear visual states: idle, recording (pulsing), processing
- Button label below indicating current state
- Use transform scale on active state (scale-95)

### Real-time Feedback Display
Audio visualization area showing:
- Waveform visualization during recording (canvas-based, subtle)
- Status text: "Listening...", "Processing...", "AI Speaking..."
- Compact horizontal layout, centered below main button

### Transcript Display
Scrollable conversation history:
- Message bubbles for user and AI (similar to chat interfaces)
- User messages: aligned right, distinct styling
- AI messages: aligned left, distinct styling
- Timestamps for each message (subtle, 11px)
- Auto-scroll to latest message
- Max height with overflow-y-auto

### Error States
Toast/banner for error messages:
- Red accent for critical errors
- Amber for warnings
- Positioned top-center with slide-in animation
- Auto-dismiss after 5 seconds
- Include dismiss button

## Visual Feedback States
1. **Idle**: Default gray button, static microphone icon
2. **Recording**: Blue accent, pulsing ring animation around button
3. **Processing**: Amber accent, subtle loading spinner overlay
4. **AI Speaking**: Green accent, animated sound wave indicator
5. **Error**: Red accent, warning icon

## Interaction Patterns
- Single-click primary button to start/stop recording
- Barge-in support: allow interruption during AI speech
- Clear hover states on all interactive elements (slight opacity change)
- Keyboard shortcut for push-to-talk (Space bar)
- Visual focus indicators for accessibility

## Animations
**Minimal and purposeful only**:
- Pulsing ring during recording (2s duration, infinite)
- Smooth state transitions (200ms ease-in-out)
- Button scale on press
- NO decorative animations

## Icon Library
Use Heroicons via CDN for all icons:
- Microphone (primary control)
- Stop/pause icons
- Status indicators (check, x-mark, exclamation)
- Sound wave icon for AI speaking state

## Images
**No images needed** - This is a functional utility interface focused on voice interaction. Visual feedback through icons, status indicators, and waveform visualizations is sufficient.