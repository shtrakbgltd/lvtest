# Web-Based Testing Platform

## Overview
A comprehensive web-based testing platform with two main interfaces: an admin interface for managing candidates and viewing results, and a candidate interface for taking timed self-assessment tests. The platform generates unique test links, enforces a 10-minute time limit, stores results securely, and maintains complete anonymity about the specific psychological test being administered.

## Project Architecture

### Frontend (React + Vite)
- **Admin Interface**: 
  - Login page with Advanced Nutrients branding
  - Dashboard with candidate management and statistics
  - Test results page with detailed scoring analysis
  - Candidate deletion functionality
- **Candidate Interface**: 
  - Test taking page with progress tracking
  - 10-minute timer with automatic submission
  - Result display page

### Backend (Node.js + Express)
- Authentication system with JWT tokens
- RESTful API endpoints for candidate and test management
- Database integration with PostgreSQL
- Secure test token generation

### Database (PostgreSQL)
- Users table for admin authentication
- Candidates table for test taker information
- Test sessions table for storing responses and results

## Recent Changes
- **2025-09-23**: Implemented PDF export functionality
  - Added jsPDF and html2canvas libraries for PDF generation
  - Created comprehensive PDF export feature for test results
  - PDF includes Advanced Nutrients branding, candidate info, scores, and detailed response analysis
  - Professional formatting with multi-page support and proper headers/footers
  - Automatic file naming: Test_Results_[CandidateName]_[Date].pdf
  - Toast notifications for successful export confirmation

- **2025-01-08**: Added candidate deletion functionality
  - Added DELETE endpoint `/api/admin/candidates/:id` 
  - Implemented cascade deletion of test sessions
  - Added delete buttons to admin dashboard and test results pages
  - Confirmation dialogs for permanent deletion
  - Toast notifications for success/error feedback

## User Preferences
- Complete anonymity maintained - no references to LSRP, psychopathy, or Levenson's scale
- Advanced Nutrients branding integration
- 10-minute strict time limit enforcement
- Admin credentials: username "admin", password "admin123"

## Key Features
- Unique test link generation for each candidate
- Timed test sessions with automatic submission
- Real-time progress tracking
- Comprehensive result analysis and scoring
- Admin dashboard with statistics and candidate management
- Secure authentication and authorization
- Responsive design for all device types
- Candidate deletion with cascade cleanup

## Technical Stack
- Frontend: React, TypeScript, Tailwind CSS, Wouter (routing)
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL with Drizzle ORM
- Authentication: JWT tokens
- UI Components: Shadcn/ui components
- State Management: TanStack Query
- Form Handling: React Hook Form with Zod validation