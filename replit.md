# Overview

This is a modern ride-hailing mobile web application built for the Indonesian market (TaxiGo). The application provides a complete taxi booking experience with real-time location services, fare calculation, and ride tracking functionality. Built as a mobile-first PWA, it features a clean interface optimized for smartphone users with support for booking rides, viewing ride history, and managing user profiles.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React 18** with TypeScript for component-based UI development
- **Vite** as the build tool for fast development and optimized production builds
- **Wouter** for lightweight client-side routing instead of React Router
- **TanStack Query** for server state management and API caching
- **Tailwind CSS** with custom design system for styling
- **Shadcn/UI** component library built on Radix UI primitives
- Mobile-first responsive design constrained to 384px max width

## Backend Architecture
- **Express.js** server with TypeScript for API endpoints
- **RESTful API** design with endpoints for locations, rides, and users
- **In-memory storage** with interface abstraction for easy database migration
- **Middleware** for request logging, JSON parsing, and error handling
- **Development/Production** environment configuration with Vite integration

## Data Management
- **Drizzle ORM** configured for PostgreSQL with type-safe database operations
- **Zod schemas** for runtime data validation and type inference
- **Database migrations** managed through Drizzle Kit
- **Shared schema types** between frontend and backend for type consistency

## State Management
- **React Query** for server state, caching, and background updates
- **React hooks** (useState, useEffect) for local component state
- **Custom hooks** for mobile detection and toast notifications
- **Context providers** for global state like tooltips and toasts

## Key Features Implementation
- **Geolocation Services**: Distance calculation using Haversine formula
- **Fare Calculator**: Indonesian pricing structure (Rp 60,000 base + Rp 5,000/km)
- **Real-time Tracking**: Mock implementation with animated driver positioning
- **Location Search**: Predefined popular destinations with category filtering
- **Responsive Design**: Mobile-optimized with bottom navigation and full-screen modals

## Build and Development
- **ESBuild** for server-side bundling with ESM format
- **TypeScript** compilation with strict mode and path mapping
- **Hot Module Replacement** in development via Vite
- **PostCSS** with Tailwind and Autoprefixer for CSS processing

# External Dependencies

## Database and Storage
- **Neon Database** (@neondatabase/serverless) - Serverless PostgreSQL hosting
- **Drizzle ORM** (drizzle-orm) - Type-safe database toolkit
- **PostgreSQL Session Store** (connect-pg-simple) - Session management

## UI and Styling
- **Radix UI** - Accessible component primitives for complex UI elements
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Icon library
- **Class Variance Authority** - Component variant management
- **Embla Carousel** - Touch-friendly carousel component

## Development Tools
- **Vite** - Build tool and development server
- **TypeScript** - Static type checking
- **React Hook Form** - Form state management
- **Date-fns** - Date manipulation utilities

## Replit Integration
- **@replit/vite-plugin-runtime-error-modal** - Development error overlay
- **@replit/vite-plugin-cartographer** - Development tooling integration

## Geolocation and Maps
- **Leaflet CSS** - Map styling (imported but implementation uses mock data)
- Custom distance calculation without external map APIs for demo purposes