# Frontend Architecture - AI-Powered CV Review Application

## Overview

This document outlines the complete frontend architecture for a Next.js 14 application that provides AI-powered CV analysis and job matching services for both job seekers and employers.

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Framework | Next.js 14 (App Router) | Server-side rendering, routing, API routes |
| Language | TypeScript 5.x | Type safety, developer experience |
| Styling | Tailwind CSS + shadcn/ui | Utility-first CSS, accessible components |
| State Management | Zustand | Lightweight, scalable global state |
| Server State | TanStack Query (React Query) | Server state caching, mutations |
| Forms | React Hook Form + Zod | Form handling, validation |
| Charts | Recharts | Data visualization |
| File Upload | react-dropzone | Drag-and-drop file handling |
| Animation | Framer Motion | UI animations |
| Icons | Lucide React | Consistent iconography |

---

## Directory Structure

```
src/
├── app/                              # Next.js App Router
│   ├── (auth)/                       # Auth route group (no layout nesting)
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   ├── forgot-password/
│   │   │   └── page.tsx
│   │   ├── reset-password/
│   │   │   └── page.tsx
│   │   └── layout.tsx                # Minimal auth layout
│   │
│   ├── (marketing)/                  # Marketing route group
│   │   ├── page.tsx                  # Landing page (/)
│   │   ├── pricing/
│   │   │   └── page.tsx
│   │   ├── about/
│   │   │   └── page.tsx
│   │   └── layout.tsx                # Marketing layout with full header/footer
│   │
│   ├── (dashboard)/                  # Protected dashboard route group
│   │   ├── dashboard/
│   │   │   └── page.tsx              # Job seeker dashboard
│   │   ├── cv/
│   │   │   ├── upload/
│   │   │   │   └── page.tsx          # CV upload page
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx          # CV analysis results
│   │   │   └── history/
│   │   │       └── page.tsx          # CV upload history
│   │   ├── jobs/
│   │   │   ├── page.tsx              # Job search/browse
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx          # Job details
│   │   │   └── matches/
│   │   │       └── page.tsx          # AI-recommended jobs
│   │   ├── applications/
│   │   │   └── page.tsx              # Track job applications
│   │   ├── settings/
│   │   │   ├── page.tsx              # General settings
│   │   │   ├── profile/
│   │   │   │   └── page.tsx          # Profile management
│   │   │   └── notifications/
│   │   │       └── page.tsx          # Notification preferences
│   │   └── layout.tsx                # Dashboard layout with sidebar
│   │
│   ├── (employer)/                   # Employer route group
│   │   ├── employer/
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx          # Employer dashboard
│   │   │   ├── jobs/
│   │   │   │   ├── page.tsx          # Manage job listings
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx      # Post new job
│   │   │   │   ├── [id]/
│   │   │   │   │   ├── page.tsx      # Job details/edit
│   │   │   │   │   └── applicants/
│   │   │   │   │       └── page.tsx  # View applicants
│   │   │   │   └── generator/
│   │   │   │       └── page.tsx      # AI job description generator
│   │   │   ├── candidates/
│   │   │   │   └── page.tsx          # Browse/search candidates
│   │   │   ├── analytics/
│   │   │   │   └── page.tsx          # Hiring analytics
│   │   │   └── settings/
│   │   │       └── page.tsx          # Company settings
│   │   └── layout.tsx                # Employer dashboard layout
│   │
│   ├── api/                          # API routes
│   │   ├── auth/
│   │   │   └── [...nextauth]/
│   │   │       └── route.ts
│   │   ├── cv/
│   │   │   ├── upload/
│   │   │   │   └── route.ts
│   │   │   ├── analyze/
│   │   │   │   └── route.ts
│   │   │   └── [id]/
│   │   │       └── route.ts
│   │   ├── jobs/
│   │   │   ├── route.ts
│   │   │   ├── [id]/
│   │   │   │   └── route.ts
│   │   │   ├── matches/
│   │   │   │   └── route.ts
│   │   │   └── generate/
│   │   │       └── route.ts
│   │   └── user/
│   │       └── route.ts
│   │
│   ├── layout.tsx                    # Root layout
│   ├── loading.tsx                   # Global loading UI
│   ├── error.tsx                     # Global error boundary
│   ├── not-found.tsx                 # 404 page
│   └── globals.css                   # Global styles
│
├── components/
│   ├── ui/                           # Base UI components (shadcn/ui)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── form.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── select.tsx
│   │   ├── skeleton.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   ├── toast.tsx
│   │   ├── tooltip.tsx
│   │   ├── avatar.tsx
│   │   ├── badge.tsx
│   │   ├── progress.tsx
│   │   ├── slider.tsx
│   │   ├── switch.tsx
│   │   └── textarea.tsx
│   │
│   ├── layout/                       # Layout components
│   │   ├── header/
│   │   │   ├── Header.tsx
│   │   │   ├── MainNav.tsx
│   │   │   ├── MobileNav.tsx
│   │   │   └── UserNav.tsx
│   │   ├── footer/
│   │   │   └── Footer.tsx
│   │   ├── sidebar/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── SidebarNav.tsx
│   │   │   └── SidebarItem.tsx
│   │   └── page-header/
│   │       └── PageHeader.tsx
│   │
│   ├── features/                     # Feature-specific components
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   ├── RegisterForm.tsx
│   │   │   ├── ForgotPasswordForm.tsx
│   │   │   ├── ResetPasswordForm.tsx
│   │   │   ├── SocialAuthButtons.tsx
│   │   │   └── AuthGuard.tsx
│   │   │
│   │   ├── cv/
│   │   │   ├── CVUploader.tsx
│   │   │   ├── CVDropzone.tsx
│   │   │   ├── CVUploadProgress.tsx
│   │   │   ├── CVPreview.tsx
│   │   │   ├── CVAnalysisResults.tsx
│   │   │   ├── SkillsChart.tsx
│   │   │   ├── SkillsRadar.tsx
│   │   │   ├── ExperienceTimeline.tsx
│   │   │   ├── EducationCard.tsx
│   │   │   ├── ImprovementSuggestions.tsx
│   │   │   ├── ATSScoreCard.tsx
│   │   │   ├── KeywordsAnalysis.tsx
│   │   │   └── CVHistoryList.tsx
│   │   │
│   │   ├── jobs/
│   │   │   ├── JobCard.tsx
│   │   │   ├── JobList.tsx
│   │   │   ├── JobDetails.tsx
│   │   │   ├── JobFilters.tsx
│   │   │   ├── JobSearchBar.tsx
│   │   │   ├── JobMatchScore.tsx
│   │   │   ├── JobMatchList.tsx
│   │   │   ├── SaveJobButton.tsx
│   │   │   ├── ApplyJobModal.tsx
│   │   │   └── JobRecommendations.tsx
│   │   │
│   │   ├── employer/
│   │   │   ├── JobPostForm.tsx
│   │   │   ├── JobDescriptionGenerator.tsx
│   │   │   ├── JobDescriptionPreview.tsx
│   │   │   ├── ApplicantCard.tsx
│   │   │   ├── ApplicantList.tsx
│   │   │   ├── ApplicantFilters.tsx
│   │   │   ├── HiringPipeline.tsx
│   │   │   ├── AnalyticsDashboard.tsx
│   │   │   └── CompanyProfileForm.tsx
│   │   │
│   │   ├── dashboard/
│   │   │   ├── StatsCard.tsx
│   │   │   ├── StatsGrid.tsx
│   │   │   ├── RecentActivity.tsx
│   │   │   ├── QuickActions.tsx
│   │   │   ├── ProfileCompleteness.tsx
│   │   │   └── NotificationsList.tsx
│   │   │
│   │   └── settings/
│   │       ├── ProfileForm.tsx
│   │       ├── AccountSettings.tsx
│   │       ├── NotificationSettings.tsx
│   │       ├── PrivacySettings.tsx
│   │       └── DeleteAccountDialog.tsx
│   │
│   └── shared/                       # Shared/common components
│       ├── EmptyState.tsx
│       ├── LoadingSpinner.tsx
│       ├── ErrorMessage.tsx
│       ├── ConfirmDialog.tsx
│       ├── SearchInput.tsx
│       ├── Pagination.tsx
│       ├── SortSelect.tsx
│       ├── FilterChip.tsx
│       ├── FileIcon.tsx
│       ├── UserAvatar.tsx
│       ├── StatusBadge.tsx
│       ├── MatchPercentage.tsx
│       └── DateDisplay.tsx
│
├── hooks/                            # Custom React hooks
│   ├── useAuth.ts
│   ├── useUser.ts
│   ├── useCV.ts
│   ├── useCVUpload.ts
│   ├── useCVAnalysis.ts
│   ├── useJobs.ts
│   ├── useJobMatches.ts
│   ├── useJobFilters.ts
│   ├── useApplications.ts
│   ├── useEmployer.ts
│   ├── useDebounce.ts
│   ├── useLocalStorage.ts
│   ├── useMediaQuery.ts
│   └── useToast.ts
│
├── lib/                              # Utility functions and configurations
│   ├── api/
│   │   ├── client.ts                 # API client configuration
│   │   ├── auth.ts                   # Auth API functions
│   │   ├── cv.ts                     # CV API functions
│   │   ├── jobs.ts                   # Jobs API functions
│   │   └── user.ts                   # User API functions
│   │
│   ├── utils/
│   │   ├── cn.ts                     # Class name utility
│   │   ├── format.ts                 # Formatting utilities
│   │   ├── validation.ts             # Validation utilities
│   │   ├── file.ts                   # File handling utilities
│   │   └── constants.ts              # App constants
│   │
│   ├── auth/
│   │   ├── auth-options.ts           # NextAuth configuration
│   │   └── session.ts                # Session utilities
│   │
│   └── config/
│       ├── site.ts                   # Site configuration
│       └── navigation.ts             # Navigation configuration
│
├── stores/                           # Zustand stores
│   ├── auth-store.ts
│   ├── cv-store.ts
│   ├── job-store.ts
│   ├── filter-store.ts
│   ├── notification-store.ts
│   └── ui-store.ts
│
├── types/                            # TypeScript type definitions
│   ├── auth.ts
│   ├── user.ts
│   ├── cv.ts
│   ├── job.ts
│   ├── application.ts
│   ├── employer.ts
│   ├── analytics.ts
│   └── api.ts
│
├── services/                         # Business logic services
│   ├── cv-service.ts
│   ├── job-service.ts
│   ├── matching-service.ts
│   └── analytics-service.ts
│
└── providers/                        # React context providers
    ├── auth-provider.tsx
    ├── query-provider.tsx
    ├── theme-provider.tsx
    └── toast-provider.tsx
```

