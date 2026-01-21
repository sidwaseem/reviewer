/**
 * Job Types - Type definitions for job-related data structures
 */

/**
 * Job description input for generation
 */
export interface JobRequirementsInput {
  title: string;
  department?: string;
  level: JobLevel;
  requiredSkills: string[];
  preferredSkills?: string[];
  responsibilities: string[];
  qualifications: string[];
  experienceYears?: ExperienceRange;
  education?: string;
  salary?: SalaryRange;
  location: string;
  remote?: RemotePolicy;
  benefits?: string[];
  industry?: string;
  teamSize?: number;
  reportingTo?: string;
}

export type JobLevel = 'entry' | 'mid' | 'senior' | 'lead' | 'executive';

export type RemotePolicy = 'onsite' | 'hybrid' | 'remote';

export interface ExperienceRange {
  min: number;
  max?: number;
}

export interface SalaryRange {
  min: number;
  max: number;
  currency: string;
  period?: 'hourly' | 'monthly' | 'yearly';
}

/**
 * Company context for job descriptions
 */
export interface CompanyContext {
  name: string;
  description?: string;
  industry?: string;
  size?: CompanySize;
  culture?: string[];
  values?: string[];
  website?: string;
  founded?: number;
  headquarters?: string;
  socialLinks?: SocialLinks;
}

export type CompanySize =
  | '1-10'
  | '11-50'
  | '51-200'
  | '201-500'
  | '501-1000'
  | '1001-5000'
  | '5001+';

export interface SocialLinks {
  linkedin?: string;
  twitter?: string;
  facebook?: string;
  instagram?: string;
  glassdoor?: string;
}

/**
 * Generated job description
 */
export interface GeneratedJobDescription {
  title: string;
  subtitle?: string;
  overview: string;
  aboutRole: AboutRole;
  responsibilities: ResponsibilityCategory[];
  requirements: JobRequirements;
  whatWeOffer: WhatWeOffer;
  workEnvironment: WorkEnvironment;
  applicationProcess: ApplicationProcess;
  equalOpportunity: string;
  accommodations: string;
  seoKeywords: string[];
  inclusivityScore: InclusivityScore;
  formattedPosting: string;
}

export interface AboutRole {
  summary: string;
  impact: string;
  teamStructure: string;
}

export interface ResponsibilityCategory {
  category: string;
  items: string[];
}

export interface JobRequirements {
  required: RequirementCategory[];
  preferred: RequirementCategory[];
  bonusPoints: string[];
}

export interface RequirementCategory {
  category: string;
  items: string[];
}

export interface WhatWeOffer {
  compensation: CompensationDetails;
  benefits: string[];
  perks: string[];
  growth: string[];
}

export interface CompensationDetails {
  salary?: string;
  equity?: string;
  bonus?: string;
}

export interface WorkEnvironment {
  location: string;
  schedule: string;
  travel?: string;
  teamCulture: string;
}

export interface ApplicationProcess {
  steps: string[];
  timeline?: string;
  contact?: string;
}

export interface InclusivityScore {
  score: number;
  strengths: string[];
  improvements: string[];
}

/**
 * Job listing for matching
 */
export interface JobListing {
  id: string;
  title: string;
  company: string;
  description: string;
  requirements: string[];
  preferredQualifications?: string[];
  location: string;
  remote?: RemotePolicy;
  salary?: SalaryRange;
  experienceLevel?: JobLevel;
  industry?: string;
  postedDate?: Date;
  closingDate?: Date;
  applicationUrl?: string;
  source?: string;
}

/**
 * Job match result
 */
export interface JobMatch {
  jobId: string;
  matchScore: number;
  matchLevel: MatchLevel;
  summary: string;
  breakdown: MatchBreakdown;
  recommendation: MatchRecommendation;
  interviewPrep?: InterviewPrep;
  improvementPlan?: ImprovementPlan;
}

export type MatchLevel = 'exceptional' | 'strong' | 'good' | 'moderate' | 'weak' | 'poor';

