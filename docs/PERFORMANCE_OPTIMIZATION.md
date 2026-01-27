# Performance Optimization Guide

## Overview

This guide covers performance optimization strategies for the CV Review application to ensure fast load times, smooth interactions, and efficient resource usage.

## Performance Targets

- **Page Load**: < 3 seconds on 3G network
- **First Contentful Paint (FCP)**: < 1.8s
- **Largest Contentful Paint (LCP)**: < 2.5s
- **First Input Delay (FID)**: < 100ms
- **Cumulative Layout Shift (CLS)**: < 0.1
- **Time to Interactive (TTI)**: < 3.5s
- **Bundle Size**: < 500KB initial load

## Optimization Strategies

### 1. Next.js Configuration

Update `next.config.js`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable React strict mode
  reactStrictMode: true,

  // Optimize images
  images: {
    domains: ['your-cdn-domain.com'],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Compression
  compress: true,

  // Production optimizations
  swcMinify: true,

  // Experimental features
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['lucide-react'],
  },

  // Headers for caching
  async headers() {
    return [
      {
        source: '/:all*(svg|jpg|png|webp|avif)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
```

### 2. Code Splitting

Implement dynamic imports for heavy components:

```typescript
// Instead of:
import HeavyComponent from './HeavyComponent';

// Use:
import dynamic from 'next/dynamic';

const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <div>Loading...</div>,
  ssr: false, // Disable server-side rendering if not needed
});
```

**Apply to:**
- Chart libraries
- Rich text editors
- PDF viewers
- Large modal components
- Analytics scripts

### 3. Image Optimization

Use Next.js Image component:

```typescript
import Image from 'next/image';

// Instead of:
<img src="/logo.png" alt="Logo" />

// Use:
<Image
  src="/logo.png"
  alt="Logo"
  width={200}
  height={50}
  priority // For above-the-fold images
  placeholder="blur" // Optional blur-up effect
/>
```

### 4. Font Optimization

Use next/font for automatic font optimization:

```typescript
// app/layout.tsx
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
```

### 5. Database Query Optimization

Add indexes for frequently queried fields:

```prisma
// prisma/schema.prisma
model Application {
  // ... fields ...

  @@index([userId, status]) // Composite index for common query
  @@index([jobId, createdAt(sort: Desc)]) // Ordered index
  @@index([status, updatedAt]) // For status-based queries
}

model Job {
  // ... fields ...

  @@index([status, publishedAt])
  @@index([location, employmentType])
  @@index([salaryMin, salaryMax])
}
```

Optimize queries with proper selection:

```typescript
// Bad: Loading all fields
const users = await prisma.user.findMany();

// Good: Select only needed fields
const users = await prisma.user.findMany({
  select: {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
  },
});
```

### 6. API Response Optimization

#### Implement Caching

```typescript
// app/api/jobs/route.ts
export const revalidate = 3600; // Revalidate every hour

export async function GET(request: NextRequest) {
  // Cache-Control header
  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
```

#### Use Pagination

```typescript
// Always paginate large datasets
const page = parseInt(searchParams.get('page') || '1');
const limit = 20;
const skip = (page - 1) * limit;

const jobs = await prisma.job.findMany({
  skip,
  take: limit,
  orderBy: { createdAt: 'desc' },
});
```

### 7. Client-Side Performance

#### Memoization

```typescript
import { useMemo, useCallback } from 'react';

function ExpensiveComponent({ data }) {
  // Memoize expensive calculations
  const processedData = useMemo(() => {
    return heavyProcessing(data);
  }, [data]);

  // Memoize callbacks
  const handleClick = useCallback(() => {
    doSomething();
  }, []);

  return <div onClick={handleClick}>{processedData}</div>;
}
```

#### Virtual Scrolling

For long lists, use virtual scrolling:

```bash
npm install react-window
```

```typescript
import { FixedSizeList } from 'react-window';

function LongList({ items }) {
  return (
    <FixedSizeList
      height={600}
      itemCount={items.length}
      itemSize={100}
      width="100%"
    >
      {({ index, style }) => (
        <div style={style}>
          <ItemComponent item={items[index]} />
        </div>
      )}
    </FixedSizeList>
  );
}
```

### 8. Bundle Size Optimization

#### Analyze Bundle

```bash
npm install --save-dev @next/bundle-analyzer
```

```javascript
// next.config.js
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

module.exports = withBundleAnalyzer(nextConfig);
```

Run analysis:

```bash
ANALYZE=true npm run build
```

#### Tree Shaking

Import only what you need:

```typescript
// Bad
import _ from 'lodash';

// Good
import debounce from 'lodash/debounce';

// Or use lodash-es for better tree shaking
import { debounce } from 'lodash-es';
```

### 9. SEO Optimization

#### Metadata

```typescript
// app/layout.tsx
export const metadata = {
  title: 'CV Review - AI-Powered Career Platform',
  description: 'Upload your CV and get AI-powered job matches, analysis, and recommendations',
  keywords: ['cv analysis', 'job matching', 'career', 'AI'],
  authors: [{ name: 'Your Name' }],
  openGraph: {
    title: 'CV Review - AI-Powered Career Platform',
    description: 'Upload your CV and get AI-powered job matches',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CV Review',
    description: 'AI-Powered Career Platform',
    images: ['/twitter-image.png'],
  },
};
```

#### Sitemap

Create `app/sitemap.ts`:

```typescript
import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://yoursite.com',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://yoursite.com/jobs',
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.8,
    },
    // Add more URLs
  ];
}
```

#### Robots.txt

Create `app/robots.ts`:

```typescript
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dashboard/'],
    },
    sitemap: 'https://yoursite.com/sitemap.xml',
  };
}
```

### 10. Monitoring Setup

#### Web Vitals

```typescript
// app/layout.tsx
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
```

#### Custom Performance Monitoring

```typescript
// lib/monitoring/performance.ts
export function reportWebVitals(metric: any) {
  // Send to analytics
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', metric.name, {
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      event_label: metric.id,
      non_interaction: true,
    });
  }
}
```

### 11. Deployment Checklist

- [ ] Run production build and check for warnings
- [ ] Analyze bundle size
- [ ] Test performance on 3G network
- [ ] Run Lighthouse audit (score > 90)
- [ ] Verify all images are optimized
- [ ] Check database query performance
- [ ] Enable compression
- [ ] Configure CDN for static assets
- [ ] Setup caching headers
- [ ] Enable HTTP/2
- [ ] Minify CSS and JavaScript
- [ ] Remove console.logs
- [ ] Setup error monitoring
- [ ] Configure rate limiting

## Performance Monitoring Tools

1. **Lighthouse**: Built into Chrome DevTools
2. **WebPageTest**: https://www.webpagetest.org/
3. **GTmetrix**: https://gtmetrix.com/
4. **Google PageSpeed Insights**: https://pagespeed.web.dev/
5. **Vercel Analytics**: Built-in for Vercel deployments

## Continuous Monitoring

Setup alerts for:
- Page load time > 3s
- LCP > 2.5s
- FID > 100ms
- CLS > 0.1
- Error rate > 1%
- API response time > 500ms

## Resources

- [Next.js Performance](https://nextjs.org/docs/app/building-your-application/optimizing)
- [Web.dev Performance](https://web.dev/performance/)
- [Vercel Analytics](https://vercel.com/docs/analytics)
- [Core Web Vitals](https://web.dev/vitals/)