---

## Page Routes

### Public Routes

| Route | Page | Description |
|-------|------|-------------|
| `/` | Landing | Marketing hero, features, CTAs |
| `/pricing` | Pricing | Pricing tiers and comparison |
| `/about` | About | Company information |
| `/login` | Login | User authentication |
| `/register` | Register | New user registration |
| `/forgot-password` | Forgot Password | Password recovery request |
| `/reset-password` | Reset Password | Password reset form |

### Job Seeker Routes (Protected)

| Route | Page | Description |
|-------|------|-------------|
| `/dashboard` | Dashboard | Overview, stats, quick actions |
| `/cv/upload` | CV Upload | Drag-and-drop CV upload |
| `/cv/[id]` | CV Analysis | AI analysis results |
| `/cv/history` | CV History | Previous uploads |
| `/jobs` | Job Search | Browse and filter jobs |
| `/jobs/[id]` | Job Details | Full job description |
| `/jobs/matches` | Job Matches | AI-recommended jobs |
| `/applications` | Applications | Track applications |
| `/settings` | Settings | General settings |
| `/settings/profile` | Profile | Profile management |
| `/settings/notifications` | Notifications | Notification preferences |

### Employer Routes (Protected)

| Route | Page | Description |
|-------|------|-------------|
| `/employer/dashboard` | Employer Dashboard | Hiring overview |
| `/employer/jobs` | Manage Jobs | Job listings |
| `/employer/jobs/new` | Post Job | Create new job |
| `/employer/jobs/[id]` | Job Details | Edit job listing |
| `/employer/jobs/[id]/applicants` | Applicants | View applicants |
| `/employer/jobs/generator` | JD Generator | AI job description tool |
| `/employer/candidates` | Candidates | Browse candidates |
| `/employer/analytics` | Analytics | Hiring metrics |
| `/employer/settings` | Company Settings | Company profile |

