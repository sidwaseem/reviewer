"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Loader2,
  Briefcase,
  Star,
  ChevronRight,
} from "lucide-react";
import { Alert } from "@/components/shared/Alert";
import { parseAPIError } from "@/lib/utils/errors";

interface NormalizedMatch {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  location: string;
  overallScore: number;
  skillScore: number;
  experienceScore: number;
  educationScore: number;
  strengths: string[];
  gaps: string[];
}

interface CVMatchesViewProps {
  cvId: string;
  initialMatches?: any[];
}

/**
 * Round a number to 2 decimal places
 */
function roundScore(value: any): number {
  const num = parseFloat(value);
  if (isNaN(num)) return 0;
  return Math.round(num * 100) / 100;
}

/**
 * Normalize match data from various API response formats
 */
function normalizeMatch(match: any, index: number): NormalizedMatch | null {
  if (!match) return null;

  try {
    // Handle different response structures
    const jobId = match.jobId || match.job_id || match.job?.id || `unknown-${index}`;
    const jobTitle = match.job?.title || match.jobTitle || match.job_title || "Unknown Position";
    const company = match.job?.company?.name || match.companyName || match.company || "Confidential";
    const location = match.job?.location || match.location || "Not specified";

    // Handle scores - could be 0-1 or 0-100 scale
    let overallScore = parseFloat(match.overallScore ?? match.match_score ?? 0);
    let skillScore = parseFloat(match.skillScore ?? match.skill_score ?? 0);
    let experienceScore = parseFloat(match.experienceScore ?? match.experience_score ?? 0);
    let educationScore = parseFloat(match.educationScore ?? match.education_score ?? 0);

    // Normalize to 0-100 scale if values are between 0-1
    if (overallScore > 0 && overallScore <= 1) overallScore *= 100;
    if (skillScore > 0 && skillScore <= 1) skillScore *= 100;
    if (experienceScore > 0 && experienceScore <= 1) experienceScore *= 100;
    if (educationScore > 0 && educationScore <= 1) educationScore *= 100;

    // Parse strengths - handle string, array, or JSON string
    let strengths: string[] = [];
    const rawStrengths = match.strengths || match.match_reasons || [];
    if (typeof rawStrengths === "string") {
      try {
        const parsed = JSON.parse(rawStrengths);
        strengths = Array.isArray(parsed) ? parsed : [rawStrengths];
      } catch {
        strengths = rawStrengths ? [rawStrengths] : [];
      }
    } else if (Array.isArray(rawStrengths)) {
      strengths = rawStrengths;
    }

    // Parse gaps
    let gaps: string[] = [];
    const rawGaps = match.gaps || [];
    if (typeof rawGaps === "string") {
      try {
        const parsed = JSON.parse(rawGaps);
        gaps = Array.isArray(parsed) ? parsed : [rawGaps];
      } catch {
        gaps = rawGaps ? [rawGaps] : [];
      }
    } else if (Array.isArray(rawGaps)) {
      gaps = rawGaps;
    }

    return {
      id: match.id || `match-${jobId}-${index}`,
      jobId,
      jobTitle,
      company,
      location,
      overallScore: roundScore(overallScore),
      skillScore: roundScore(skillScore),
      experienceScore: roundScore(experienceScore),
      educationScore: roundScore(educationScore),
      strengths,
      gaps,
    };
  } catch (err) {
    console.error("Error normalizing match:", err, match);
    return null;
  }
}

/**
 * Normalize API response to array of matches
 */
function normalizeMatches(response: any): NormalizedMatch[] {
  if (!response) return [];

  // Handle different response structures
  let rawMatches: any[] = [];

  if (Array.isArray(response)) {
    rawMatches = response;
  } else if (response.matches && Array.isArray(response.matches)) {
    rawMatches = response.matches;
  } else if (response.data && Array.isArray(response.data)) {
    rawMatches = response.data;
  } else if (typeof response === "object" && response.jobId) {
    // Single match object
    rawMatches = [response];
  }

  return rawMatches
    .map((match, index) => normalizeMatch(match, index))
    .filter((m): m is NormalizedMatch => m !== null);
}

