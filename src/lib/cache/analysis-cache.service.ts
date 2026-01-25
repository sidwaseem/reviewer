import { prisma } from '@/lib/prisma';
import { CacheResult, isCacheValid } from './cache-utils';

interface CachedAnalysisData {
  id: string;
  type: string;
  score: number | null;
  grade: string | null;
  summary: string | null;
  findings: any;
  recommendations: string[];
  confidence: number | null;
  processedAt: Date;
}

/**
 * CV Analysis Cache Service
 * Prevents re-analysis of CVs that have already been analyzed
 */
export class AnalysisCacheService {
  /**
   * Get cached analysis for a CV
   */
  async get(
    cvId: string,
    analysisType: string = 'OVERALL_SCORE'
  ): Promise<CacheResult<CachedAnalysisData>> {
    const existingAnalysis = await prisma.analysis.findFirst({
      where: {
        cvId,
        type: analysisType,
        isLatest: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!existingAnalysis) {
      return {
        hit: false,
        data: null,
        cacheKey: `analysis:${cvId}:${analysisType}`,
      };
    }

    // Verify cache validity
    const cv = await prisma.cV.findUnique({
      where: { id: cvId },
      select: { updatedAt: true, processedAt: true },
    });

    if (cv) {
      const cvLastModified = cv.processedAt || cv.updatedAt;
      // Analysis cache valid for 30 days unless CV is re-parsed
      if (!isCacheValid(existingAnalysis.createdAt, cvLastModified, 30)) {
        await prisma.analysis.update({
          where: { id: existingAnalysis.id },
          data: { isLatest: false },
        });
        return {
          hit: false,
          data: null,
          cacheKey: `analysis:${cvId}:${analysisType}`,
        };
      }
    }

    return {
      hit: true,
      data: {
        id: existingAnalysis.id,
        type: existingAnalysis.type,
        score: existingAnalysis.score,
        grade: existingAnalysis.grade,
        summary: existingAnalysis.summary,
        findings: JSON.parse(existingAnalysis.findings),
        recommendations: existingAnalysis.recommendations
          ? JSON.parse(existingAnalysis.recommendations)
          : [],
        confidence: existingAnalysis.confidence,
        processedAt: existingAnalysis.createdAt,
      },
      cacheKey: `analysis:${cvId}:${analysisType}`,
      cachedAt: existingAnalysis.createdAt,
    };
  }

  /**
   * Get all cached analyses for a CV
   */
  async getAllForCV(cvId: string): Promise<CachedAnalysisData[]> {
    const analyses = await prisma.analysis.findMany({
      where: {
        cvId,
        isLatest: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return analyses.map((a) => ({
      id: a.id,
      type: a.type,
      score: a.score,
      grade: a.grade,
      summary: a.summary,
      findings: JSON.parse(a.findings),
      recommendations: a.recommendations ? JSON.parse(a.recommendations) : [],
      confidence: a.confidence,
      processedAt: a.createdAt,
    }));
  }

  /**
   * Get dashboard metrics from cached data (SQL-based, no AI)
   */
  async getDashboardMetrics(cvId: string) {
    const [overallAnalysis, skillAnalysis, cvData] = await Promise.all([
      prisma.analysis.findFirst({
        where: { cvId, type: 'OVERALL_SCORE', isLatest: true },
      }),
      prisma.analysis.findFirst({
        where: { cvId, type: 'SKILL_ASSESSMENT', isLatest: true },
      }),
      prisma.cV.findUnique({
        where: { id: cvId },
        include: {
          skills: { include: { skill: true } },
          experiences: true,
          educations: true,
          jobMatches: {
            orderBy: { overallScore: 'desc' },
            take: 5,
            include: { job: { select: { id: true, title: true, company: true } } },
          },
        },
      }),
    ]);

    return {
      overallScore: overallAnalysis?.score || null,
      grade: overallAnalysis?.grade || null,
      summary: overallAnalysis?.summary || null,
      skillCount: cvData?.skills.length || 0,
      experienceCount: cvData?.experiences.length || 0,
      educationCount: cvData?.educations.length || 0,
      topMatches: cvData?.jobMatches || [],
      lastAnalyzedAt: overallAnalysis?.createdAt || null,
    };
  }

  /**
   * Get improvement recommendations from cached analysis (SQL-based)
   */
  async getRecommendations(cvId: string): Promise<string[]> {
    const analyses = await prisma.analysis.findMany({
      where: {
        cvId,
        isLatest: true,
        recommendations: { not: null },
      },
      select: { recommendations: true, type: true },
    });

    const allRecommendations: string[] = [];
    for (const analysis of analyses) {
      if (analysis.recommendations) {
        const recs = JSON.parse(analysis.recommendations);
        if (Array.isArray(recs)) {
          allRecommendations.push(...recs);
        }
      }
    }

    return [...new Set(allRecommendations)]; // Deduplicate
  }

  /**
   * Invalidate analysis cache
   */
  async invalidate(cvId: string, type?: string): Promise<void> {
    await prisma.analysis.updateMany({
      where: {
        cvId,
        ...(type ? { type } : {}),
      },
      data: { isLatest: false },
    });
  }
}

// Singleton instance
export const analysisCacheService = new AnalysisCacheService();
