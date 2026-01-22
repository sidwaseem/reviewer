import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FileText, Mail, Phone, MapPin, Briefcase, GraduationCap, Award, Code, Calendar } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PublicCVPage({ params }: PageProps) {
  const { id } = await params;

  // Fetch CV with public visibility
  const cv = await prisma.cV.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      skills: {
        include: {
          skill: true,
        },
      },
      analyses: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!cv) {
    notFound();
  }

  // Check if CV is public (we'll assume public for now, but you can add a field to the schema)
  // For now, any CV can be viewed if you have the link

  const parsedData = cv.parsedData ? JSON.parse(cv.parsedData) : null;
  const personalInfo = parsedData?.personalInfo || {};
  const experience = parsedData?.experience || [];
  const education = parsedData?.education || [];
  const latestAnalysis = cv.analyses?.[0];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {personalInfo.fullName || (cv.user ? `${cv.user.firstName} ${cv.user.lastName}` : "Professional Profile")}
              </h1>
              {personalInfo.title && (
                <p className="mt-2 text-xl text-gray-600 dark:text-gray-400">
                  {personalInfo.title}
                </p>
              )}
            </div>
            {latestAnalysis && (
              <div className="text-center">
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                  CV Score
                </div>
                <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                  {latestAnalysis.score}
                </div>
              </div>
            )}
          </div>

          {/* Contact Info */}
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
            {personalInfo.email && (
              <div className="flex items-center gap-1.5">
                <Mail className="w-4 h-4" />
                <a href={`mailto:${personalInfo.email}`} className="hover:text-indigo-600 dark:hover:text-indigo-400">
                  {personalInfo.email}
                </a>
              </div>
            )}
            {personalInfo.phone && (
              <div className="flex items-center gap-1.5">
                <Phone className="w-4 h-4" />
                {personalInfo.phone}
              </div>
            )}
            {personalInfo.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {personalInfo.location}
              </div>
            )}
          </div>

          {/* Summary */}
          {latestAnalysis?.summary && (
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase mb-2">
                Professional Summary
              </h3>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                {latestAnalysis.summary}
              </p>
            </div>
          )}
        </div>

        {/* Skills */}
        {cv.skills && cv.skills.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Code className="w-5 h-5" />
              Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {cv.skills.map((skillItem: any) => (
                <span
                  key={skillItem.id}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300"
                >
                  {skillItem.skill.name}
                  {skillItem.level && (
                    <span className="ml-2 text-xs text-indigo-600 dark:text-indigo-400">
                      {skillItem.level}
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Experience */}
        {experience && experience.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
              <Briefcase className="w-5 h-5" />
              Work Experience
            </h2>
            <div className="space-y-6">
              {experience.map((exp: any, idx: number) => (
                <div key={idx} className="relative pl-8 pb-6 border-l-2 border-gray-200 dark:border-gray-700 last:pb-0">
                  <div className="absolute left-0 top-0 w-4 h-4 -translate-x-[9px] rounded-full bg-indigo-600 dark:bg-indigo-400" />
                  <div className="mb-1 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {exp.title || exp.position}
                    </h3>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 gap-1">
                      <Calendar className="w-4 h-4" />
                      {exp.startDate} - {exp.endDate || "Present"}
                    </div>
                  </div>
                  <div className="text-indigo-600 dark:text-indigo-400 font-medium mb-2">
                    {exp.company}
                  </div>
                  {exp.description && (
                    <p className="text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                      {exp.description}
                    </p>
                  )}
                  {exp.responsibilities && (
                    <ul className="mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                      {exp.responsibilities.map((resp: string, i: number) => (
                        <li key={i} className="flex gap-2">
                          <span>•</span>
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        {education && education.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
              <GraduationCap className="w-5 h-5" />
              Education
            </h2>
            <div className="space-y-4">
              {education.map((edu: any, idx: number) => (
                <div key={idx} className="border-l-2 border-gray-200 dark:border-gray-700 pl-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {edu.degree}
                  </h3>
                  <div className="text-indigo-600 dark:text-indigo-400 font-medium">
                    {edu.institution || edu.school}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {edu.startDate && edu.endDate
                      ? `${edu.startDate} - ${edu.endDate}`
                      : edu.year}
                  </div>
                  {edu.gpa && (
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      GPA: {edu.gpa}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-sm text-gray-500 dark:text-gray-400 mt-8">
          <p>This profile is powered by CV Reviewer AI</p>
        </div>
      </div>
    </div>
  );
}
