# Web-Based Testing Platform

## Overview

A comprehensive web-based testing platform that provides two main interfaces: an admin interface for managing candidates and viewing results, and a candidate interface for taking timed self-assessment tests. The platform is built with React/TypeScript frontend, Node.js/Express backend, and PostgreSQL database, designed to deliver psychometric assessments with strict timing controls and detailed analytics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side application uses a **React + TypeScript + Vite** stack with modern tooling:
- **UI Framework**: React with functional components and hooks
- **Styling**: Tailwind CSS with Radix UI component library (shadcn/ui)
- **State Management**: TanStack Query for server state, local React state for UI
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite for fast development and optimized production builds
- **Component Structure**: Modular design with reusable UI components and page-level components

The application features two distinct user interfaces:
1. **Admin Interface**: Dashboard for candidate management, test oversight, and results analysis
2. **Candidate Interface**: Streamlined test-taking experience with progress tracking and timing controls

### Backend Architecture
The server-side uses a **Node.js + Express + TypeScript** architecture:
- **API Design**: RESTful endpoints with clear separation between admin and candidate operations
- **Authentication**: JWT-based authentication for admin access with middleware protection
- **Database Layer**: Drizzle ORM for type-safe database operations
- **Session Management**: Stateless design using JWT tokens
- **Error Handling**: Centralized error handling with proper HTTP status codes

Key architectural decisions:
- **Separation of Concerns**: Clear distinction between admin and candidate functionality
- **Stateless Design**: JWT tokens eliminate need for server-side session storage
- **Type Safety**: End-to-end TypeScript for better developer experience and runtime safety

### Data Storage
**PostgreSQL** database with **Drizzle ORM** for schema management:
- **Schema-First Design**: Database schema defined in TypeScript with automatic migrations
- **Connection Pooling**: Neon serverless PostgreSQL with connection pooling for scalability
- **Data Integrity**: Foreign key relationships and proper indexing for performance

Database tables:
- `users`: Admin authentication and authorization
- `candidates`: Test participant information and test tokens
- `test_sessions`: Test responses, timing data, and calculated scores

### Authentication and Authorization
**JWT-based authentication** with role-based access:
- **Admin Authentication**: Username/password login with JWT token generation
- **Candidate Authentication**: Secure test tokens with expiration dates
- **Token Validation**: Middleware-based token verification for protected routes
- **Session Security**: Tokens stored in localStorage with automatic expiration handling

### Test Management System
**Timed assessment platform** with comprehensive tracking:
- **Question Management**: Predefined question sets with reverse scoring logic
- **Progress Tracking**: Real-time progress indicators and page-by-page navigation
- **Response Timing**: Latency measurement for each question response
- **Auto-Submission**: Automatic test submission when time expires
- **Score Calculation**: Automated scoring with primary/secondary subscale breakdown

Key features:
- **10-minute strict time limit** with visual countdown
- **Response persistence** for recovery from connection issues
- **Real-time progress saving** to prevent data loss

### File Export and Reporting
**PDF generation system** for comprehensive reporting:
- **Client-Side PDF Generation**: jsPDF with html2canvas for professional report formatting
- **Advanced Nutrients Branding**: Consistent corporate identity throughout reports
- **Detailed Analytics**: Response times, score breakdowns, and answer analysis
- **Automatic Naming**: Standardized filename convention with candidate and date information

## External Dependencies

### Database and Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting with automatic scaling
- **Drizzle ORM**: Type-safe database operations and schema management
- **WebSocket Support**: For real-time database connections via Neon's serverless architecture

### UI and Styling
- **Radix UI**: Accessible, unstyled component primitives
- **Tailwind CSS**: Utility-first CSS framework for rapid styling
- **Lucide React**: Consistent icon library for UI elements
- **shadcn/ui**: Pre-built component system built on Radix + Tailwind

### Authentication and Security
- **JSON Web Tokens (jsonwebtoken)**: Stateless authentication system
- **bcrypt**: Secure password hashing for admin accounts
- **nanoid**: Cryptographically secure unique ID generation for test tokens

### Development and Build Tools
- **Vite**: Fast build tool with hot module replacement
- **TypeScript**: Type safety across frontend and backend
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind integration

### PDF Generation and Export
- **jsPDF**: Client-side PDF document generation
- **html2canvas**: HTML element to canvas conversion for PDF embedding
- **Professional formatting** with multi-page support and branded headers/footers

### Form Handling and Validation
- **React Hook Form**: Performant form library with minimal re-renders
- **Zod**: Runtime type validation and schema definition
- **@hookform/resolvers**: Integration between React Hook Form and Zod validation

### Data Fetching and State Management
- **TanStack Query**: Server state management with caching and synchronization
- **Wouter**: Minimal client-side routing solution
- **React**: Built-in state management for UI state