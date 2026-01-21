import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  Building,
  MapPin,
  Briefcase,
  DollarSign,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import ApplyButton from "@/components/jobs/ApplyButton";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function JobDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getServerSession(authOptions);

  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      company: true,
      skills: {
        include: {
          skill: true,
        },
      },
    },
  });

  if (!job) {
    notFound();
  }

  // Fetch user's CVs if logged in to enable matching
  let userCVs: any[] = [];
  let hasApplied = false;

  if (session?.user) {
    const userId = (session.user as any).id;

    userCVs = await prisma.cV.findMany({
      where: { userId },
      select: { id: true, title: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });

    const application = await prisma.application.findUnique({
      where: {
        jobId_userId: {
          jobId: id,
          userId,
        },
      },
    });

    if (application) {
      hasApplied = true;
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Header */}
          <div className="p-8 border-b border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {job.title}
                </h1>
                <div className="mt-2 flex items-center text-gray-600 dark:text-gray-400 gap-2 text-lg">
                  <Building className="w-5 h-5" />
                  <span className="font-medium">
                    {job.company?.name || "Confidential Company"}
                  </span>
                </div>
              </div>
              {session?.user && userCVs.length > 0 && (
                <div className="flex flex-col gap-2">
                  {/* We will add matching action here later */}
                  <Link
                    href={`/cv/${userCVs[0].id}?matchJob=${job.id}`}
                    className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-medium"
                  >
                    Check Match with Latest CV
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4" />
                {job.employmentType.replace("_", " ")}
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {job.location} {job.isRemote && "(Remote)"}
              </div>
              {(job.salaryMin || job.salaryMax) && (
                <div className="flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4" />
                  {job.salaryMin?.toLocaleString()} -{" "}
                  {job.salaryMax?.toLocaleString()} {job.salaryCurrency}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                Posted {new Date(job.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-8 space-y-8">
            <section>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                About the Job
              </h2>
              <div className="prose max-w-none text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {job.description}
              </div>
            </section>

            {job.responsibilities && (
              <section>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  Responsibilities
                </h2>
                <div className="prose max-w-none text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {job.responsibilities}
                </div>
              </section>
            )}

            {job.requirements && (
              <section>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                  Requirements
                </h2>
                <div className="prose max-w-none text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {job.requirements}
                </div>
              </section>
            )}

            <section>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Required Skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((s: any) => (
                  <span
                    key={s.id}
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      s.isRequired
                        ? "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300"
                        : "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300"
                    }`}
                  >
                    {s.skill.name} {s.isRequired && "*"}
                  </span>
                ))}
              </div>
            </section>
          </div>

          <div className="p-8 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
            {session?.user ? (
              <ApplyButton
                jobId={job.id}
                userCVs={userCVs}
                hasApplied={hasApplied}
              />
            ) : (
              <div className="text-center">
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Sign in to apply for this job
                </p>
                <Link
                  href={`/login?callbackUrl=/jobs/${job.id}`}
                  className="inline-block bg-blue-600 text-white px-6 py-3 rounded-md font-bold hover:bg-blue-700"
                >
                  Sign In to Apply
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
