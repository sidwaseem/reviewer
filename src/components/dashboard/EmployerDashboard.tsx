import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Briefcase, Users, PieChart, Clock, Plus, MessageCircle, Search, Mail, CheckSquare } from "lucide-react";

export default async function EmployerDashboard({ userId }: { userId: string }) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { companyId: true, company: true },
    });

    const postedJobs = await prisma.job.findMany({
        where: { employerId: userId },
        orderBy: { createdAt: "desc" },
        include: {
            matches: true,
            applications: true,
        },
        take: 10,
    });

    // Calculate stats
    const totalJobs = await prisma.job.count({ where: { employerId: userId } });
    const totalApplications = postedJobs.reduce((acc: number, job: any) => acc + job.applications.length, 0);
    const activeJobs = postedJobs.filter((job: any) => job.status === "PUBLISHED").length;

    return (
        <div>
            {/* Overview Stats */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
                <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
                    <div className="p-5">
                        <div className="flex items-center">
                            <div className="flex-shrink-0">
                                <Briefcase className="h-6 w-6 text-gray-400" aria-hidden="true" />
                            </div>
                            <div className="ml-5 w-0 flex-1">
                                <dl>
                                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                                        Total Jobs
                                    </dt>
                                    <dd>
                                        <div className="text-lg font-medium text-gray-900 dark:text-white">
                                            {totalJobs}
                                        </div>
                                    </dd>
                                </dl>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
                    <div className="p-5">
                        <div className="flex items-center">
                            <div className="flex-shrink-0">
                                <PieChart className="h-6 w-6 text-gray-400" aria-hidden="true" />
                            </div>
                            <div className="ml-5 w-0 flex-1">
                                <dl>
                                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                                        Active Listings
                                    </dt>
                                    <dd>
                                        <div className="text-lg font-medium text-gray-900 dark:text-white">
                                            {activeJobs}
                                        </div>
                                    </dd>
                                </dl>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
                    <div className="p-5">
                        <div className="flex items-center">
                            <div className="flex-shrink-0">
                                <Users className="h-6 w-6 text-gray-400" aria-hidden="true" />
                            </div>
                            <div className="ml-5 w-0 flex-1">
                                <dl>
                                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                                        Total Applications
                                    </dt>
                                    <dd>
                                        <div className="text-lg font-medium text-gray-900 dark:text-white">
                                            {totalApplications}
                                        </div>
                                    </dd>
                                </dl>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* AI Assistant - Friday Card */}
            <div className="mb-8 overflow-hidden rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 shadow border border-purple-200 dark:border-purple-800">
                <div className="px-4 py-5 sm:p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center">
                                <MessageCircle className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Meet Friday - Your AI Recruiting Assistant
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-gray-300">
                                    Find candidates, draft outreach, and streamline your hiring process
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/chat"
                            className="inline-flex items-center rounded-md bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-purple-500"
                        >
                            <MessageCircle className="mr-2 h-4 w-4" />
                            Chat with Friday
                        </Link>
                    </div>

                    {/* Quick Actions with Friday */}
                    <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                        <Link
                            href="/chat?action=find-candidates"
                            className="flex items-center gap-2 p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg hover:bg-white dark:hover:bg-gray-800 transition-colors"
                        >
                            <Search className="h-4 w-4 text-purple-600" />
                            <span className="text-sm text-gray-700 dark:text-gray-300">Find Candidates</span>
                        </Link>
                        <Link
                            href="/chat?action=draft-outreach"
                            className="flex items-center gap-2 p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg hover:bg-white dark:hover:bg-gray-800 transition-colors"
                        >
                            <Mail className="h-4 w-4 text-purple-600" />
                            <span className="text-sm text-gray-700 dark:text-gray-300">Draft Outreach</span>
                        </Link>
                        <Link
                            href="/chat?action=screen-candidate"
                            className="flex items-center gap-2 p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg hover:bg-white dark:hover:bg-gray-800 transition-colors"
                        >
                            <CheckSquare className="h-4 w-4 text-purple-600" />
                            <span className="text-sm text-gray-700 dark:text-gray-300">Screen Candidate</span>
                        </Link>
                        <Link
                            href="/chat?action=plan-interview"
                            className="flex items-center gap-2 p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg hover:bg-white dark:hover:bg-gray-800 transition-colors"
                        >
                            <Users className="h-4 w-4 text-purple-600" />
                            <span className="text-sm text-gray-700 dark:text-gray-300">Plan Interview</span>
                        </Link>
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="mb-8 flex gap-4">
                <Link
                    href="/jobs/new"
                    className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Post New Job
                </Link>
                <Link
                    href="/company/edit"
                    className="inline-flex items-center rounded-md bg-white dark:bg-gray-800 px-4 py-2 text-sm font-semibold text-gray-900 dark:text-white shadow-sm ring-1 ring-inset ring-gray-300 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                    {user?.companyId ? "Manage Company Profile" : "Create Company Profile"}
                </Link>
            </div>

            {/* Recent Jobs List */}
            <h2 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mb-4">
                Recent Job Postings
            </h2>

            {postedJobs.length === 0 ? (
                <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-lg shadow">
                    <p className="text-gray-500 dark:text-gray-400">You haven't posted any jobs yet.</p>
                    <Link href="/jobs/new" className="mt-4 inline-block text-indigo-600 hover:text-indigo-500">
                        Post your first job &rarr;
                    </Link>
                </div>
            ) : (
                <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
                    <ul role="list" className="divide-y divide-gray-200 dark:divide-gray-700">
                        {postedJobs.map((job: any) => (
                            <li key={job.id}>
                                <div className="px-4 py-4 sm:px-6 hover:bg-gray-50 dark:hover:bg-gray-700">
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 truncate">
                                                {job.title}
                                            </p>
                                            <div className="mt-2 flex">
                                                <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                                                    <p className="truncate">
                                                        Status:{" "}
                                                        <span
                                                            className={`font-medium ${job.status === "PUBLISHED"
                                                                    ? "text-green-600 dark:text-green-400"
                                                                    : "text-gray-600 dark:text-gray-400"
                                                                }`}
                                                        >
                                                            {job.status}
                                                        </span>
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                                                <Clock className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400 dark:text-gray-500" />
                                                <p>
                                                    Posted on{" "}
                                                    {new Date(job.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                {job.applications.length > 0 && (
                                                    <span className="inline-flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded text-green-700 bg-green-100 dark:bg-green-900/30 dark:text-green-300">
                                                        {job.applications.length} Applicants
                                                    </span>
                                                )}
                                                <Link
                                                    href={`/dashboard/jobs/${job.id}`}
                                                    className="inline-flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded text-indigo-700 bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
                                                >
                                                    View Matches
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
