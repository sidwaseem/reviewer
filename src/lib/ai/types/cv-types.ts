/**
 * CV Types - Type definitions for CV/Resume data structures
 */

/**
 * Parsed CV data structure
 */
export interface ParsedCV {
  personalInfo: PersonalInfo;
  summary?: string;
  experience: WorkExperience[];
  education: Education[];
  skills: string[];
  certifications?: Certification[];
  languages?: Language[];
  projects?: Project[];
  publications?: Publication[];
  awards?: Award[];
  volunteer?: VolunteerExperience[];
  rawText: string;
  parseConfidence: number;
  metadata?: CVMetadata;
}

/**
 * Personal information section
 */
export interface PersonalInfo {
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  linkedIn?: string;
  portfolio?: string;
  github?: string;
  twitter?: string;
  website?: string;
}

/**
 * Work experience entry
 */
export interface WorkExperience {
  company: string;
  title: string;
  location?: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  description?: string;
  achievements: string[];
  technologies: string[];
  industry?: string;
  employmentType?: EmploymentType;
}

export type EmploymentType =
  | 'full-time'
  | 'part-time'
  | 'contract'
  | 'freelance'
  | 'internship'
  | 'volunteer';

/**
 * Education entry
 */
export interface Education {
  institution: string;
  degree: string;
  field: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  gpa?: string;
  honors: string[];
  courses?: string[];
  activities?: string[];
}

/**
 * Certification entry
 */
export interface Certification {
  name: string;
  issuer: string;
  date?: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
}

/**
 * Language proficiency
 */
export interface Language {
  name: string;
  proficiency: LanguageProficiency;
}

export type LanguageProficiency =
  | 'Native'
  | 'Fluent'
  | 'Professional'
  | 'Conversational'
  | 'Basic';

/**
 * Project entry
 */
export interface Project {
  name: string;
  description: string;
  technologies: string[];
  url?: string;
  date?: string;
  role?: string;
  highlights?: string[];
}

/**
 * Publication entry
 */
export interface Publication {
  title: string;
  publisher?: string;
  date?: string;
  url?: string;
  description?: string;
}

/**
 * Award entry
 */
export interface Award {
  title: string;
  issuer?: string;
  date?: string;
  description?: string;
}

/**
 * Volunteer experience
 */
export interface VolunteerExperience {
  organization: string;
  role: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  achievements?: string[];
}

/**
 * CV metadata
 */
export interface CVMetadata {
  fileType: 'pdf' | 'docx' | 'doc' | 'txt' | 'html';
  fileName?: string;
  fileSize?: number;
  pageCount?: number;
  wordCount?: number;
  uploadDate: Date;
  lastModified?: Date;
  language?: string;
}

/**
 * Extracted skills structure
 */
export interface ExtractedSkills {
  technical: TechnicalSkills;
  soft: SoftSkills;
  domain: DomainSkill[];
  certifications: SkillCertification[];
  overallAssessment: OverallSkillAssessment;
}

export interface TechnicalSkills {
  programming: TechnicalSkill[];
  frameworks: TechnicalSkill[];
  databases: TechnicalSkill[];
  cloud: TechnicalSkill[];
  devops: TechnicalSkill[];
  tools: TechnicalSkill[];
  other: TechnicalSkill[];
}

export interface TechnicalSkill {
  name: string;
  proficiency: SkillProficiency;
  yearsOfExperience?: number;
  context?: string;
  confidence: number;
  lastUsed?: string;
}

export type SkillProficiency = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface SoftSkills {
  leadership: SoftSkill[];
  communication: SoftSkill[];
  problemSolving: SoftSkill[];
  collaboration: SoftSkill[];
  other: SoftSkill[];
}

export interface SoftSkill {
  name: string;
  proficiency: SkillProficiency;
  evidence?: string;
  confidence: number;
}

export interface DomainSkill {
  name: string;
  industry: string;
  proficiency: SkillProficiency;
  evidence?: string;
  confidence: number;
}

export interface SkillCertification {
  name: string;
  relatedSkills: string[];
  level?: string;
}

export interface OverallSkillAssessment {
  experienceLevel: ExperienceLevel;
  primaryDomain: string;
  secondaryDomains: string[];
  skillGaps: string[];
  uniqueStrengths: string[];
}

export type ExperienceLevel = 'junior' | 'mid' | 'senior' | 'expert';

/**
 * CV Analysis result structure
 */
export interface CVAnalysis {
  overallScore: number;
  summary: string;
  sections: AnalysisSections;
  atsCompatibility: ATSCompatibility;
  competitiveAnalysis: CompetitiveAnalysis;
  topPriorityActions: PriorityAction[];
  exampleRewrites: RewriteExample[];
}

export interface AnalysisSections {
  formatting: SectionAnalysis;
  content: SectionAnalysis;
  experience: SectionAnalysis;
  skills: SectionAnalysis;
  education: SectionAnalysis;
  impact: SectionAnalysis;
}

export interface SectionAnalysis {
  score: number;
  feedback: string;
  strengths: string[];
  improvements: Improvement[];
}

export interface Improvement {
  issue: string;
  suggestion: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ATSCompatibility {
  score: number;
  issues: string[];
  recommendations: string[];
  keywordAnalysis: KeywordAnalysis;
}

export interface KeywordAnalysis {
  presentKeywords: string[];
  missingKeywords: string[];
  overusedKeywords: string[];
}

export interface CompetitiveAnalysis {
  marketPosition: MarketPosition;
  differentiators: string[];
  gaps: string[];
  industryFit: IndustryFit;
}

export type MarketPosition = 'below_average' | 'average' | 'above_average' | 'exceptional';

export interface IndustryFit {
  bestFit: string[];
  potentialFit: string[];
  challengingFit: string[];
}

export interface PriorityAction {
  action: string;
  impact: string;
  effort: 'low' | 'medium' | 'high';
  timeEstimate?: string;
}

export interface RewriteExample {
  section: string;
  original: string;
  improved: string;
  explanation: string;
}

/**
 * CV upload input
 */
export interface CVUploadInput {
  file?: File;
  text?: string;
  url?: string;
  metadata?: Partial<CVMetadata>;
}

/**
 * CV processing status
 */
export interface CVProcessingStatus {
  id: string;
  status: ProcessingStatus;
  stage: ProcessingStage;
  progress: number;
  startedAt: Date;
  completedAt?: Date;
  error?: string;
  results?: {
    parsed?: ParsedCV;
    skills?: ExtractedSkills;
    analysis?: CVAnalysis;
  };
}

export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type ProcessingStage =
  | 'upload'
  | 'text-extraction'
  | 'parsing'
  | 'skills-extraction'
  | 'analysis'
  | 'complete';
