import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { FileText, Calendar, Clock } from "lucide-react";

export default async function Dashboard() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = (session.user as any).id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { companyId: true },
  });

  const cvs = await prisma.cV.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: {
      analyses: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const postedJobs = await prisma.job.findMany({
    where: { employerId: userId },
    orderBy: { createdAt: "desc" },
    include: {
      matches: true,
      applications: true,
    },
  });

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-950">
      <main className="py-10">
        <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-white sm:truncate sm:text-3xl sm:tracking-tight">
              Dashboard
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
            {/* CV Upload Card */}
            <div className="overflow-hidden rounded-lg bg-white dark:bg-gray-800 shadow">
              <div className="px-4 py-5 sm:p-6">
                <h3 className="text-base font-semibold leading-6 text-gray-900 dark:text-white">
                  Upload CV
                </h3>
                <div className="mt-2 max-w-xl text-sm text-gray-500 dark:text-gray-400">
                  <p>
                    Upload a new CV to get instant AI analysis and feedback.
                  </p>
                </div>
                <div className="mt-5">
                  <Link
                    href="/cv/upload"
                    className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    Upload CV
                  </Link>
                </div>
              </div>
            </div>

            {/* Stats Card (Placeholder) */}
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

            {/* Post a Job Card */}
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
          </div>

          {/* Employer Section: My Jobs */}
          {postedJobs.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  My Posted Jobs
                </h2>
                <Link
                  href="/jobs/new"
                  className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  + Post New Job
                </Link>
              </div>
              <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
                <ul
                  role="list"
                  className="divide-y divide-gray-200 dark:divide-gray-700"
                >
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
                                    className={`font-medium ${job.status === "PUBLISHED" ? "text-green-600 dark:text-green-400" : "text-gray-600 dark:text-gray-400"}`}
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
                              {job.matches.length > 0 ? (
                                <Link
                                  href={`/dashboard/jobs/${job.id}`}
                                  className="inline-flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded text-indigo-700 bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
                                >
                                  View Matches
                                </Link>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1.5 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300">
                                  No Matches Yet
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Recent CVs List */}
          <div className="bg-white dark:bg-gray-800 shadow sm:rounded-md">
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
                    <li key={cv.id}>
                      <Link
                        href={`/cv/${cv.id}`}
                        className="block hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        <div className="px-4 py-4 sm:px-6">
                          <div className="flex items-center justify-between">
                            <div className="truncate text-sm font-medium text-indigo-600 dark:text-indigo-400">
                              {cv.title || cv.fileName}
                            </div>
                            <div className="ml-2 flex flex-shrink-0">
                              <span
                                className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                                  latestAnalysis
                                    ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                                    : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                                }`}
                              >
                                {latestAnalysis
                                  ? `Score: ${latestAnalysis.score}`
                                  : "Parsed"}
                              </span>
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
                      </Link>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
