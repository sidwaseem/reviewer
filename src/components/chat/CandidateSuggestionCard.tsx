'use client';

import { User, Star, Mail, Eye } from 'lucide-react';
import { CandidateSuggestion } from '@/types/chat';

interface CandidateSuggestionCardProps {
  candidate: CandidateSuggestion;
}

export function CandidateSuggestionCard({ candidate }: CandidateSuggestionCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:shadow-md transition-shadow">
      <div className="flex gap-3">
        <div className="flex-shrink-0 w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
          <User size={20} className="text-purple-600 dark:text-purple-300" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start">
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100 line-clamp-1">
                {candidate.name || 'Anonymous Candidate'}
              </h4>
              {candidate.title && (
                <p className="text-sm text-gray-600 dark:text-gray-400">{candidate.title}</p>
              )}
            </div>

            {candidate.matchScore !== undefined && (
              <div className="flex items-center gap-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-2 py-1 rounded-full text-xs font-medium">
                <Star size={12} />
                {Math.round(candidate.matchScore)}%
              </div>
            )}
          </div>

          {candidate.experienceYears !== undefined && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {candidate.experienceYears} years experience
            </p>
          )}

          {candidate.skills && candidate.skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {candidate.skills.slice(0, 4).map((skill, index) => (
                <span
                  key={index}
                  className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-300 px-2 py-0.5 rounded"
                >
                  {skill}
                </span>
              ))}
              {candidate.skills.length > 4 && (
                <span className="text-xs text-gray-500">+{candidate.skills.length - 4} more</span>
              )}
            </div>
          )}

          {candidate.matchReasons && candidate.matchReasons.length > 0 && (
            <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
              <span className="font-medium">Strengths:</span>{' '}
              {candidate.matchReasons.slice(0, 2).join(', ')}
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-2 mt-3">
        <button className="flex-1 flex items-center justify-center gap-1 text-sm py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors">
          <Eye size={14} />
          View Profile
        </button>
        <button className="flex items-center justify-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors">
          <Mail size={14} />
          Contact
        </button>
      </div>
    </div>
  );
}
