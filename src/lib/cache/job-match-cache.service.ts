import { prisma } from '@/lib/prisma';
import { CacheResult, isCacheValid } from './cache-utils';

interface CachedMatchData {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string | null;
  overallScore: number;
  skillScore: number | null;
  experienceScore: number | null;
  educationScore: number | null;
  strengths: string[];
  gaps: string[];
  matchDetails: any;
  createdAt: Date;
}

/**
 * Job Matching Cache Service
 * Prevents re-matching of CV-Job pairs that have already been analyzed
 */
export class JobMatchCacheService {
  /**
   * Get cached match for a specific CV-Job pair
   */
  async get(cvId: string, jobId: string): Promise<CacheResult<CachedMatchData>> {
    const existingMatch = await prisma.jobMatch.findFirst({
      where: { cvId, jobId },
      include: {
        job: {
          select: { title: true, company: { select: { name: true } } },
        },
      },
    });

    if (!existingMatch) {
      return {
        hit: false,
        data: null,
        cacheKey: `match:${cvId}:${jobId}`,
      };
    }

    // Check if match is still valid (14 days TTL, or CV/Job updated)
    const [cv, job] = await Promise.all([
      prisma.cV.findUnique({ where: { id: cvId }, select: { updatedAt: true } }),
      prisma.job.findUnique({ where: { id: jobId }, select: { updatedAt: true } }),
    ]);

    const latestUpdate = new Date(
      Math.max(
        cv?.updatedAt.getTime() || 0,
        job?.updatedAt.getTime() || 0
      )
    );

    if (!isCacheValid(existingMatch.createdAt, latestUpdate, 14)) {
      // Cache expired, delete old match
      await prisma.jobMatch.delete({ where: { id: existingMatch.id } });
      return {
        hit: false,
        data: null,
        cacheKey: `match:${cvId}:${jobId}`,
      };
    }

    return {
      hit: true,
      data: {
        id: existingMatch.id,
        jobId: existingMatch.jobId,
        jobTitle: existingMatch.job.title,
        companyName: existingMatch.job.company?.name || null,
        overallScore: existingMatch.overallScore,
        skillScore: existingMatch.skillScore,
        experienceScore: existingMatch.experienceScore,
        educationScore: existingMatch.educationScore,
        strengths: existingMatch.strengths ? JSON.parse(existingMatch.strengths) : [],
        gaps: existingMatch.gaps ? JSON.parse(existingMatch.gaps) : [],
        matchDetails: existingMatch.matchDetails
          ? JSON.parse(existingMatch.matchDetails)
          : null,
        createdAt: existingMatch.createdAt,
      },
      cacheKey: `match:${cvId}:${jobId}`,
      cachedAt: existingMatch.createdAt,
    };
  }

  /**
   * Get all cached matches for a CV
   */
  async getAllForCV(cvId: string, limit: number = 20): Promise<CachedMatchData[]> {
    const matches = await prisma.jobMatch.findMany({
      where: { cvId },
      include: {
        job: {
          select: { title: true, company: { select: { name: true } } },
        },
      },
      orderBy: { overallScore: 'desc' },
      take: limit,
    });

    return matches.map((m) => ({
      id: m.id,
      jobId: m.jobId,
      jobTitle: m.job.title,
      companyName: m.job.company?.name || null,
      overallScore: m.overallScore,
      skillScore: m.skillScore,
      experienceScore: m.experienceScore,
      educationScore: m.educationScore,
      strengths: m.strengths ? JSON.parse(m.strengths) : [],
      gaps: m.gaps ? JSON.parse(m.gaps) : [],
      matchDetails: m.matchDetails ? JSON.parse(m.matchDetails) : null,
      createdAt: m.createdAt,
    }));
  }

  /**
   * Batch check for existing matches (returns job IDs that need matching)
   */
  async getUnmatchedJobIds(cvId: string, jobIds: string[]): Promise<string[]> {
    const existingMatches = await prisma.jobMatch.findMany({
      where: {
        cvId,
        jobId: { in: jobIds },
      },
      select: { jobId: true },
    });

    const matchedJobIds = new Set(existingMatches.map((m) => m.jobId));
    return jobIds.filter((id) => !matchedJobIds.has(id));
  }

  /**
   * Get job recommendations based on skill overlap (SQL-based, no AI)
   */
  async getRecommendedJobs(cvId: string, limit: number = 10) {
    // Get CV skills
    const cvSkills = await prisma.cVSkill.findMany({
      where: { cvId },
      select: { skillId: true },
    });
    const cvSkillIds = cvSkills.map((s) => s.skillId);

    if (cvSkillIds.length === 0) {
      return [];
    }

    // Find jobs with matching skills using raw query for efficiency
    const jobs = await prisma.job.findMany({
      where: {
        status: 'PUBLISHED',
        skills: {
          some: {
            skillId: { in: cvSkillIds },
          },
        },
      },
      include: {
        skills: {
          include: { skill: true },
        },
        company: { select: { name: true, logoUrl: true } },
        _count: {
          select: {
            skills: {
              where: { skillId: { in: cvSkillIds } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit * 2, // Get extra for sorting
    });

    // Calculate skill overlap score
    const jobsWithScore = jobs.map((job) => {
      const totalSkills = job.skills.length;
      const matchingSkills = job.skills.filter((js) =>
        cvSkillIds.includes(js.skillId)
      ).length;
      const overlapScore = totalSkills > 0 ? (matchingSkills / totalSkills) * 100 : 0;

      return {
        id: job.id,
        title: job.title,
        company: job.company?.name || 'Unknown',
        companyLogo: job.company?.logoUrl,
        location: job.location,
        isRemote: job.isRemote,
        matchingSkills,
        totalSkills,
        overlapScore: Math.round(overlapScore),
      };
    });

    // Sort by overlap score and return top matches
    return jobsWithScore
      .sort((a, b) => b.overlapScore - a.overlapScore)
      .slice(0, limit);
  }

  /**
   * Invalidate match cache for a CV (when CV is re-parsed)
   */
  async invalidateForCV(cvId: string): Promise<void> {
    await prisma.jobMatch.deleteMany({ where: { cvId } });
  }

  /**
   * Invalidate match cache for a Job (when job is updated)
   */
  async invalidateForJob(jobId: string): Promise<void> {
    await prisma.jobMatch.deleteMany({ where: { jobId } });
  }
}

// Singleton instance
export const jobMatchCacheService = new JobMatchCacheService();
