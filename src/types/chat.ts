/**
 * TypeScript types for the chat system
 */

// Agent types
export type AgentType = 'JARVIS' | 'FRIDAY';
export type MessageRole = 'USER' | 'ASSISTANT' | 'SYSTEM';
export type ConversationStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

// Audio types
export type ChatMode = 'text' | 'audio';
export type AudioProvider = 'openai' | 'browser';

export interface AudioState {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  isPlayingResponse: boolean;
}

export interface InterviewEvaluation {
  technical_score: number;
  communication_score: number;
  authenticity_score: number;
  overall_score: number;
  recommendation: string;
  strengths: string[];
  areas_for_improvement: string[];
  key_moments: string[];
  summary: string;
}

// Message interface
export interface ChatMessage {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  metadata?: {
    intent?: string;
    confidence?: number;
    [key: string]: unknown;
  };
  rating?: number;
  feedback?: string;
  createdAt: string;
}

// Conversation interface
export interface Conversation {
  id: string;
  userId: string;
  agentType: AgentType;
  title?: string;
  status: ConversationStatus;
  messageCount: number;
  lastMessageAt?: string;
  createdAt: string;
  updatedAt?: string;
}

// Job suggestion in chat
export interface JobSuggestion {
  id: string;
  title: string;
  company?: string;
  location?: string;
  salaryRange?: string;
  isRemote: boolean;
  matchScore?: number;
  matchReasons?: string[];
}

// Candidate suggestion in chat (for Friday)
export interface CandidateSuggestion {
  id: string;
  name?: string;
  title?: string;
  skills?: string[];
  experienceYears?: number;
  matchScore?: number;
  matchReasons?: string[];
}

// User preferences
export interface ChatPreferences {
  id: string;
  userId: string;
  preferredRoles?: string[];
  preferredLocations?: string[];
  remotePreference: 'REMOTE' | 'HYBRID' | 'ONSITE' | 'ANY';
  industries?: string[];
  companySize?: string[];
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency: string;
  jobSearchStatus: 'ACTIVE' | 'PASSIVE' | 'NOT_LOOKING';
  experienceLevel?: string;
  employmentType?: string[];
  mustHaveSkills?: string[];
  niceToHaveSkills?: string[];
  dealBreakers?: string[];
  createdAt: string;
  updatedAt?: string;
}

// API Request types
export interface StartConversationRequest {
  agentType: AgentType;
  initialMessage?: string;
  title?: string;
  context?: Record<string, unknown>;
}

export interface SendMessageRequest {
  conversationId: string;
  message: string;
}

export interface FeedbackRequest {
  messageId: string;
  rating: number;
  feedback?: string;
}

export interface PreferencesUpdateRequest {
  preferredRoles?: string[];
  preferredLocations?: string[];
  remotePreference?: string;
  industries?: string[];
  companySize?: string[];
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  jobSearchStatus?: string;
  experienceLevel?: string;
  employmentType?: string[];
  mustHaveSkills?: string[];
  niceToHaveSkills?: string[];
  dealBreakers?: string[];
}

// API Response types
export interface StartConversationResponse {
  conversationId: string;
  agentType: AgentType;
  title: string;
  status: ConversationStatus;
  initialResponse?: string;
  suggestions?: string[];
  createdAt: string;
}

export interface SendMessageResponse {
  messageId: string;
  conversationId: string;
  response: string;
  suggestions?: string[];
  jobs?: JobSuggestion[];
  candidates?: CandidateSuggestion[];
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface ConversationHistoryResponse {
  conversationId: string;
  agentType: AgentType;
  title?: string;
  status: ConversationStatus;
  messages: ChatMessage[];
  totalCount: number;
}

export interface ConversationListResponse {
  conversations: Conversation[];
  totalCount: number;
  limit: number;
  offset: number;
}

// Attachment metadata for chat file uploads
export interface AttachmentMetadata {
  fileName: string;
  fileType: string;
  fileUrl?: string;
  textPreview: string;
  fileSizeBytes: number;
  uploadedAt: string;
}

// Chat state for UI
export interface ChatState {
  conversation: Conversation | null;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  suggestions: string[];
  jobs: JobSuggestion[];
  candidates: CandidateSuggestion[];
}