---

## Component Hierarchy

### Layout Components

```
RootLayout
├── Providers (Auth, Query, Theme, Toast)
│
├── MarketingLayout
│   ├── Header
│   │   ├── Logo
│   │   ├── MainNav
│   │   ├── MobileNav
│   │   └── AuthButtons
│   ├── {children}
│   └── Footer
│
├── AuthLayout
│   ├── Logo
│   └── {children}
│
├── DashboardLayout
│   ├── Header
│   │   ├── Logo
│   │   ├── SearchInput
│   │   ├── NotificationBell
│   │   └── UserNav
│   ├── Sidebar
│   │   ├── SidebarNav
│   │   └── SidebarItem[]
│   └── MainContent
│       ├── PageHeader
│       └── {children}
│
└── EmployerLayout
    ├── Header
    │   ├── Logo
    │   ├── SearchInput
    │   └── UserNav
    ├── Sidebar
    │   ├── CompanyLogo
    │   ├── SidebarNav
    │   └── SidebarItem[]
    └── MainContent
        ├── PageHeader
        └── {children}
```

### Feature Component Trees

#### CV Upload Flow
```
CVUploadPage
├── PageHeader
├── CVUploader
│   ├── CVDropzone
│   │   ├── FileIcon
│   │   └── DropzoneText
│   ├── CVUploadProgress
│   │   ├── ProgressBar
│   │   └── StatusText
│   └── FilePreview
│       ├── FileIcon
│       ├── FileName
│       └── RemoveButton
└── CVHistoryList (recent)
```

