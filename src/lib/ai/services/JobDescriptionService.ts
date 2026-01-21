import { AIService } from './ai-service';
import { AITask, AITaskType } from '../types/ai-types';

export interface JobGenerationInput {
  title: string;
  skills?: string[];
  experienceLevel?: string;
  employmentType?: string;
  location?: string;
  isRemote?: boolean;
  companyName?: string;
  industry?: string;
  keywords?: string[];
  additionalNotes?: string;
}

export class JobDescriptionService {
  private aiService: AIService;

  constructor(aiService: AIService) {
    this.aiService = aiService;
  }

  async generateJobDescription(input: JobGenerationInput) {
    // Format requirements string
    const requirements = `
      Title: ${input.title}
      Company: ${input.companyName || 'Confidential'}
      Industry: ${input.industry || 'Technology'}
      Experience Level: ${input.experienceLevel || 'Not specified'}
      Employment Type: ${input.employmentType || 'Full-time'}
      Location: ${input.location || 'Not specified'} (${input.isRemote ? 'Remote' : 'On-site'})
      Key Skills: ${input.skills?.join(', ') || 'Not specified'}
      Keywords: ${input.keywords?.join(', ') || ''}
      Additional Notes: ${input.additionalNotes || ''}
    `;

    const companyContext = input.companyName 
      ? `COMPANY CONTEXT: The job is for ${input.companyName}.` 
      : '';

    const task: AITask = {
      id: `gen-job-${Date.now()}`,
      type: 'job-description',
      complexity: 'moderate',
      priority: 'normal',
      input: {
        requirements,
        companyContext
      },
      createdAt: new Date(),
      options: {
        temperature: 0.7 // Higher creativity for writing
      }
    };

    const response = await this.aiService.executeTask(task);

    if (!response.success || !response.data) {
      throw new Error('Failed to generate job description');
    }

    return response.data;
  }
}
