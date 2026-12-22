import { z } from "zod";

export const cvAnalysisResponseSchema = z.object({
  cv_id: z.string(),
  summary: z.string().nullable(),
  personal_info: z.object({
    name: z.string().nullable(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    location: z.string().nullable(),
    linkedin: z.string().nullable(),
    github: z.string().nullable(),
    portfolio: z.string().nullable(),
  }).nullable(),
  professional_info: z.object({
    work_experience: z.array(z.object({
      company: z.string(),
      role: z.string(),
      duration: z.string(),
      start_date: z.string().nullable(),
      end_date: z.string().nullable(),
      achievements: z.array(z.string()),
      technologies: z.array(z.string()),
    })),
    education: z.array(z.object({
      institution: z.string(),
      degree: z.string(),
      field: z.string().nullable(),
      year: z.string().nullable(),
      gpa: z.string().nullable(),
    })),
    projects: z.array(z.unknown()),
    certifications: z.array(z.string()),
  }).nullable(),
  skills: z.object({
    technical: z.array(z.string()),
    soft: z.array(z.string()),
    languages: z.array(z.string()),
    tools: z.array(z.string()),
  }).nullable(),
  ats_score: z.number().min(0).max(100).nullable(),
  ats_breakdown: z.object({
    keyword_score: z.number(),
    format_score: z.number(),
    completeness_score: z.number(),
    experience_score: z.number(),
    skills_score: z.number(),
  }).nullable(),
  ats_suggestions: z.array(z.string()),
  status: z.string(),
  created_at: z.string(),
});

export const jobMatchResponseSchema = z.object({
  job_id: z.string(),
  job_title: z.string(),
  company: z.string(),
  location: z.string().nullable(),
  match_score: z.number().min(0).max(100),
  skill_score: z.number().nullable(),
  experience_score: z.number().nullable(),
  education_score: z.number().nullable(),
  match_breakdown: z.record(z.string(), z.number()),
  match_reasons: z.array(z.string()),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
});

export const jobMatchListResponseSchema = z.object({
  cv_id: z.string(),
  matches: z.array(jobMatchResponseSchema),
  total_matches: z.number().int().min(0),
});

export type CVAnalysisResponseShape = z.infer<typeof cvAnalysisResponseSchema>;
export type JobMatchListResponseShape = z.infer<typeof jobMatchListResponseSchema>;