#### CV Analysis Results
```
CVAnalysisPage
├── PageHeader
├── CVPreview (thumbnail)
├── ATSScoreCard
│   ├── ScoreCircle
│   └── ScoreBreakdown
├── SkillsChart
│   ├── SkillsRadar
│   └── SkillsList
├── ExperienceTimeline
│   └── TimelineItem[]
├── EducationCard[]
├── KeywordsAnalysis
│   ├── FoundKeywords
│   └── MissingKeywords
├── ImprovementSuggestions
│   └── SuggestionCard[]
└── ActionButtons
    ├── DownloadReport
    ├── FindMatchingJobs
    └── UploadNew
```

#### Job Search
```
JobSearchPage
├── PageHeader
├── JobSearchBar
├── JobFilters
│   ├── FilterSection[]
│   │   ├── LocationFilter
│   │   ├── SalaryFilter
│   │   ├── ExperienceFilter
│   │   ├── JobTypeFilter
│   │   └── RemoteFilter
│   └── FilterChip[] (active)
├── SortSelect
├── JobList
│   └── JobCard[]
│       ├── CompanyLogo
│       ├── JobTitle
│       ├── CompanyName
│       ├── Location
│       ├── Salary
│       ├── JobMatchScore
│       ├── StatusBadge[]
│       └── SaveJobButton
└── Pagination
```

#### Employer Dashboard
```
EmployerDashboardPage
├── PageHeader
├── StatsGrid
│   └── StatsCard[]
├── ActiveJobsSection
│   ├── SectionHeader
│   └── JobCard[] (mini)
├── RecentApplicantsSection
│   ├── SectionHeader
│   └── ApplicantCard[] (mini)
├── HiringPipeline
│   └── PipelineStage[]
└── AnalyticsPreview
    └── ChartCard[]
```

---

## State Management

### Zustand Store Architecture

```typescript
// Store structure overview

// 1. Auth Store - User authentication state
interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

// 2. CV Store - CV upload and analysis state
interface CVStore {
  currentCV: CV | null;
  cvHistory: CV[];
  uploadProgress: number;
  analysisStatus: 'idle' | 'uploading' | 'analyzing' | 'complete' | 'error';
  setUploadProgress: (progress: number) => void;
  setCurrentCV: (cv: CV) => void;
  clearCurrentCV: () => void;
}

// 3. Job Store - Job search and filtering state
interface JobStore {
  jobs: Job[];
  matchedJobs: Job[];
  savedJobs: string[];
  currentJob: Job | null;
  isLoading: boolean;
  saveJob: (jobId: string) => void;
  unsaveJob: (jobId: string) => void;
  setCurrentJob: (job: Job) => void;
}

// 4. Filter Store - Search filters state
interface FilterStore {
  filters: JobFilters;
  sortBy: SortOption;
  setFilter: (key: keyof JobFilters, value: any) => void;
  clearFilters: () => void;
  setSortBy: (sort: SortOption) => void;
}

// 5. UI Store - UI state (sidebar, modals)
interface UIStore {
  sidebarOpen: boolean;
  activeModal: string | null;
  toggleSidebar: () => void;
  openModal: (modalId: string) => void;
  closeModal: () => void;
}

// 6. Notification Store - In-app notifications
interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
}
```

### TanStack Query Integration

