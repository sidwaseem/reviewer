import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  FileText,
  Plus,
  Star,
  Globe,
  Calendar,
  ArrowLeft,
} from "lucide-react";
import CVListActions from "@/components/cv/CVListActions";

export const metadata = {
  title: "My CVs - Reviewer",
};

export default async function CVManagementPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = (session.user as any).id;

  const cvs = await prisma.cV.findMany({
    where: {
      userId,
      deletedAt: null,
    },
    orderBy: { createdAt: "desc" },
    include: {
      analyses: {
        where: { isLatest: true, type: "ATS" },
        take: 1,
      },
      _count: {
        select: {
          skills: true,
          jobMatches: true,
        },
      },
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <Link
              href="/dashboard"
              className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mr-4"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              My CVs
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your uploaded CVs, set your primary CV, and control visibility.
          </p>
        </div>

        {/* Upload Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow mb-6 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Upload a New CV
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Upload your CV to get AI-powered analysis and job matching
              </p>
            </div>
            <Link
              href="/cv/upload"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <Plus className="h-4 w-4 mr-2" />
              Upload CV
            </Link>
          </div>
        </div>

        {/* CV List */}
        {cvs.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
            <FileText className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No CVs Uploaded Yet
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              Upload your first CV to get started with AI-powered analysis and job matching.
            </p>
            <Link
              href="/cv/upload"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Upload Your First CV
            </Link>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Your CVs ({cvs.length})
              </h3>
            </div>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {cvs.map((cv: any) => {
                const latestAnalysis = cv.analyses?.[0];
                const atsScore = latestAnalysis?.score;

                return (
                  <li key={cv.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <div className="px-6 py-5">
                      <div className="flex items-center justify-between">
                        {/* CV Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center">
                            <Link
                              href={`/cv/${cv.id}`}
                              className="text-lg font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 truncate"
                            >
                              {cv.title || cv.fileName}
                            </Link>
                            {cv.isPrimary && (
                              <span className="ml-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300">
                                <Star className="h-3 w-3 mr-1 fill-current" />
                                Primary
                              </span>
                            )}
                            {cv.isPublic && (
                              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                                <Globe className="h-3 w-3 mr-1" />
                                Public
                              </span>
                            )}
                          </div>
                          <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
                            <span className="flex items-center">
                              <FileText className="h-4 w-4 mr-1.5" />
                              {cv.fileName}
                            </span>
                            <span className="flex items-center">
                              <Calendar className="h-4 w-4 mr-1.5" />
                              {new Date(cv.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        {/* Stats & Actions */}
                        <div className="flex items-center space-x-6">
                          {/* Score */}
                          <div className="text-center">
                            {atsScore !== undefined && atsScore !== null ? (
                              <>
                                <div
                                  className={`text-2xl font-bold ${
                                    atsScore >= 80
                                      ? "text-green-600 dark:text-green-400"
                                      : atsScore >= 60
                                        ? "text-yellow-600 dark:text-yellow-400"
                                        : "text-red-600 dark:text-red-400"
                                  }`}
                                >
                                  {typeof atsScore === 'number' ? atsScore.toFixed(2) : atsScore}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  ATS Score
                                </div>
                              </>
                            ) : (
                              <span className="text-sm text-gray-400 dark:text-gray-500">
                                Not analyzed
                              </span>
                            )}
                          </div>

                          {/* Skills Count */}
                          <div className="text-center hidden sm:block">
                            <div className="text-lg font-semibold text-gray-900 dark:text-white">
                              {cv._count.skills}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              Skills
                            </div>
                          </div>

                          {/* Matches Count */}
                          <div className="text-center hidden sm:block">
                            <div className="text-lg font-semibold text-gray-900 dark:text-white">
                              {cv._count.jobMatches}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              Matches
                            </div>
                          </div>

                          {/* Status Badge */}
                          <div className="hidden md:block">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                cv.status === "ANALYZED"
                                  ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                                  : cv.status === "FAILED"
                                    ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                                    : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                              }`}
                            >
                              {cv.status}
                            </span>
                          </div>

                          {/* Actions Menu */}
                          <CVListActions
                            cv={{
                              id: cv.id,
                              title: cv.title,
                              fileName: cv.fileName,
                              summary: cv.summary,
                              isPrimary: cv.isPrimary,
                              isPublic: cv.isPublic,
                            }}
                          />
                        </div>
                      </div>

                      {/* Summary (if exists) */}
                      {cv.summary && (
                        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                          {cv.summary}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
