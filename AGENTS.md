# AGENTS.md - Development Guidelines for Agentic Coding

## Build & Development Commands

### Core Commands
- `npm run dev` - Start development server (Next.js)
- `npm run build` - Build production application
- `npm run start` - Start production server
- `npm run lint` - Run ESLint for code quality
- `npm run postinstall` - Generate Prisma client

### Database Commands
- `npx prisma generate` - Generate Prisma client
- `npx prisma db push` - Push schema changes to database
- `npx prisma migrate dev` - Run database migrations
- `npx prisma studio` - Open database browser
- `npx prisma db seed` - Seed database with sample data

### Testing
- **Note**: No test framework currently configured (package.json shows placeholder)
- When adding tests, configure Jest/Vitest and update scripts accordingly

## Project Architecture

### Tech Stack
- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript (strict mode enabled)
- **Database**: Prisma ORM with PostgreSQL
- **Authentication**: NextAuth.js with credentials provider
- **Styling**: Tailwind CSS v4
- **UI Components**: Custom components with Lucide React icons
- **AI Integration**: OpenAI API for CV parsing and job matching

### Directory Structure
```
src/
├── app/                 # Next.js App Router pages
│   ├── api/            # API routes
│   ├── (auth)/         # Auth route groups
│   └── dashboard/      # Dashboard pages
├── components/         # React components
│   ├── shared/         # Reusable UI components
│   ├── auth/           # Authentication components
│   └── dashboard/      # Dashboard-specific components
├── lib/                # Utility libraries
│   ├── ai/            # AI service integrations
│   ├── cache/         # Caching services
│   ├── cv/            # CV parsing utilities
│   └── utils/         # General utilities
└── middleware.ts       # Next.js middleware
```

## Code Style Guidelines

### TypeScript Configuration
- **Strict mode**: Enabled (`"strict": true`)
- **Path aliases**: `@/*` maps to `./src/*`
- **Target**: ES2017
- **Module resolution**: Bundler (Next.js compatible)

### Import Organization
```typescript
// 1. External libraries (React, Next.js, etc.)
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

// 2. Internal lib imports (absolute paths with @)
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 3. Relative imports (same directory)
import { extractText } from "./parser";
```

### Naming Conventions
- **Files**: kebab-case for components (`cv-detail-view.tsx`), camelCase for utilities (`errors.ts`)
- **Components**: PascalCase (`CVDetailView`, `Alert`)
- **Functions/Variables**: camelCase (`extractText`, `contentHash`)
- **Constants**: UPPER_SNAKE_CASE (`API_ENDPOINTS`, `CACHE_TTL`)
- **Interfaces/Types**: PascalCase with descriptive suffixes (`AlertProps`, `CVData`)

### Error Handling Patterns
```typescript
// Use custom AppError class for known errors
throw new AppError("Invalid file type", 400, "INVALID_FILE_TYPE");

// API route error handling
try {
  // ... operation
} catch (error) {
  console.error("Operation Error:", error);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 }
  );
}

// Use error utilities from @/lib/utils/errors
const formattedError = formatError(error);
logError(error, "CV Upload");
```

### Component Patterns
```typescript
// 1. Use proper TypeScript interfaces
interface AlertProps {
  variant: AlertVariant;
  title?: string;
  message: string;
  onClose?: () => void;
  className?: string;
}

// 2. Client components with "use client" directive
"use client";

// 3. Consistent styling with Tailwind classes
const variantStyles = {
  success: {
    container: "bg-green-50 dark:bg-green-900/30 border-green-200",
    icon: "text-green-600 dark:text-green-400",
    // ...
  },
};

// 4. Accessibility attributes
<div role="alert" aria-label="Dismiss">
```

### API Route Patterns
```typescript
// 1. Proper session validation
const session = await getServerSession(authOptions);
if (!session || !session.user) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

// 2. Input validation
if (!file) {
  return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
}

// 3. Consistent response format
return NextResponse.json({
  cvId: cv.id,
  text,
  parsed: result.data,
  fromCache: false,
  message: "CV parsed successfully",
});
```

### Database Patterns
```typescript
// 1. Use singleton Prisma instance
import { prisma } from "@/lib/prisma";

// 2. Type-safe queries with proper error handling
const user = await prisma.user.findUnique({
  where: { email: credentials.email },
});

// 3. Transaction usage for complex operations
const result = await prisma.$transaction(async (tx) => {
  // ... multiple operations
});
```

### Caching Strategy
- Use content-based hashing for CV deduplication
- Implement multi-level caching (content hash + text hash)
- Cache AI service responses to reduce costs
- Use cache services from `@/lib/cache`

### AI Integration Patterns
```typescript
// 1. Use AI service factory
import { getAIService } from "@/lib/ai/instance";

// 2. Type-safe AI task execution
const result = await aiService.executeTask({
  id: crypto.randomUUID(),
  type: "cv-parsing" as AITaskType,
  complexity: "moderate",
  input: { cvText: text },
  priority: "high",
  createdAt: new Date(),
});

// 3. Handle AI service errors
if (!result.success) {
  return NextResponse.json(
    { error: result.error?.message || "Failed to parse CV" },
    { status: 500 }
  );
}
```

## Security Best Practices

### Authentication
- Always validate sessions in API routes
- Use NextAuth.js for session management
- Implement proper role-based access control

### Data Validation
- Validate file types and sizes
- Use Zod for schema validation
- Sanitize user inputs

### Environment Safety
- Never hardcode secrets or API keys
- Use environment variables for configuration
- Validate environment variables on startup

## Performance Guidelines

### Database Optimization
- Use Prisma query optimization
- Implement proper indexing
- Use database transactions for consistency

### Caching
- Cache AI service responses aggressively
- Use content-based hashing for deduplication
- Implement cache invalidation strategies

### Code Splitting
- Use Next.js dynamic imports for large components
- Implement proper lazy loading
- Optimize bundle size with tree shaking

## Development Workflow

### Before Committing
1. Run `npm run lint` to check code quality
2. Run TypeScript compiler to verify types
3. Test API endpoints manually
4. Verify database schema changes

### Code Review Checklist
- [ ] Proper TypeScript types
- [ ] Error handling implemented
- [ ] Authentication/authorization checks
- [ ] Input validation
- [ ] Performance considerations
- [ ] Security best practices
- [ ] Consistent code style

## Testing Strategy (When Implemented)

### Unit Tests
- Test utility functions in `src/lib/utils/`
- Test component rendering and behavior
- Test AI service integrations with mocks

### Integration Tests
- Test API routes with database
- Test authentication flows
- Test file upload and processing

### E2E Tests
- Test complete user workflows
- Test CV upload and parsing
- Test job matching functionality

## Notes for AI Agents

1. **Always use TypeScript** - This is a strict TypeScript project
2. **Follow existing patterns** - Check similar files for implementation patterns
3. **Use absolute imports** - Prefer `@/lib/` over relative imports where possible
4. **Implement proper error handling** - Use the error utilities provided
5. **Consider caching** - Check if data should be cached before implementing
6. **Security first** - Always validate inputs and check authentication
7. **Database transactions** - Use transactions for multi-table operations
8. **AI cost optimization** - Cache AI responses and implement retry logic