```typescript
// Query key factory pattern
export const queryKeys = {
  // CV queries
  cv: {
    all: ['cv'] as const,
    lists: () => [...queryKeys.cv.all, 'list'] as const,
    list: (filters: CVFilters) => [...queryKeys.cv.lists(), filters] as const,
    details: () => [...queryKeys.cv.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.cv.details(), id] as const,
    analysis: (id: string) => [...queryKeys.cv.all, 'analysis', id] as const,
  },

  // Job queries
  jobs: {
    all: ['jobs'] as const,
    lists: () => [...queryKeys.jobs.all, 'list'] as const,
    list: (filters: JobFilters) => [...queryKeys.jobs.lists(), filters] as const,
    details: () => [...queryKeys.jobs.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.jobs.details(), id] as const,
    matches: (cvId: string) => [...queryKeys.jobs.all, 'matches', cvId] as const,
  },

  // User queries
  user: {
    all: ['user'] as const,
    profile: () => [...queryKeys.user.all, 'profile'] as const,
    applications: () => [...queryKeys.user.all, 'applications'] as const,
    savedJobs: () => [...queryKeys.user.all, 'savedJobs'] as const,
  },

  // Employer queries
  employer: {
    all: ['employer'] as const,
    jobs: () => [...queryKeys.employer.all, 'jobs'] as const,
    applicants: (jobId: string) => [...queryKeys.employer.all, 'applicants', jobId] as const,
    analytics: () => [...queryKeys.employer.all, 'analytics'] as const,
  },
};

// Example hook usage
export function useJobMatches(cvId: string) {
  return useQuery({
    queryKey: queryKeys.jobs.matches(cvId),
    queryFn: () => jobsApi.getMatches(cvId),
    enabled: !!cvId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
```

---

## API Integration Patterns

### API Client Configuration

```typescript
// lib/api/client.ts
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for auth token
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Handle token refresh or redirect to login
      await handleUnauthorized();
    }
    return Promise.reject(error);
  }
);
```

### API Function Patterns

```typescript
// lib/api/cv.ts
export const cvApi = {
  // Upload CV with progress tracking
  upload: async (
    file: File,
    onProgress?: (progress: number) => void
  ): Promise<CV> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<CV>('/cv/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      },
    });

    return response.data;
  },

  // Get CV analysis
  getAnalysis: async (cvId: string): Promise<CVAnalysis> => {
    const response = await apiClient.get<CVAnalysis>(`/cv/${cvId}/analysis`);
    return response.data;
  },

  // Get CV history
  getHistory: async (): Promise<CV[]> => {
    const response = await apiClient.get<CV[]>('/cv/history');
    return response.data;
  },

  // Delete CV
  delete: async (cvId: string): Promise<void> => {
    await apiClient.delete(`/cv/${cvId}`);
  },
};

// lib/api/jobs.ts
export const jobsApi = {
  // Search jobs with filters
  search: async (filters: JobFilters): Promise<PaginatedResponse<Job>> => {
    const response = await apiClient.get<PaginatedResponse<Job>>('/jobs', {
      params: filters,
    });
    return response.data;
  },

  // Get job details
  getById: async (jobId: string): Promise<Job> => {
    const response = await apiClient.get<Job>(`/jobs/${jobId}`);
    return response.data;
  },

  // Get AI-matched jobs
  getMatches: async (cvId: string): Promise<JobMatch[]> => {
    const response = await apiClient.get<JobMatch[]>('/jobs/matches', {
      params: { cvId },
    });
    return response.data;
  },

  // Apply to job
  apply: async (jobId: string, application: JobApplication): Promise<void> => {
    await apiClient.post(`/jobs/${jobId}/apply`, application);
  },

  // Save/unsave job
  toggleSave: async (jobId: string): Promise<{ saved: boolean }> => {
    const response = await apiClient.post<{ saved: boolean }>(`/jobs/${jobId}/save`);
    return response.data;
  },

  // Generate job description (employer)
  generateDescription: async (params: JDGeneratorParams): Promise<GeneratedJD> => {
    const response = await apiClient.post<GeneratedJD>('/jobs/generate', params);
    return response.data;
  },
};
```

### Custom Hooks with TanStack Query