export interface MatchBreakdown {
  skillsMatch: SkillsMatchDetails;
  experienceMatch: ExperienceMatchDetails;
  educationMatch: EducationMatchDetails;
  locationMatch?: LocationMatchDetails;
  cultureMatch?: CultureMatchDetails;
}

export interface SkillsMatchDetails {
  score: number;
  matched: MatchedSkill[];
  missing: MissingSkill[];
  transferable: TransferableSkill[];
}

export interface MatchedSkill {
  skill: string;
  required: boolean;
  candidateLevel: string;
  requiredLevel: string;
  gap?: string;
}

export interface MissingSkill {
  skill: string;
  importance: 'required' | 'preferred' | 'nice_to_have';
  impact: string;
  canLearn: boolean;
}

export interface TransferableSkill {
  candidateSkill: string;
  matchesRequirement: string;
  transferability: 'high' | 'medium' | 'low';
}

export interface ExperienceMatchDetails {
  score: number;
  yearsRequired?: string;
  yearsCandidate?: string;
  relevantExperience: RelevantExperience[];
  industryMatch?: IndustryMatchInfo;
}

export interface RelevantExperience {
  role: string;
  relevance: 'high' | 'medium' | 'low';
  matchingResponsibilities: string[];
  gaps: string[];
}

export interface IndustryMatchInfo {
  match: 'exact' | 'related' | 'different';
  details: string;
}

export interface EducationMatchDetails {
  score: number;
  meetsRequirements: boolean;
  details: string;
}

export interface LocationMatchDetails {
  score: number;
  compatible: boolean;
  details: string;
}

export interface CultureMatchDetails {
  score: number;
  indicators: string[];
  concerns: string[];
}

export interface MatchRecommendation {
  shouldApply: boolean;
  confidence: 'high' | 'medium' | 'low';
  reasoning: string;
  applicationStrategy?: string;
}

export interface InterviewPrep {
  likelyQuestions: InterviewQuestion[];
  areasToHighlight: string[];
  potentialConcerns: PotentialConcern[];
}

export interface InterviewQuestion {
  question: string;
  why: string;
  howToAnswer: string;
}

export interface PotentialConcern {
  concern: string;
  howToAddress: string;
}

export interface ImprovementPlan {
  quickWins: string[];
  mediumTerm: string[];
  longTerm: string[];
}

/**
 * Batch job matching result
 */
export interface BatchJobMatchResult {
  matches: QuickJobMatch[];
  bestMatch: BestMatchInfo;
  overallRecommendation: string;
}

export interface QuickJobMatch {
  jobId: string;
  jobTitle: string;
  matchScore: number;
  matchLevel: MatchLevel;
  topReasons: string[];
  topConcerns: string[];
  quickAssessment: string;
}

export interface BestMatchInfo {
  jobId: string;
  reasoning: string;
}

/**
 * Job search filters
 */
export interface JobSearchFilters {
  keywords?: string[];
  location?: string;
  remote?: RemotePolicy[];
  salary?: {
    min?: number;
    max?: number;
  };
  experienceLevel?: JobLevel[];
  industry?: string[];
  companySize?: CompanySize[];
  postedWithin?: number; // days
}

/**
 * Job application tracking
 */
export interface JobApplication {
  id: string;
  jobId: string;
  cvId: string;
  status: ApplicationStatus;
  appliedDate: Date;
  lastUpdated: Date;
  notes?: string;
  matchScore?: number;
  interviews?: Interview[];
  offers?: JobOffer[];
}

export type ApplicationStatus =
  | 'saved'
  | 'applied'
  | 'screening'
  | 'interviewing'
  | 'offer'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export interface Interview {
  id: string;
  date: Date;
  type: InterviewType;
  interviewer?: string;
  notes?: string;
  outcome?: 'passed' | 'failed' | 'pending';
}

export type InterviewType =
  | 'phone-screen'
  | 'technical'
  | 'behavioral'
  | 'panel'
  | 'final'
  | 'other';

export interface JobOffer {
  id: string;
  date: Date;
  salary: SalaryRange;
  benefits?: string[];
  startDate?: Date;
  deadline?: Date;
  status: 'pending' | 'accepted' | 'declined' | 'negotiating';
}
