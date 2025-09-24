# Web-Based Testing Platform

## Overview

A comprehensive web-based testing platform that provides two main interfaces: an admin interface for managing candidates and viewing results, and a candidate interface for taking timed self-assessment tests. The system implements the LSRP (Levenson Self-Report Psychopathy Scale) questionnaire with automatic scoring and detailed results analysis.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side application uses a **React + TypeScript + Vite** stack with modern tooling:
- **UI Framework**: React with functional components and hooks for state management
- **Styling**: Tailwind CSS with Radix UI component library (shadcn/ui) for consistent design system
- **State Management**: TanStack Query for server state caching and synchronization, local React state for UI interactions
- **Routing**: Wouter for lightweight client-side routing with separate routes for admin and candidate flows
- **Build Tool**: Vite for fast development and optimized production builds
- **Component Structure**: Modular design with reusable UI components in `/components/ui/` and page-level components

The application features two distinct user interfaces:
1. **Admin Interface**: Dashboard for candidate management, test oversight, and results analysis with PDF export capabilities
2. **Candidate Interface**: Streamlined test-taking experience with progress tracking, timing controls, and session persistence

### Backend Architecture
The server-side uses a **Node.js + Express + TypeScript** architecture:
- **API Design**: RESTful endpoints with clear separation between admin (`/api/admin/`) and candidate (`/api/test/`) operations
- **Authentication**: JWT-based authentication for admin access with middleware protection on admin routes
- **Database Layer**: Drizzle ORM for type-safe database operations with PostgreSQL
- **Session Management**: Stateless design using JWT tokens for admin auth, test sessions tracked in database
- **Error Handling**: Centralized error handling with proper HTTP status codes and structured responses

Key architectural decisions:
- **Separation of Concerns**: Clear distinction between admin and candidate functionality at both route and component levels
- **Stateless Design**: JWT tokens eliminate need for server-side session storage for admin authentication
- **Type Safety**: End-to-end TypeScript with shared schema definitions between client and server

### Data Storage
**PostgreSQL** database with **Drizzle ORM** for schema management:
- **Schema-First Design**: Database schema defined in TypeScript (`shared/schema.ts`) with automatic migrations via drizzle-kit
- **Connection Pooling**: Neon serverless PostgreSQL with connection pooling for scalability
- **Data Integrity**: Foreign key relationships and proper indexing for performance

Database tables:
- `users`: Admin authentication with bcrypt password hashing
- `candidates`: Test participant information with unique test tokens and expiration times
- `test_sessions`: Test responses, timing data (latencies), calculated scores, and session state persistence

### Authentication and Authorization
**Dual Authentication System**:
1. **Admin Authentication**: JWT-based with username/password login, tokens stored in localStorage
2. **Candidate Authentication**: Token-based access using unique test links with expiration times

**Security Features**:
- Password hashing using bcrypt for admin accounts
- JWT middleware protection for all admin routes
- Unique test tokens with expiration for candidate access
- CORS and request validation for API security

## External Dependencies

### Database and ORM
- **Neon PostgreSQL**: Serverless PostgreSQL database with connection pooling
- **Drizzle ORM**: Type-safe database operations with schema migrations
- **drizzle-kit**: Database migration and schema management tools

### UI and Styling
- **Radix UI**: Comprehensive set of accessible UI primitives for React
- **Tailwind CSS**: Utility-first CSS framework for rapid UI development
- **shadcn/ui**: Pre-built component library built on Radix UI and Tailwind CSS
- **Lucide React**: Icon library for consistent iconography

### State Management and Data Fetching
- **TanStack Query**: Server state management with caching, synchronization, and background updates
- **React Hook Form**: Form state management with validation
- **Zod**: Runtime type validation and schema validation

### Development and Build Tools
- **Vite**: Fast build tool and development server
- **TypeScript**: Static type checking for better developer experience
- **PostCSS**: CSS processing with Tailwind CSS integration

### Additional Libraries
- **Wouter**: Lightweight client-side routing library
- **bcrypt**: Password hashing for secure authentication
- **jsonwebtoken**: JWT token generation and verification
- **nanoid**: Unique ID generation for test tokens
- **jsPDF & html2canvas**: PDF generation for test results export