```typescript
// hooks/useCVUpload.ts
export function useCVUpload() {
  const queryClient = useQueryClient();
  const { setUploadProgress, setCurrentCV } = useCVStore();

  return useMutation({
    mutationFn: (file: File) =>
      cvApi.upload(file, setUploadProgress),
    onSuccess: (cv) => {
      setCurrentCV(cv);
      queryClient.invalidateQueries({ queryKey: queryKeys.cv.all });
      toast.success('CV uploaded successfully');
    },
    onError: (error) => {
      toast.error('Failed to upload CV');
    },
  });
}

// hooks/useCVAnalysis.ts
export function useCVAnalysis(cvId: string) {
  return useQuery({
    queryKey: queryKeys.cv.analysis(cvId),
    queryFn: () => cvApi.getAnalysis(cvId),
    enabled: !!cvId,
    staleTime: 10 * 60 * 1000, // 10 minutes - analysis results don't change often
    retry: 3,
  });
}

// hooks/useJobs.ts
export function useJobs(filters: JobFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.jobs.list(filters),
    queryFn: ({ pageParam = 1 }) =>
      jobsApi.search({ ...filters, page: pageParam }),
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage ? lastPage.page + 1 : undefined,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

// hooks/useJobMatches.ts
export function useJobMatches(cvId: string) {
  return useQuery({
    queryKey: queryKeys.jobs.matches(cvId),
    queryFn: () => jobsApi.getMatches(cvId),
    enabled: !!cvId,
    staleTime: 5 * 60 * 1000,
  });
}
```

---

## Authentication Flow

### NextAuth.js Configuration

```typescript
// lib/auth/auth-options.ts
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import LinkedInProvider from 'next-auth/providers/linkedin';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        // Validate credentials with backend
        const response = await fetch(`${process.env.API_URL}/auth/login`, {
          method: 'POST',
          body: JSON.stringify(credentials),
          headers: { 'Content-Type': 'application/json' },
        });

        if (response.ok) {
          return await response.json();
        }
        return null;
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    LinkedInProvider({
      clientId: process.env.LINKEDIN_CLIENT_ID!,
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.accessToken = token.accessToken;
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: {
    strategy: 'jwt',
  },
};
```

### Auth Guard Component

```typescript
// components/features/auth/AuthGuard.tsx
'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles?: ('jobseeker' | 'employer' | 'admin')[];
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return;

    if (!session) {
      router.push('/login');
      return;
    }

    if (allowedRoles && !allowedRoles.includes(session.user.role)) {
      router.push('/unauthorized');
    }
  }, [session, status, router, allowedRoles]);

  if (status === 'loading') {
    return <LoadingSpinner />;
  }

  if (!session) {
    return null;
  }

  return <>{children}</>;
}
```

---

## Form Handling Patterns

### React Hook Form + Zod

```typescript
// Example: Job Post Form
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const jobPostSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(100, 'Description must be at least 100 characters'),
  requirements: z.array(z.string()).min(1, 'At least one requirement is needed'),
  location: z.object({
    city: z.string().min(1, 'City is required'),
    state: z.string().optional(),
    country: z.string().min(1, 'Country is required'),
    remote: z.boolean(),
  }),
  salary: z.object({
    min: z.number().min(0),
    max: z.number(),
    currency: z.string(),
  }).refine(data => data.max >= data.min, {
    message: 'Max salary must be greater than min',
  }),
  jobType: z.enum(['full-time', 'part-time', 'contract', 'internship']),
  experienceLevel: z.enum(['entry', 'mid', 'senior', 'lead', 'executive']),
});

type JobPostFormData = z.infer<typeof jobPostSchema>;

export function JobPostForm() {
  const form = useForm<JobPostFormData>({
    resolver: zodResolver(jobPostSchema),
    defaultValues: {
      requirements: [''],
      location: { remote: false },
      salary: { currency: 'USD' },
    },
  });

  const onSubmit = async (data: JobPostFormData) => {
    // Handle form submission
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {/* Form fields */}
      </form>
    </Form>
  );
}
```

---

## Error Handling Strategy

### Error Boundary

```typescript
// app/error.tsx
'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to monitoring service
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
      <h2 className="text-2xl font-bold">Something went wrong</h2>
      <p className="text-muted-foreground">
        We encountered an unexpected error. Please try again.
      </p>
      <Button onClick={() => reset()}>Try again</Button>
    </div>
  );
}
```

### API Error Handling

