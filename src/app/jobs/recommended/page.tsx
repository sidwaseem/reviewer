import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { aiServiceClient } from "@/lib/ai-service/client";
import JobCard from "@/components/jobs/JobCard";
import { redirect } from "next/navigation";
import Link from "next/link";
import { FileText, AlertCircle } from "lucide-react";

export const metadata = {
  title: "Recommended Jobs - Reviewer",
  description: "Jobs matched to your CV profile.",
};

export default async function RecommendedJobsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = (session.user as any).id;

  // Get primary CV
  const cv = await prisma.cV.findFirst({
    where: { userId: userId, isPrimary: true },
    orderBy: { createdAt: "desc" },
  });

  if (!cv) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900 mb-4">
              <FileText className="h-6 w-6 text-blue-600 dark:text-blue-300" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              No CV Found
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Please upload and set a primary CV to get personalized job
              recommendations.
            </p>
            <Link
              href="/cv/upload"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              Upload CV
            </Link>
          </div>
        </div>
      </div>
    );
  }

  let recommendedJobs: any[] = [];
  let error = null;

  try {
    // Get matches from AI service
    const matchResponse = await aiServiceClient.matchJobs(cv.id, 10);
    const matches = matchResponse.matches;

    if (matches.length > 0) {
      const jobIds = matches.map((m) => m.job_id);

      // Fetch full job details
      const jobs = await prisma.job.findMany({
        where: {
          id: { in: jobIds },
          status: "PUBLISHED",
        },
        include: {
          company: true,
          skills: { include: { skill: true } },
        },
      });

      // Merge score and sort
      recommendedJobs = jobs
        .map((job) => {
          const match = matches.find((m) => m.job_id === job.id);
          return {
            ...job,
            matchScore: match ? Math.round(match.match_score * 100) : 0,
            matchReasons: match?.match_reasons || [],
          };
        })
        .sort((a, b) => b.matchScore - a.matchScore);
    }
  } catch (e) {
    console.error("Failed to get recommendations:", e);
    error =
      "Unable to fetch recommendations at this time. Please try again later.";
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-12">
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Recommended Jobs
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-300">
            Based on your CV:{" "}
            <span className="font-semibold">{cv.title || cv.fileName}</span>
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error ? (
          <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                  Error
                </h3>
                <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                  <p>{error}</p>
                </div>
              </div>
            </div>
          </div>
        ) : recommendedJobs.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recommendedJobs.map((job) => (
              <div key={job.id} className="relative">
                {job.matchScore > 0 && (
                  <div className="absolute -top-3 right-4 z-10 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-100 text-xs font-bold px-2 py-1 rounded-full border border-green-200 dark:border-green-700 shadow-sm">
                    {job.matchScore}% Match
                  </div>
                )}
                <JobCard job={job} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              No recommendations found yet
            </h3>
            <p className="mt-1 text-gray-500 dark:text-gray-400">
              We couldn't find any specific matches for your profile right now.
              Try updating your CV or browsing all jobs.
            </p>
            <div className="mt-6">
              <Link
                href="/jobs"
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                Browse All Jobs
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
