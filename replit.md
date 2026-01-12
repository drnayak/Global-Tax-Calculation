# GlobalTax - Multi-Country ERP Taxation System

## Overview

GlobalTax is a multi-country ERP (Enterprise Resource Planning) system focused on taxation and financial management. The application handles invoicing, journal entries, and tax calculations across different jurisdictions (India, Canada, US). It provides a professional financial dashboard with real-time insights into revenue, expenses, and tax liabilities.

The system manages master data (organizations, contacts, products, GL accounts, tax rules) and transactions (invoices, journal entries) with automatic tax calculation based on configurable country-specific rules.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query (React Query) for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Charts**: Recharts for financial data visualization
- **Build Tool**: Vite with HMR support

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful endpoints defined in shared route definitions
- **Validation**: Zod schemas shared between client and server

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit for schema migrations (`drizzle-kit push`)
- **Database**: PostgreSQL (requires DATABASE_URL environment variable)

### Shared Code Architecture
- **Route Definitions**: `shared/routes.ts` defines API paths, methods, input/output schemas
- **Schema Types**: `shared/schema.ts` exports both table definitions and Zod validation schemas
- **Type Safety**: Full end-to-end type safety from database to frontend

### Build System
- **Development**: `tsx` for running TypeScript directly
- **Production Build**: Custom build script using esbuild (server) and Vite (client)
- **Output**: Server bundles to `dist/index.cjs`, client to `dist/public`

### Key Design Patterns
- **Storage Interface**: `server/storage.ts` implements IStorage interface for database operations
- **Centralized Hooks**: Frontend uses custom hooks in `client/src/hooks/` for data fetching
- **Layout Component**: Shared sidebar navigation via `Layout` component
- **Form Handling**: Dialog-based forms for creating records with toast notifications

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **connect-pg-simple**: Session storage (available but may not be actively used)

### UI Component Libraries
- **Radix UI**: Full suite of accessible primitives (dialog, select, dropdown, etc.)
- **shadcn/ui**: Pre-built component wrappers in `client/src/components/ui/`
- **Lucide React**: Icon library

### Data Visualization
- **Recharts**: Bar charts and pie charts for financial dashboards

### Validation & Type Safety
- **Zod**: Runtime validation for API inputs and responses
- **drizzle-zod**: Auto-generates Zod schemas from Drizzle table definitions

### Development Tools
- **Replit Plugins**: Error overlay, cartographer, and dev banner for Replit environment
- **TypeScript**: Strict mode enabled with path aliases (`@/`, `@shared/`)