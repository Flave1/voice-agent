# Voice Agent - AI Assistant

## Overview

This is a production-ready voice agent application powered by OpenAI's Realtime API, enabling natural speech-to-speech conversations with an AI assistant. The application provides a clean, distraction-free interface focused on voice interaction with real-time visual feedback.

The system is built as a full-stack TypeScript application with a React frontend and Express backend, featuring WebSocket-based real-time communication for low-latency voice interactions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server, providing fast HMR and optimized production builds
- Wouter for lightweight client-side routing

**UI Component System**
- Radix UI primitives for accessible, unstyled component foundations
- Shadcn UI design system configured with "new-york" style variant
- Tailwind CSS for utility-first styling with custom design tokens
- Class Variance Authority (CVA) for type-safe component variant management

**State Management**
- TanStack Query (React Query) for server state management and caching
- Custom hooks pattern for encapsulating business logic (e.g., `useVoiceAgent`)
- Local component state using React hooks for UI-specific state

**Design System**
- Material Design-inspired approach with clean, functional interfaces
- Typography: Inter/Roboto fonts with consistent sizing (12px, 14px, 18px)
- Spacing primitives: Tailwind units of 2, 4, 8, and 16 for consistent layout
- Custom CSS variables for theming with light/dark mode support
- Custom border radius values (9px, 6px, 3px) for unique visual identity

### Backend Architecture

**Server Framework**
- Express.js as the HTTP server framework
- Node.js HTTP server with WebSocket upgrade support
- TypeScript for type safety across the entire backend

**Real-time Communication**
- WebSocket proxy architecture to securely connect clients to OpenAI's Realtime API
- Server acts as middleware between client and OpenAI, preventing API key exposure
- Bidirectional message forwarding with automatic reconnection logic

**API Design**
- RESTful endpoint (`/api/realtime/token`) for session initialization
- WebSocket endpoint (`/api/realtime/ws`) for persistent voice connections
- Modular route registration pattern for scalability

**Build & Deployment**
- ESBuild for fast server-side bundling with selective dependency bundling
- Separate client and server build processes
- Production-optimized builds with external dependency management

### Audio Processing Architecture

**Client-Side Audio**
- Web Audio API for microphone access and audio processing
- ScriptProcessorNode for real-time audio data capture
- AudioContext for playback of AI-generated audio responses
- Custom audio visualization using canvas-based waveform rendering

**Real-time Features**
- Low-latency audio streaming via WebSocket binary frames
- Concurrent recording and playback support
- Visual feedback through animated audio visualizers
- State machine for managing voice interaction states (idle, recording, processing, speaking)

### Data Layer

**Database Configuration**
- Drizzle ORM configured for PostgreSQL dialect
- Schema-first approach with TypeScript type inference
- Migration support via Drizzle Kit
- Zod integration for runtime validation

**Storage Abstraction**
- Interface-based storage pattern (`IStorage`) for flexibility
- In-memory storage implementation (`MemStorage`) for development
- Ready for PostgreSQL production implementation
- User authentication schema with username/password fields

### Authentication & Session Management

**Passport Strategy Ready**
- Dependencies included for Passport.js local strategy
- Express session middleware support (with PostgreSQL or memory store options)
- User schema with secure password storage pattern
- JWT dependencies available for token-based auth

## External Dependencies

### Primary Services

**OpenAI Realtime API**
- GPT-4 Realtime model (`gpt-4o-realtime-preview-2024-12-17`)
- WebSocket connection at `wss://api.openai.com/v1/realtime`
- Requires `OPENAI_API_KEY` environment variable
- Handles both audio streaming and conversation management

**Database**
- PostgreSQL as the primary database (configured but not strictly required)
- Connection via `DATABASE_URL` environment variable
- Can operate with in-memory storage for development

### Third-Party Libraries

**UI & Styling**
- Radix UI components (@radix-ui/*) for accessible primitives
- Tailwind CSS for utility styling
- Lucide React for iconography
- date-fns for timestamp formatting

**Data & Forms**
- React Hook Form with Zod resolvers for form validation
- Drizzle ORM for database operations
- Zod for schema validation

**Development Tools**
- Replit-specific plugins for development experience (cartographer, dev-banner, runtime-error-modal)
- TypeScript for static type checking
- ESBuild and Vite for building

**Communication**
- WebSocket (ws package) for real-time bidirectional communication
- Express for HTTP server
- CORS support for cross-origin requests

### Optional Integrations

The codebase includes dependencies for future extensibility:
- Stripe for payment processing
- Nodemailer for email functionality
- Google Generative AI as an alternative AI provider
- Multer for file upload handling
- Express rate limiting for API protection