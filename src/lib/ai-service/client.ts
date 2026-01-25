/**
 * Client for the Python AI Service
 * Handles communication with the FastAPI backend for CV analysis, job matching, etc.
 */

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8001";

export interface AIServiceError {
  detail: string;
  status: number;
}

export interface CVAnalysisResponse {
  cv_id: string;
  summary: string | null;
  personal_info: {
    name: string | null;
    email: string | null;
    phone: string | null;
    location: string | null;
    linkedin: string | null;
    github: string | null;
    portfolio: string | null;
  } | null;
  professional_info: {
    work_experience: Array<{
      company: string;
      role: string;
      duration: string;
      start_date: string | null;
      end_date: string | null;
      achievements: string[];
      technologies: string[];
    }>;
    education: Array<{
      institution: string;
      degree: string;
      field: string | null;
      year: string | null;
      gpa: string | null;
    }>;
    projects: any[];
    certifications: string[];
  } | null;
  skills: {
    technical: string[];
    soft: string[];
    languages: string[];
    tools: string[];
  } | null;
  ats_score: number | null;
  ats_breakdown: {
    keyword_score: number;
    format_score: number;
    completeness_score: number;
    experience_score: number;
    skills_score: number;
  } | null;
  ats_suggestions: string[];
  status: string;
  created_at: string;
}

export interface JobMatchResponse {
  job_id: string;
  job_title: string;
  company: string;
  location: string | null;
  match_score: number;
  skill_score: number | null;
  experience_score: number | null;
  education_score: number | null;
  match_breakdown: Record<string, number>;
  match_reasons: string[];
  strengths: string[];
  gaps: string[];
}

export interface JobMatchListResponse {
  cv_id: string;
  matches: JobMatchResponse[];
  total_matches: number;
}

export interface RecommendationResponse {
  id: string;
  recommendation_type: string;
  title: string;
  content: string;
  priority: number;
  metadata: Record<string, any> | null;
  created_at: string;
}

export interface RecommendationListResponse {
  cv_id: string;
  recommendations: RecommendationResponse[];
  total_recommendations: number;
}

class AIServiceClient {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string = AI_SERVICE_URL, timeout: number = 120000) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: "Unknown error" }));
        throw {
          detail: error.detail || `HTTP ${response.status}`,
          status: response.status,
        } as AIServiceError;
      }

      return response.json();
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === "AbortError") {
        throw { detail: "Request timeout", status: 408 } as AIServiceError;
      }
      throw error;
    }
  }

  /**
   * Check if the AI service is healthy
   */
  async healthCheck(): Promise<{ status: string; service: string; version: string }> {
    return this.request("/health");
  }

  /**
   * Analyze a CV that exists in the database
   */
  async analyzeCV(cvId: string): Promise<CVAnalysisResponse> {
    return this.request(`/api/cv/analyze/${cvId}`, {
      method: "POST",
    });
  }

  /**
   * Get existing CV analysis from the database
   */
  async getCVAnalysis(cvId: string): Promise<CVAnalysisResponse> {
    return this.request(`/api/cv/analysis/${cvId}`);
  }

  /**
   * Match a CV against available jobs
   */
  async matchJobs(cvId: string, topN: number = 10): Promise<JobMatchListResponse> {
    return this.request(`/api/cv/match/${cvId}?top_n=${topN}`, {
      method: "POST",
    });
  }

  /**
   * Generate career recommendations for a CV
   */
  async getRecommendations(cvId: string): Promise<RecommendationListResponse> {
    return this.request(`/api/cv/recommendations/${cvId}`, {
      method: "POST",
    });
  }

  /**
   * List jobs with pagination
   */
  async listJobs(
    page: number = 1,
    pageSize: number = 20,
    status: string = "PUBLISHED"
  ): Promise<{
    jobs: any[];
    total: number;
    page: number;
    page_size: number;
  }> {
    return this.request(
      `/api/jobs/list?page=${page}&page_size=${pageSize}&status=${status}`
    );
  }

  /**
   * Get a single job by ID
   */
  async getJob(jobId: string): Promise<any> {
    return this.request(`/api/jobs/${jobId}`);
  }

  /**
   * Search jobs by query
   */
  async searchJobs(
    query: string,
    page: number = 1,
    pageSize: number = 20
  ): Promise<{
    jobs: any[];
    total: number;
    page: number;
    page_size: number;
  }> {
    return this.request(
      `/api/jobs/search/?q=${encodeURIComponent(query)}&page=${page}&page_size=${pageSize}`
    );
  }
}

// Export singleton instance
export const aiServiceClient = new AIServiceClient();

// Export class for custom instances
export { AIServiceClient };
