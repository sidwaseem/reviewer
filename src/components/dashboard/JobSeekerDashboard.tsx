import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { FileText, Calendar, Star, Globe, MoreVertical } from "lucide-react";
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

            {/* Post a Job Card (Upsell/Cross-role) */}
            <div className="overflow-hidden rounded-lg bg-white dark:bg-gray-800 shadow">
                <div className="px-4 py-5 sm:p-6">
                    <h3 className="text-base font-semibold leading-6 text-gray-900 dark:text-white">
                        For Employers
                    </h3>
                    <div className="mt-2 max-w-xl text-sm text-gray-500 dark:text-gray-400">
                        <p>
                            Post a job opening and find the perfect candidate with AI
                            matching.
                        </p>
                    </div>
                    <div className="mt-5 flex gap-3">
                        <Link
                            href="/jobs/new"
                            className="inline-flex items-center rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
                        >
                            Post a Job
                        </Link>
                        <Link
                            href="/company/edit"
                            className="inline-flex items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-white dark:ring-gray-600 dark:hover:bg-gray-700"
                        >
                            {user?.companyId ? "Manage Company" : "Create Company"}
                        </Link>
                    </div>
                </div>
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
