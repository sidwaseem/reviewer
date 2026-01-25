import { prisma } from '@/lib/prisma';
import { CacheResult, isCacheValid } from './cache-utils';

interface CachedSkillsData {
  analysisId: string;
  skills: {
    id: string;
    name: string;
    category: string | null;
    level: string;
    yearsOfExperience: number | null;
    confidence: number | null;
    context: string | null;
    isPrimary: boolean;
  }[];
  extractedSkills: any; // Full AI extraction result
  summary: string | null;
  processedAt: Date;
}

/**
 * Skills Extraction Cache Service
 * Prevents re-extraction of skills from already processed CVs
 */
export class SkillsCacheService {
  /**
   * Get cached skills extraction for a CV
   */
  async get(cvId: string): Promise<CacheResult<CachedSkillsData>> {
    // Check for existing SKILL_ASSESSMENT analysis
    const existingAnalysis = await prisma.analysis.findFirst({
      where: {
        cvId,
        type: 'SKILL_ASSESSMENT',
        isLatest: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!existingAnalysis) {
      return {
        hit: false,
        data: null,
        cacheKey: `skills:${cvId}`,
      };
    }

    // Verify cache is still valid (CV hasn't been updated since)
    const cv = await prisma.cV.findUnique({
      where: { id: cvId },
      select: { updatedAt: true, processedAt: true },
    });

    if (cv) {
      const cvLastModified = cv.processedAt || cv.updatedAt;
      if (!isCacheValid(existingAnalysis.createdAt, cvLastModified, 365)) {
        // Mark old analysis as not latest
        await prisma.analysis.update({
          where: { id: existingAnalysis.id },
          data: { isLatest: false },
        });
        return {
          hit: false,
          data: null,
          cacheKey: `skills:${cvId}`,
        };
      }
    }

    // Get skills from CVSkill table
    const cvSkills = await prisma.cVSkill.findMany({
      where: { cvId },
      include: { skill: true },
      orderBy: [{ confidence: 'desc' }, { yearsOfExperience: 'desc' }],
    });

    return {
      hit: true,
      data: {
        analysisId: existingAnalysis.id,
        skills: cvSkills.map((cs) => ({
          id: cs.skill.id,
          name: cs.skill.name,
          category: cs.skill.category,
          level: cs.level,
          yearsOfExperience: cs.yearsOfExperience,
          confidence: cs.confidence,
          context: cs.context,
          isPrimary: cs.isVerified,
        })),
        extractedSkills: JSON.parse(existingAnalysis.findings),
        summary: existingAnalysis.summary,
        processedAt: existingAnalysis.createdAt,
      },
      cacheKey: `skills:${cvId}`,
      cachedAt: existingAnalysis.createdAt,
    };
  }

  /**
   * Get skills using SQL query only (no AI needed)
   */
  async getSkillsFromDB(cvId: string) {
    return prisma.cVSkill.findMany({
      where: { cvId },
      include: { skill: true },
      orderBy: [
        { isVerified: 'desc' },
        { confidence: 'desc' },
        { yearsOfExperience: 'desc' },
      ],
    });
  }

  /**
   * Get skill gap analysis vs a job (SQL-based)
   */
  async getSkillGaps(cvId: string, jobId: string) {
    // Get CV skills
    const cvSkills = await prisma.cVSkill.findMany({
      where: { cvId },
      select: { skillId: true, level: true, yearsOfExperience: true },
    });
    const cvSkillIds = new Set(cvSkills.map((s) => s.skillId));

    // Get job required skills
    const jobSkills = await prisma.jobSkill.findMany({
      where: { jobId },
      include: { skill: true },
      orderBy: { priority: 'desc' },
    });

    // Calculate gaps
    const gaps = jobSkills
      .filter((js) => !cvSkillIds.has(js.skillId))
      .map((js) => ({
        skill: js.skill.name,
        category: js.skill.category,
        isRequired: js.isRequired,
        minimumLevel: js.minimumLevel,
        yearsRequired: js.yearsRequired,
      }));

    const matches = jobSkills
      .filter((js) => cvSkillIds.has(js.skillId))
      .map((js) => {
        const cvSkill = cvSkills.find((cs) => cs.skillId === js.skillId);
        return {
          skill: js.skill.name,
          required: js.isRequired,
          cvLevel: cvSkill?.level,
          yearsHave: cvSkill?.yearsOfExperience,
          yearsRequired: js.yearsRequired,
        };
      });

    return { gaps, matches, totalRequired: jobSkills.length };
  }

  /**
   * Invalidate skills cache for a CV
   */
  async invalidate(cvId: string): Promise<void> {
    await prisma.analysis.updateMany({
      where: { cvId, type: 'SKILL_ASSESSMENT' },
      data: { isLatest: false },
    });
  }
}

// Singleton instance
export const skillsCacheService = new SkillsCacheService();
