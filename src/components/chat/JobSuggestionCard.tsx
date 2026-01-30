'use client';

import { MapPin, DollarSign, Wifi, ExternalLink, Star } from 'lucide-react';
import Link from 'next/link';
import { JobSuggestion } from '@/types/chat';

interface JobSuggestionCardProps {
  job: JobSuggestion;
}

export function JobSuggestionCard({ job }: JobSuggestionCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <h4 className="font-medium text-gray-900 dark:text-gray-100 line-clamp-1">
            {job.title}
          </h4>
          {job.company && (
            <p className="text-sm text-gray-600 dark:text-gray-400">{job.company}</p>
          )}
        </div>

        {job.matchScore !== undefined && (
          <div className="flex items-center gap-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-2 py-1 rounded-full text-xs font-medium">
            <Star size={12} />
            {Math.round(job.matchScore)}%
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mt-2 text-xs text-gray-500 dark:text-gray-400">
        {job.location && (
          <span className="flex items-center gap-1">
            <MapPin size={12} />
            {job.location}
          </span>
        )}
        {job.isRemote && (
          <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
            <Wifi size={12} />
            Remote
          </span>
        )}
        {job.salaryRange && (
          <span className="flex items-center gap-1">
            <DollarSign size={12} />
            {job.salaryRange}
          </span>
        )}
      </div>

      {job.matchReasons && job.matchReasons.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {job.matchReasons.slice(0, 3).map((reason, index) => (
            <span
              key={index}
              className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded"
            >
              {reason}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2 mt-3">
        <Link
          href={`/jobs/${job.id}`}
          className="flex-1 text-center text-sm py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors"
        >
          View Details
        </Link>
        <button className="flex items-center justify-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors">
          <ExternalLink size={14} />
          Apply
        </button>
      </div>
    </div>
  );
}
