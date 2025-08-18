# Overview

This is a complete frontend implementation for Brian's Bank Avatar with Facial Recognition system. Built with React and Express.js, it features a sophisticated multi-step identity verification process with Akool streaming avatar integration. The application provides professional banking UI/UX with real-time conversation capabilities, biometric authentication workflows, SMS OTP verification, and seamless user experiences for both first-time and returning customers.

## Recent Changes (January 2025)
- ✅ Complete frontend implementation with professional banking design
- ✅ Akool avatar integration layer with streaming video capabilities  
- ✅ Dual verification workflows (first-visit and returning-visit)
- ✅ Real-time conversation interface with WebSocket support
- ✅ Comprehensive backend API specifications and documentation
- ✅ WebRTC integration hooks for avatar video streaming
- ⚠️ Akool API endpoints require verification - currently using fallback responses

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side is built with **React 18** and **TypeScript**, utilizing Vite as the build tool and development server. The UI framework leverages **shadcn/ui** components built on top of **Radix UI** primitives, providing accessible and customizable interface components. **TanStack Query** handles server state management and API caching, while **Wouter** provides lightweight client-side routing.

The frontend follows a component-driven architecture with custom hooks for state management:
- `useVerification` manages the multi-step verification flow state
- `useWebSocket` handles real-time communication with the avatar system
- `useWebcam` manages camera access and face capture functionality

Styling is implemented with **Tailwind CSS** using CSS custom properties for theming, supporting both light and dark modes through CSS variables.

## Backend Architecture
The server-side uses **Express.js** with TypeScript in ESM format. The application implements a modular route structure with WebSocket support for real-time avatar communication. The server includes middleware for request logging, JSON parsing, and error handling.

Key backend components:
- **WebSocket Server**: Handles real-time conversation messages between users and the AI avatar
- **RESTful API**: Manages verification steps, user data, and account information
- **Storage Layer**: Abstracts data persistence with both in-memory and database implementations

## Data Storage Solutions
The application uses **Drizzle ORM** with **PostgreSQL** as the primary database solution, specifically configured for **Neon Database**. The schema includes:
- **Users table**: Stores user information, OLB IDs, phone numbers, and face recognition data
- **Verification Sessions**: Tracks multi-step verification progress and session state
- **Conversation Messages**: Stores chat history between users and the AI assistant
- **Account Balances**: Manages user account balance information

For development and testing, an in-memory storage implementation is provided as a fallback.

## Authentication and Authorization
The system implements session-based authentication using PostgreSQL session storage with `connect-pg-simple`. User verification follows a multi-step process:
1. **Name Collection**: Captures and validates user's full name
2. **OLB ID Verification**: Confirms 8-digit Online Banking ID
3. **SMS OTP**: Sends and verifies 6-digit security codes
4. **Facial Recognition**: Enrolls new users or verifies returning users
5. **Session Completion**: Grants access to banking services

The verification state is managed server-side with client-side state synchronization.

## Real-time Communication
WebSocket implementation enables real-time bidirectional communication between the client and server for the conversational AI avatar feature. The system supports:
- Live conversation messages
- Avatar response generation
- Real-time typing indicators
- Connection state management

# External Dependencies

## Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **@neondatabase/serverless**: Neon-specific database driver for serverless environments

## UI Component Libraries
- **Radix UI**: Comprehensive set of accessible, unstyled UI primitives
- **shadcn/ui**: Pre-built component system based on Radix UI with Tailwind styling
- **Lucide React**: Modern icon library with React components

## Development Tools
- **Vite**: Fast build tool and development server with hot module replacement
- **TypeScript**: Static type checking and enhanced developer experience
- **Tailwind CSS**: Utility-first CSS framework for rapid styling
- **Drizzle Kit**: Database schema migration and management tools

## Form and Validation
- **React Hook Form**: Performant form library with minimal re-renders
- **Zod**: TypeScript-first schema validation library
- **@hookform/resolvers**: Integration between React Hook Form and Zod

## Real-time Features
- **WebSocket (ws)**: Native WebSocket implementation for real-time communication
- **TanStack Query**: Asynchronous state management for server data

## Authentication Libraries
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **crypto**: Node.js built-in module for secure random number generation

The application is designed to be deployed on Replit with built-in support for the platform's development environment through specialized Vite plugins and configuration.