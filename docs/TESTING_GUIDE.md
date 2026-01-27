# Testing Guide - CV Review Application

## Overview

This guide covers the testing strategy and setup for the CV Review application. We use Jest for unit and integration tests, and Playwright for end-to-end testing.

## Testing Stack

- **Unit & Integration Tests**: Jest + React Testing Library
- **E2E Tests**: Playwright
- **Coverage Target**: 80% for unit tests, 70% for integration tests
- **Test Database**: Separate PostgreSQL instance for testing

## Setup Instructions

### 1. Install Testing Dependencies

```bash
# Install Jest and React Testing Library
npm install --save-dev jest @testing-library/react @testing-library/jest-dom @testing-library/user-event
npm install --save-dev @types/jest ts-jest

# Install Playwright for E2E testing
npm install --save-dev @playwright/test
npx playwright install
```

### 2. Jest Configuration

Create `jest.config.js`:

```javascript
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './',
})

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  collectCoverageFrom: [
    'app/**/*.{js,jsx,ts,tsx}',
    'lib/**/*.{js,ts}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/.next/**',
  ],
  coverageThresholds: {
    global: {
      branches: 70,
      functions: 70,
      lines: 80,
      statements: 80,
    },
  },
}

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig)
```

Create `jest.setup.js`:

```javascript
// Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
    }
  },
  useSearchParams() {
    return new URLSearchParams()
  },
  usePathname() {
    return ''
  },
}))

// Mock NextAuth
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(() => ({
    data: null,
    status: 'unauthenticated',
  })),
  signIn: jest.fn(),
  signOut: jest.fn(),
}))
```

### 3. Playwright Configuration

Create `playwright.config.ts`:

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

### 4. Test Database Setup

Create `.env.test`:

```bash
DATABASE_URL="postgresql://user:password@localhost:5432/reviewer_test"
NEXTAUTH_SECRET="test-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

## Test Organization

```
tests/
├── unit/              # Unit tests
│   ├── lib/          # Utility and service tests
│   ├── components/   # Component tests
│   └── utils/        # Helper function tests
├── integration/       # Integration tests
│   ├── api/          # API route tests
│   └── flows/        # User flow tests
└── e2e/              # End-to-end tests
    ├── auth.spec.ts
    ├── cv-upload.spec.ts
    ├── job-application.spec.ts
    └── employer.spec.ts
```

## Example Tests

### Unit Test Example

```typescript
// tests/unit/lib/utils/error.test.ts
import { formatError, AppError } from '@/lib/utils/error';

describe('Error Utilities', () => {
  describe('formatError', () => {
    it('should format AppError correctly', () => {
      const error = new AppError('Test error', 400, 'VALIDATION_ERROR');
      const formatted = formatError(error);

      expect(formatted).toBe('Test error');
    });

    it('should format generic errors', () => {
      const error = new Error('Generic error');
      const formatted = formatError(error);

      expect(formatted).toBe('Generic error');
    });
  });
});
```

### Integration Test Example

```typescript
// tests/integration/api/cv.test.ts
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/cv/upload/route';
import { getServerSession } from 'next-auth';

jest.mock('next-auth');
jest.mock('@/lib/prisma');

describe('CV Upload API', () => {
  beforeEach(() => {
    (getServerSession as jest.Mock).mockResolvedValue({
      user: { id: 'test-user-id', email: 'test@example.com' }
    });
  });

  it('should upload CV successfully', async () => {
    const formData = new FormData();
    formData.append('file', new File(['test'], 'test.pdf', { type: 'application/pdf' }));

    const request = new NextRequest('http://localhost:3000/api/cv/upload', {
      method: 'POST',
      body: formData,
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data).toHaveProperty('cv');
  });
});
```

### E2E Test Example

```typescript
// tests/e2e/auth.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('should register new user', async ({ page }) => {
    await page.goto('/auth/register');

    await page.fill('input[name="firstName"]', 'Test');
    await page.fill('input[name="lastName"]', 'User');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'Test123!@#');

    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/dashboard');
  });

  test('should login existing user', async ({ page }) => {
    await page.goto('/auth/login');

    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'Test123!@#');

    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/dashboard');
  });
});
```

## Running Tests

### Run All Tests

```bash
# Unit and integration tests
npm test

# With coverage
npm run test:coverage

# Watch mode for development
npm run test:watch

# E2E tests
npm run test:e2e

# E2E tests in UI mode
npm run test:e2e:ui
```

### Run Specific Tests

```bash
# Run specific test file
npm test -- tests/unit/lib/utils/error.test.ts

# Run tests matching pattern
npm test -- --testPathPattern=api

# Run E2E tests in specific browser
npx playwright test --project=chromium
```

## NPM Scripts

Add these to `package.json`:

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:e2e:debug": "playwright test --debug"
  }
}
```

## Continuous Integration

### GitHub Actions Example

Create `.github/workflows/test.yml`:

```yaml
name: Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: reviewer_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run Prisma migrations
        run: npx prisma migrate deploy
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/reviewer_test

      - name: Run unit tests
        run: npm run test:coverage

      - name: Install Playwright browsers
        run: npx playwright install --with-deps

      - name: Run E2E tests
        run: npm run test:e2e

      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

## Best Practices

### 1. Test Organization
- Group related tests using `describe` blocks
- Use clear, descriptive test names
- Follow Arrange-Act-Assert pattern

### 2. Mocking
- Mock external dependencies (database, APIs, auth)
- Use test doubles for complex objects
- Reset mocks between tests

### 3. Test Data
- Use factories for test data creation
- Isolate test data per test
- Clean up after tests

### 4. Coverage
- Aim for 80% line coverage
- Focus on critical paths
- Don't test implementation details

### 5. E2E Tests
- Test critical user journeys
- Use page object pattern for reusability
- Handle async operations properly

## Troubleshooting

### Common Issues

**Issue**: Tests timeout
- **Solution**: Increase timeout in jest/playwright config

**Issue**: Database connection errors
- **Solution**: Ensure test database is running and migrations are applied

**Issue**: Mock not working
- **Solution**: Check mock is defined before test imports

**Issue**: Flaky E2E tests
- **Solution**: Add proper wait conditions, avoid hard-coded waits

## Resources

- [Jest Documentation](https://jestjs.io/)
- [React Testing Library](https://testing-library.com/react)
- [Playwright Documentation](https://playwright.dev/)
- [Next.js Testing](https://nextjs.org/docs/testing)
