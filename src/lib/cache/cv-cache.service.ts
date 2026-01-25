import { prisma } from '@/lib/prisma';
import { computeTextHash, CacheResult } from './cache-utils';

const MIN_CACHE_SCORE = 50; // Only cache CVs with analysis score above this threshold

interface CachedCVData {
  id: string;
  rawText: string | null;
  parsedData: any;
  skills: any[];
  experiences: any[];
  educations: any[];
  certifications: any[];
  processedAt: Date | null;
  analysisScore: number | null;
}

/**
 * CV Parsing Cache Service
 * Prevents re-parsing of identical CV content
 * Only caches CVs that have been analyzed with score > 50
 */
export class CVCacheService {
  /**
   * Check if CV has a valid analysis with score above threshold
   */
  private async hasQualityAnalysis(cvId: string): Promise<{ valid: boolean; score: number | null }> {
    const analysis = await prisma.analysis.findFirst({
      where: {
        cvId,
        type: 'OVERALL_SCORE',
        isLatest: true,
        score: { gte: MIN_CACHE_SCORE },
      },
      select: { score: true },
    });

    return {
      valid: analysis !== null,
      score: analysis?.score ?? null,
    };
  }

  /**
   * Check if CV with identical content already exists and is parsed
   * Only returns cache hit if CV has analysis with score > 50
   */
  async getByContentHash(contentHash: string, userId: string): Promise<CacheResult<CachedCVData>> {
    try {
      const existingCV = await prisma.cV.findFirst({
        where: {
          contentHash,
          userId,
          status: { in: ['PARSED', 'ANALYZED'] },
          parsedData: { not: null },
        } as any,
        include: {
          skills: { include: { skill: true } },
          experiences: true,
          educations: true,
          certifications: true,
        },
        orderBy: { processedAt: 'desc' },
      });

      if (existingCV && existingCV.parsedData) {
        // Check if CV has quality analysis (score > 50)
        const { valid, score } = await this.hasQualityAnalysis(existingCV.id);

        if (!valid) {
          console.log(`[CV Cache] CV ${existingCV.id} found but analysis score < ${MIN_CACHE_SCORE} or missing`);
          return {
            hit: false,
            data: null,
            cacheKey: `parsing:${contentHash}`,
          };
        }

        console.log(`[CV Cache] Cache HIT - CV: ${existingCV.id}, Score: ${score}`);
        return {
          hit: true,
          data: {
            id: existingCV.id,
            rawText: existingCV.rawText,
            parsedData: JSON.parse(existingCV.parsedData),
            skills: existingCV.skills,
            experiences: existingCV.experiences,
            educations: existingCV.educations,
            certifications: existingCV.certifications,
            processedAt: existingCV.processedAt,
            analysisScore: score,
          },
          cacheKey: `parsing:${contentHash}`,
          cachedAt: existingCV.processedAt || existingCV.createdAt,
        };
      }
    } catch (error: any) {
      if (error.message?.includes('Unknown argument') || error.message?.includes('contentHash')) {
        console.log('[CV Cache] contentHash field not available yet. Run migration to enable.');
      } else {
        console.error('[CV Cache] Error checking content hash:', error.message);
      }
    }

    return {
      hit: false,
      data: null,
      cacheKey: `parsing:${contentHash}`,
    };
  }

  /**
   * Check if CV was already parsed (by CV ID)
   * Only returns cache hit if CV has analysis with score > 50
   */
  async getById(cvId: string): Promise<CacheResult<CachedCVData>> {
    const cv = await prisma.cV.findUnique({
      where: { id: cvId },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
        educations: true,
        certifications: true,
      },
    });

    if (cv && cv.parsedData && ['PARSED', 'ANALYZED'].includes(cv.status)) {
      // Check if CV has quality analysis (score > 50)
      const { valid, score } = await this.hasQualityAnalysis(cv.id);

      if (!valid) {
        console.log(`[CV Cache] CV ${cv.id} found but analysis score < ${MIN_CACHE_SCORE} or missing`);
        return {
          hit: false,
          data: null,
          cacheKey: `parsing:${cvId}`,
        };
      }

      return {
        hit: true,
        data: {
          id: cv.id,
          rawText: cv.rawText,
          parsedData: JSON.parse(cv.parsedData),
          skills: cv.skills,
          experiences: cv.experiences,
          educations: cv.educations,
          certifications: cv.certifications,
          processedAt: cv.processedAt,
          analysisScore: score,
        },
        cacheKey: `parsing:${cvId}`,
        cachedAt: cv.processedAt || cv.createdAt,
      };
    }

    return {
      hit: false,
      data: null,
      cacheKey: `parsing:${cvId}`,
    };
  }

  /**
   * Check if identical CV text was already parsed for this user
   * Only returns cache hit if CV has analysis with score > 50
   */
  async getByTextHash(text: string, userId: string): Promise<CacheResult<CachedCVData>> {
    const textHash = computeTextHash(text);

    // Get user's parsed CVs that have been analyzed
    const userCVs = await prisma.cV.findMany({
      where: {
        userId,
        status: { in: ['PARSED', 'ANALYZED'] },
        parsedData: { not: null },
        rawText: { not: null },
      },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
        educations: true,
        certifications: true,
      },
      orderBy: { processedAt: 'desc' },
      take: 10,
    });

    // Compare text hash to find duplicate
    for (const cv of userCVs) {
      if (cv.rawText) {
        const existingHash = computeTextHash(cv.rawText);
        if (existingHash === textHash) {
          // Check if CV has quality analysis (score > 50)
          const { valid, score } = await this.hasQualityAnalysis(cv.id);

          if (!valid) {
            console.log(`[CV Cache] CV ${cv.id} text match but analysis score < ${MIN_CACHE_SCORE} or missing`);
            continue; // Check next CV
          }

          console.log(`[CV Cache] Text hash match - CV: ${cv.id}, Score: ${score}`);
          return {
            hit: true,
            data: {
              id: cv.id,
              rawText: cv.rawText,
              parsedData: JSON.parse(cv.parsedData!),
              skills: cv.skills,
              experiences: cv.experiences,
              educations: cv.educations,
              certifications: cv.certifications,
              processedAt: cv.processedAt,
              analysisScore: score,
            },
            cacheKey: `parsing:text:${textHash}`,
            cachedAt: cv.processedAt || cv.createdAt,
          };
        }
      }
    }

    return {
      hit: false,
      data: null,
      cacheKey: `parsing:text:${textHash}`,
    };
  }

  /**
   * Invalidate cache for a specific CV (when user requests re-parse)
   */
  async invalidate(cvId: string): Promise<void> {
    try {
      await prisma.cV.update({
        where: { id: cvId },
        data: {
          status: 'UPLOADED',
          parsedData: null,
          processedAt: null,
        } as any,
      });
    } catch (error) {
      console.error('[CV Cache] Error invalidating cache:', error);
    }
  }
}

// Singleton instance
export const cvCacheService = new CVCacheService();