export default function CVMatchesView({
  cvId,
  initialMatches = [],
}: CVMatchesViewProps) {
  const [matches, setMatches] = useState<NormalizedMatch[]>(() =>
    normalizeMatches(initialMatches)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const hasAutoMatched = useRef(false);

  const handleFindMatches = async (jobId?: string) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/jobs/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId, jobId }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Failed to find matches");
      }

      const normalizedMatches = normalizeMatches(result);

      if (jobId) {
        // If single match, add/update in list
        setMatches((prev) => {
          const existing = prev.filter((m) => m.jobId !== jobId);
          const newMatch = normalizedMatches.find((m) => m.jobId === jobId);
          return newMatch ? [newMatch, ...existing] : prev;
        });
      } else {
        setMatches(normalizedMatches);
      }

      router.refresh();
    } catch (err: any) {
      console.error("Match error:", err);
      setError(parseAPIError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const matchJobId = searchParams.get("matchJob");
    if (matchJobId && !hasAutoMatched.current) {
      const existingMatch = matches.find((m) => m.jobId === matchJobId);
      if (!existingMatch) {
        hasAutoMatched.current = true;
        handleFindMatches(matchJobId);
      }
    }
  }, [searchParams, matches]);

  // Re-normalize initial matches when they change
  useEffect(() => {
    if (initialMatches && initialMatches.length > 0) {
      setMatches(normalizeMatches(initialMatches));
    }
  }, [initialMatches]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
            Job Matches
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            AI-powered job recommendations based on your CV profile.
          </p>
        </div>
        <button
          onClick={() => handleFindMatches()}
          disabled={loading}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Star className="w-4 h-4 mr-2" />
              Find Best Matches
            </>
          )}
        </button>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Matching Failed"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {matches.length === 0 && !loading ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700">
          <Briefcase className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
          <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
            No matches found yet
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Click the button above to find jobs that match your profile.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {matches.map((match) => (
            <div
              key={match.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                      <Link
                        href={`/jobs/${match.jobId}`}
                        className="hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {match.jobTitle}
                      </Link>
                    </h4>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        match.overallScore >= 80
                          ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
                          : match.overallScore >= 60
                            ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300"
                            : "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300"
                      }`}
                    >
                      {match.overallScore.toFixed(2)}% Match
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {match.company} • {match.location}
                  </p>
                </div>
                <Link
                  href={`/jobs/${match.jobId}`}
                  className="text-gray-400 dark:text-gray-500 hover:text-gray-500 dark:hover:text-gray-300"
                >
                  <ChevronRight className="w-6 h-6" />
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-4 border-t border-gray-100 dark:border-gray-700 pt-4">
                <div>
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Skills
                  </div>
                  <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                    {match.skillScore.toFixed(2)}%
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Experience
                  </div>
                  <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                    {match.experienceScore.toFixed(2)}%
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Education
                  </div>
                  <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                    {match.educationScore.toFixed(2)}%
                  </div>
                </div>
              </div>

              {match.strengths.length > 0 && (
                <div className="mt-4 bg-green-50 dark:bg-green-900/20 p-3 rounded-md">
                  <h5 className="text-xs font-bold text-green-800 dark:text-green-300 uppercase mb-2">
                    Why it's a match
                  </h5>
                  <ul className="list-disc list-inside text-sm text-green-700 dark:text-green-400 space-y-1">
                    {match.strengths.slice(0, 3).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {match.gaps.length > 0 && (
                <div className="mt-3 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-md">
                  <h5 className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase mb-2">
                    Areas to improve
                  </h5>
                  <ul className="list-disc list-inside text-sm text-amber-700 dark:text-amber-400 space-y-1">
                    {match.gaps.slice(0, 2).map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
