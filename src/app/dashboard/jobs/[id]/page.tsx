import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, User, Briefcase, Calendar, Star, ChevronRight } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function JobCandidatesPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  const userId = (session.user as any).id;

  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      matches: {
        orderBy: { overallScore: "desc" },
        include: {
          cv: {
            include: {
                // We might want to include parsed data but it's a JSON string.
                // We'll parse it in the client component or just use basic fields
            }
          }
        }
      }
    }
  });

  if (!job) {
    notFound();
  }

  // Ensure ownership
  if (job.employerId !== userId) {
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center">
                <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
                <p className="mt-2 text-gray-600">You do not have permission to view this job.</p>
                <Link href="/dashboard" className="mt-4 inline-block text-blue-600 hover:text-blue-500">
                    Return to Dashboard
                </Link>
            </div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
            <Link href="/dashboard" className="flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back to Dashboard
            </Link>
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Posted on {new Date(job.createdAt).toLocaleDateString()} • {job.status}
                    </p>
                </div>
                <Link 
                    href={`/jobs/${job.id}`}
                    target="_blank"
                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                    View Public Posting
                </Link>
            </div>
        </div>

        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6 border-b border-gray-200 flex justify-between items-center">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                    Candidates ({job.matches.length})
                </h3>
                {/* Could add filters here */}
            </div>
            
            {job.matches.length === 0 ? (
                <div className="p-12 text-center">
                    <User className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No candidates yet</h3>
                    <p className="mt-1 text-sm text-gray-500">
                        When candidates match with your job, they will appear here.
                    </p>
                </div>
            ) : (
                <ul role="list" className="divide-y divide-gray-200">
                    {job.matches.map((match: any) => {
                        const cvData = match.cv.parsedData ? JSON.parse(match.cv.parsedData) : {};
                        const candidateName = cvData.personalInfo?.fullName || match.cv.title || "Candidate";
                        
                        return (
                            <li key={match.id} className="hover:bg-gray-50 transition-colors">
                                <Link href={`/cv/${match.cvId}?matchJob=${job.id}`} className="block px-4 py-4 sm:px-6">
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between">
                                                <p className="text-sm font-medium text-indigo-600 truncate">
                                                    {candidateName}
                                                </p>
                                                <div className="ml-2 flex-shrink-0 flex">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                        match.overallScore >= 80 ? 'bg-green-100 text-green-800' : 
                                                        match.overallScore >= 60 ? 'bg-yellow-100 text-yellow-800' : 
                                                        'bg-red-100 text-red-800'
                                                    }`}>
                                                        {match.overallScore}% Match
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="mt-2 flex justify-between">
                                                <div className="sm:flex">
                                                    <div className="mr-6 flex items-center text-sm text-gray-500">
                                                        <Briefcase className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                                                        {cvData.personalInfo?.currentRole || "Unknown Role"}
                                                    </div>
                                                </div>
                                                <div className="flex items-center text-sm text-gray-500">
                                                    <Calendar className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                                                    <p>
                                                        Matched {new Date(match.createdAt || new Date()).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="mt-2 text-xs text-gray-500">
                                                <span className="font-medium text-gray-700">Top Strengths: </span>
                                                {(() => {
                                                    try {
                                                        const strengths = JSON.parse(match.strengths || "[]");
                                                        return Array.isArray(strengths) ? strengths.slice(0, 2).join(", ") : "View details";
                                                    } catch {
                                                        return "View details";
                                                    }
                                                })()}
                                            </div>
                                        </div>
                                        <div className="ml-5 flex-shrink-0">
                                            <ChevronRight className="h-5 w-5 text-gray-400" />
                                        </div>
                                    </div>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
      </div>
    </div>
  );
}
