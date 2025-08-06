# Meat & Bottles Digital Menu Platform

## Overview

This is a modern digital menu platform for "Meat & Bottles," a mobile restaurant that displays food menus on TVs and mobile devices. The application is built with a full-stack TypeScript architecture using React for the frontend and Express.js for the backend, with PostgreSQL as the database and Drizzle ORM for data management.

## User Preferences

Preferred communication style: Simple, everyday language.
Background design: Use custom texture background (s2_1753858950253.webp) throughout entire application.
Button styling: All buttons should be yellow/orange with black text at all times (not just on hover).
Logo integration: Company logo (meat-and-bottles-logo.png) should be displayed prominently without white circles or text branding - just the logo itself in larger sizes across all pages.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter for client-side routing
- **Build Tool**: Vite for development and production builds
- **Theme**: Dark theme with custom "Meat & Bottles" branding (gold accent colors) and textured background overlay

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Session Management**: PostgreSQL-backed sessions with connect-pg-simple for production autoscale deployment
- **File Uploads**: Multer for image handling with conditional object storage integration
- **API Design**: RESTful endpoints with proper error handling and retry logic
- **Object Storage**: Replit Object Storage with graceful fallback when unavailable
- **Development**: Hot reloading with Vite integration

### Database Architecture
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Database**: PostgreSQL (Neon serverless with persistent storage)
- **Schema**: Four main tables - sessions, users, menu_items, settings
- **Migrations**: Drizzle Kit for schema management
- **Storage**: Persistent data storage replaces memory storage - menu items, settings, and images are preserved across application restarts

## Key Components

### Core Entities
1. **Users**: Simple username/password authentication for admin access
2. **Menu Items**: Bilingual (Bulgarian/English) food and drink items with prices in BGN/EUR
3. **Settings**: Customizable font family selection from Google Fonts

### Main Pages
1. **Admin Dashboard**: Protected area for menu management with tabs for different categories
2. **Digital Board**: Public display page for TV screens showing food menu only
3. **Mobile Menu**: Public mobile-friendly page with QR code access for both food and drinks
4. **Login**: Authentication gateway for admin access

### Authentication System
- Session-based authentication with middleware protection
- Default admin credentials (admin/admin123)
- Automatic redirect handling for unauthorized access

### File Upload System
- Image upload support for menu items with persistent database storage
- 5MB file size limit with image type validation
- Images stored as base64 data URLs in PostgreSQL database (solves ephemeral file system issue)
- Eliminates image loss on app restarts in deployed environments

## Data Flow

1. **Admin Workflow**: Login → Manage menu items → Real-time updates to public displays
2. **Public Display Flow**: Auto-refresh every 30 seconds to reflect menu changes
3. **Image Handling**: Upload → Server storage → URL reference in database
4. **Settings Propagation**: Font changes apply globally across all interfaces

### Real-time Updates
- Digital board and mobile menu auto-refresh every 30 seconds
- Settings changes (fonts) dynamically load Google Fonts
- Menu availability toggles instantly reflect across displays

## External Dependencies

### UI Framework
- **shadcn/ui**: Complete component library with Radix UI primitives
- **Tailwind CSS**: Utility-first styling with custom theme
- **Lucide React**: Icon library for consistent iconography

### Backend Services
- **Neon Database**: Serverless PostgreSQL hosting
- **Google Fonts**: Dynamic font loading for customization
- **Multer**: File upload middleware

### Development Tools
- **Drizzle Kit**: Database schema management and migrations
- **TanStack Query**: Server state synchronization
- **React Hook Form**: Form validation with Zod schemas

## Deployment Strategy

### Build Process
1. **Frontend**: Vite builds React app to `dist/public`
2. **Backend**: esbuild bundles Express server to `dist/index.js`
3. **Database**: Drizzle migrations handle schema updates

### Environment Configuration
- **Development**: PostgreSQL sessions and conditional object storage
- **Production**: Production-ready autoscale deployment with PostgreSQL sessions and Replit Object Storage
- **Environment Variables**: DATABASE_URL for database connection, SESSION_SECRET for session security, object storage environment variables for file uploads

### Production Deployment Fixes Applied (January 2025)
- **Session Storage**: Replaced memory store with PostgreSQL-backed sessions using connect-pg-simple for autoscale compatibility
- **Object Storage**: Added error handling and retry logic with graceful fallback when object storage unavailable
- **Crash Prevention**: Implemented conditional object storage routes to prevent startup crashes
- **Database Integration**: Full PostgreSQL integration for persistent session storage

### Hosting Requirements
- Node.js environment with file system access for image uploads
- PostgreSQL database (Neon serverless recommended)
- Static file serving capability for uploaded images
- Environment variable support for configuration

### Mobile Responsiveness
- Admin panel fully mobile-optimized for on-device management
- Digital board responsive for various TV screen sizes
- Mobile menu optimized for smartphone access via QR codes

The application prioritizes simplicity in deployment while maintaining professional functionality for restaurant operations across multiple venues.