```typescript
// lib/utils/error-handler.ts
export class APIError extends Error {
  constructor(
    public message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export function handleAPIError(error: unknown): never {
  if (error instanceof APIError) {
    throw error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status || 500;
    const message = error.response?.data?.message || 'An unexpected error occurred';
    const code = error.response?.data?.code;

    throw new APIError(message, status, code);
  }

  throw new APIError('An unexpected error occurred', 500);
}
```

---

## Performance Optimization

### Code Splitting Strategy

```typescript
// Lazy load heavy components
const CVAnalysisResults = dynamic(
  () => import('@/components/features/cv/CVAnalysisResults'),
  { loading: () => <Skeleton className="h-96" /> }
);

const SkillsRadar = dynamic(
  () => import('@/components/features/cv/SkillsRadar'),
  { ssr: false } // Disable SSR for chart components
);

const JobDescriptionGenerator = dynamic(
  () => import('@/components/features/employer/JobDescriptionGenerator'),
  { loading: () => <LoadingSpinner /> }
);
```

### Image Optimization

```typescript
// Use Next.js Image component
import Image from 'next/image';

export function CompanyLogo({ src, name }: { src: string; name: string }) {
  return (
    <Image
      src={src}
      alt={`${name} logo`}
      width={48}
      height={48}
      className="rounded-lg"
      placeholder="blur"
      blurDataURL={LOGO_PLACEHOLDER}
    />
  );
}
```

### Caching Strategy

```typescript
// lib/config/query-config.ts
export const queryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // 2 minutes
      gcTime: 10 * 60 * 1000,   // 10 minutes (formerly cacheTime)
      retry: 3,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
};
```

---

## Accessibility Guidelines

### Key Requirements

1. **Keyboard Navigation**: All interactive elements focusable and operable
2. **Screen Reader Support**: Proper ARIA labels and live regions
3. **Color Contrast**: WCAG AA compliance (4.5:1 for text)
4. **Focus Management**: Visible focus indicators, proper focus trapping in modals
5. **Form Accessibility**: Associated labels, error announcements

### Implementation Example

```typescript
// Accessible form field
<FormField
  control={form.control}
  name="email"
  render={({ field, fieldState }) => (
    <FormItem>
      <FormLabel htmlFor="email">Email</FormLabel>
      <FormControl>
        <Input
          id="email"
          type="email"
          aria-invalid={!!fieldState.error}
          aria-describedby={fieldState.error ? 'email-error' : undefined}
          {...field}
        />
      </FormControl>
      {fieldState.error && (
        <FormMessage id="email-error" role="alert">
          {fieldState.error.message}
        </FormMessage>
      )}
    </FormItem>
  )}
/>
```

---

## Testing Strategy

### Testing Layers

| Layer | Tool | Coverage Target |
|-------|------|-----------------|
| Unit Tests | Vitest | Components, hooks, utilities |
| Integration Tests | Testing Library | Feature flows, API integration |
| E2E Tests | Playwright | Critical user journeys |
| Visual Tests | Chromatic | Component appearance |

### Test File Structure

```
src/
├── components/
│   └── features/
│       └── cv/
│           ├── CVUploader.tsx
│           └── CVUploader.test.tsx
├── hooks/
│   ├── useCVUpload.ts
│   └── useCVUpload.test.ts
└── __tests__/
    ├── integration/
    │   └── cv-upload-flow.test.tsx
    └── e2e/
        └── cv-analysis.spec.ts
```

---

## Environment Configuration

```env
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Auth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key

# OAuth Providers
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=

# Feature Flags
NEXT_PUBLIC_ENABLE_AI_MATCHING=true
NEXT_PUBLIC_ENABLE_JD_GENERATOR=true
```

---

## Deployment Considerations

### Build Optimization

```javascript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['cdn.example.com'],
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    optimizeCss: true,
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
};

module.exports = nextConfig;
```

### Recommended Hosting

- **Vercel**: Optimal for Next.js with edge functions
- **AWS Amplify**: Alternative with AWS integration
- **Docker**: For self-hosted deployments

---

## Summary

This architecture provides a scalable, maintainable foundation for the AI-powered CV Review application with:

- Clear separation of concerns through route groups and component organization
- Type-safe development with TypeScript and Zod validation
- Efficient state management combining Zustand for client state and TanStack Query for server state
- Consistent API integration patterns with proper error handling
- Accessibility-first component design
- Performance optimization through code splitting and caching
- Comprehensive testing strategy

The structure supports both job seeker and employer user types with dedicated route groups and layouts, while sharing common UI components and utilities.
