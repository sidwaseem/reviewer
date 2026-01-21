import Link from "next/link";
import { Briefcase, MapPin, Clock, Building, DollarSign } from "lucide-react";

interface JobCardProps {
  job: any; // Type strictly in real app
}

export default function JobCard({ job }: JobCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <Link href={`/jobs/${job.id}`} className="block">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
              {job.title}
            </h3>
          </Link>
          <div className="mt-1 flex items-center text-gray-600 dark:text-gray-400 gap-2">
            <Building className="w-4 h-4" />
            <span className="font-medium">
              {job.company?.name || "Confidential Company"}
            </span>
          </div>
        </div>
        {job.createdAt && (
          <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
            {/* Simple date formatter if date-fns not installed, or use native */}
            {new Date(job.createdAt).toLocaleDateString()}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-sm text-gray-600 dark:text-gray-300">
        <div className="flex items-center gap-1 bg-gray-50 dark:bg-gray-700 px-2 py-1 rounded">
          <Briefcase className="w-3.5 h-3.5" />
          {job.employmentType.replace("_", " ")}
        </div>
        {job.location && (
          <div className="flex items-center gap-1 bg-gray-50 dark:bg-gray-700 px-2 py-1 rounded">
            <MapPin className="w-3.5 h-3.5" />
            {job.location} {job.isRemote && "(Remote)"}
          </div>
        )}
        {(job.salaryMin || job.salaryMax) && (
          <div className="flex items-center gap-1 bg-gray-50 dark:bg-gray-700 px-2 py-1 rounded">
            <DollarSign className="w-3.5 h-3.5" />
            {job.salaryMin ? `${(job.salaryMin / 1000).toFixed(0)}k` : ""}
            {job.salaryMin && job.salaryMax ? " - " : ""}
            {job.salaryMax ? `${(job.salaryMax / 1000).toFixed(0)}k` : ""}
          </div>
        )}
      </div>

      <div className="mt-4 text-gray-600 dark:text-gray-300 line-clamp-2 text-sm">
        {job.description}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center">
        <div className="flex gap-2">
          {job.skills?.slice(0, 3).map((s: any) => (
            <span
              key={s.id}
              className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full"
            >
              {s.skill.name}
            </span>
          ))}
        </div>
        <Link
          href={`/jobs/${job.id}`}
          className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
        >
          View Details →
        </Link>
      </div>
    </div>
  );
}
