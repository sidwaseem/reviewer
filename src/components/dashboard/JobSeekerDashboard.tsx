import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { FileText, Calendar, Star, Globe, MoreVertical, MessageCircle, Sparkles, Mic, DollarSign, FileEdit, Briefcase } from "lucide-react";
import CVListActions from "@/components/cv/CVListActions";

export default async function JobSeekerDashboard({ userId }: { userId: string }) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { companyId: true },
    });

    const cvs = await prisma.cV.findMany({
        where: {
            userId,
            deletedAt: null, // Only show non-deleted CVs
        },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
            analyses: {
                orderBy: { createdAt: "desc" },
                take: 1,
            },
        },
    });

    return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
            {/* CV Management Card */}
            <div className="overflow-hidden rounded-lg bg-white dark:bg-gray-800 shadow">
                <div className="px-4 py-5 sm:p-6">
                    <h3 className="text-base font-semibold leading-6 text-gray-900 dark:text-white">
                        Manage CVs
                    </h3>
                    <div className="mt-2 max-w-xl text-sm text-gray-500 dark:text-gray-400">
                        <p>Upload, edit, and manage your CVs for AI analysis and job matching.</p>
                    </div>
                    <div className="mt-5 flex gap-3">
                        <Link
                            href="/cv/upload"
                            className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                        >
                            Upload CV
                        </Link>
                        <Link
                            href="/cv"
                            className="inline-flex items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-white dark:ring-gray-600 dark:hover:bg-gray-700"
                        >
                            View All CVs
                        </Link>
                    </div>
                </div>
            </div>

            {/* Stats Card */}
            <div className="overflow-hidden rounded-lg bg-white dark:bg-gray-800 shadow">
                <div className="px-4 py-5 sm:p-6">
                    <h3 className="text-base font-semibold leading-6 text-gray-900 dark:text-white">
                        Your Stats
                    </h3>
                    <div className="mt-2 max-w-xl text-sm text-gray-500 dark:text-gray-400">
                        <p>You have analyzed {cvs.length} CVs so far.</p>
                    </div>
                </div>
            </div>

            {/* AI Assistant - JARVIS Card */}
            <div className="overflow-hidden rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 shadow border border-blue-200 dark:border-blue-800">
                <div className="px-4 py-5 sm:p-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
                            <MessageCircle className="h-5 w-5 text-white" />
                        </div>
                        <h3 className="text-base font-semibold leading-6 text-gray-900 dark:text-white">
                            Chat with JARVIS
                        </h3>
                    </div>
                    <div className="mt-2 max-w-xl text-sm text-gray-600 dark:text-gray-300">
                        <p>
                            Your AI career assistant. Get help with job search, interview prep, salary negotiation, and career advice.
                        </p>
                    </div>
                    <div className="mt-5 flex gap-3">
                        <Link
                            href="/chat"
                            className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500"
                        >
                            <MessageCircle className="mr-2 h-4 w-4" />
                            Start Chat
                        </Link>
                        <Link
                            href="/features"
                            className="inline-flex items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-white dark:ring-gray-600 dark:hover:bg-gray-700"
                        >
                            <Sparkles className="mr-2 h-4 w-4" />
                            AI Features
                        </Link>
                    </div>
                </div>
            </div>

            {/* AI Features Quick Access */}
            <div className="col-span-1 sm:col-span-2 lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
                <Link
                    href="/features/interview"
                    className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow text-center"
                >
                    <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mb-3">
                        <Mic className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">Mock Interview</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">Practice with AI</span>
                </Link>
                <Link
                    href="/features/salary"
                    className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow text-center"
                >
                    <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-3">
                        <DollarSign className="h-6 w-6 text-green-600 dark:text-green-400" />
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">Salary Insights</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">Market rates & negotiation</span>
                </Link>
                <Link
                    href="/features/cover-letter"
                    className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow text-center"
                >
                    <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mb-3">
                        <FileEdit className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">Cover Letter</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">AI-generated letters</span>
                </Link>
                <Link
                    href="/features/application"
                    className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow text-center"
                >
                    <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-3">
                        <Briefcase className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">Application Help</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">Research & prep</span>
                </Link>
            </div>

            {/* Recent CVs List */}
            <div className="col-span-1 sm:col-span-2 lg:col-span-3 bg-white dark:bg-gray-800 shadow sm:rounded-md">
                <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white">
                        Recent Analyses
                    </h3>
                </div>
                <ul
                    role="list"
                    className="divide-y divide-gray-200 dark:divide-gray-700"
                >
                    {cvs.length === 0 ? (
                        <li className="px-4 py-4 sm:px-6 text-center text-gray-500 dark:text-gray-400">
                            No CVs uploaded yet.
                        </li>
                    ) : (
                        cvs.map((cv: any) => {
                            const latestAnalysis = cv.analyses[0];
                            return (
                                <li key={cv.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                    <div className="px-4 py-4 sm:px-6">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center min-w-0 flex-1">
                                                <Link
                                                    href={`/cv/${cv.id}`}
                                                    className="truncate text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
                                                >
                                                    {cv.title || cv.fileName}
                                                </Link>
                                                {cv.isPrimary && (
                                                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300">
                                                        <Star className="h-3 w-3 mr-1" />
                                                        Primary
                                                    </span>
                                                )}
                                                {cv.isPublic && (
                                                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                                                        <Globe className="h-3 w-3 mr-1" />
                                                        Public
                                                    </span>
                                                )}
                                            </div>
                                            <div className="ml-2 flex flex-shrink-0 items-center space-x-2">
                                                <span
                                                    className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${latestAnalysis
                                                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                                                        : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                                                        }`}
                                                >
                                                    {latestAnalysis
                                                        ? `Score: ${typeof latestAnalysis.score === 'number' ? latestAnalysis.score.toFixed(2) : latestAnalysis.score}`
                                                        : "Pending"}
                                                </span>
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
                                        <div className="mt-2 sm:flex sm:justify-between">
                                            <div className="sm:flex">
                                                <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                                                    <FileText
                                                        className="mr-1.5 h-5 w-5 flex-shrink-0 text-gray-400 dark:text-gray-500"
                                                        aria-hidden="true"
                                                    />
                                                    {cv.fileName}
                                                </div>
                                            </div>
                                            <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400 sm:mt-0">
                                                <Calendar
                                                    className="mr-1.5 h-5 w-5 flex-shrink-0 text-gray-400 dark:text-gray-500"
                                                    aria-hidden="true"
                                                />
                                                <p>
                                                    Uploaded on{" "}
                                                    {new Date(cv.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            );
                        })
                    )}
                </ul>
            </div>
        </div>
    );
}
