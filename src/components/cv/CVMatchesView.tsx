"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Loader2,
  Briefcase,
  Star,
  ChevronRight,
  CheckCircle,
} from "lucide-react";
import { Alert } from "@/components/shared/Alert";
import { parseAPIError } from "@/lib/utils/errors";

interface CVMatchesViewProps {
  cvId: string;
  initialMatches?: any[];
}

export default function CVMatchesView({
  cvId,
  initialMatches = [],
}: CVMatchesViewProps) {
  const [matches, setMatches] = useState<any[]>(initialMatches);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const hasAutoMatched = useRef(false);

  const handleFindMatches = async (jobId?: string) => {
    setLoading(true);
    setError(null);

    try {
      // Find matches (batch or single)
      const res = await fetch("/api/jobs/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId, jobId }),
      });

      if (!res.ok) {
        throw new Error("Failed to find matches");
      }

      const result = await res.json();

      if (jobId) {
        // If single match, add/update in list
        setMatches((prev) => {
          const existing = prev.filter((m) => m.jobId !== jobId);
          return [result, ...existing];
        });
      } else {
        // Batch match returns array
        setMatches(result);
      }

      router.refresh(); // Refresh server data
    } catch (err: any) {
      setError(parseAPIError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const matchJobId = searchParams.get("matchJob");
    if (matchJobId && !hasAutoMatched.current) {
      // Check if we already have a match for this job
      const existingMatch = matches.find((m) => m.jobId === matchJobId);
      if (!existingMatch) {
        hasAutoMatched.current = true;
        handleFindMatches(matchJobId);
      }
    }
  }, [searchParams, matches]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Job Matches</h3>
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
          {matches.map((match: any) => (
            <div
              key={match.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                      <Link
                        href={`/jobs/${match.jobId}`}
                        className="hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {match.job?.title || "Unknown Job"}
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
                      {match.overallScore}% Match
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {match.job?.company?.name || "Confidential"} •{" "}
                    {match.job?.location || "Remote"}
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
                    {match.skillScore || 0}%
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Experience
                  </div>
                  <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                    {match.experienceScore || 0}%
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    Education
                  </div>
                  <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                    {match.educationScore || 0}%
                  </div>
                </div>
              </div>

              {match.strengths && (
                <div className="mt-4 bg-green-50 dark:bg-green-900/20 p-3 rounded-md">
                  <h5 className="text-xs font-bold text-green-800 dark:text-green-300 uppercase mb-2">
                    Why it's a match
                  </h5>
                  <ul className="list-disc list-inside text-sm text-green-700 dark:text-green-400 space-y-1">
                    {(() => {
                      try {
                        const strengths = JSON.parse(match.strengths);
                        return Array.isArray(strengths) ? (
                          strengths
                            .slice(0, 2)
                            .map((s, i) => <li key={i}>{s}</li>)
                        ) : (
                          <li>Strong overall profile fit</li>
                        );
                      } catch {
                        return <li>Strong profile fit</li>;
                      }
                    })()}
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
