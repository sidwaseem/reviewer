'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { format } from 'date-fns';
import { Calendar, Clock, Video, MapPin, User, FileText } from 'lucide-react';
import Link from 'next/link';

interface Interview {
  id: string;
  scheduledAt: string;
  duration: number;
  type: 'VIDEO' | 'PHONE' | 'IN_PERSON';
  location: string | null;
  meetingUrl: string | null;
  status: string;
  application: {
    id: string;
    job: {
      title: string;
      company: {
        name: string;
      };
    };
    user: {
      firstName: string;
      lastName: string;
      email: string;
    };
  };
}

export default function EmployerInterviewsPage() {
  const { data: session } = useSession();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      const response = await fetch('/api/interviews');
      if (response.ok) {
        const data = await response.json();
        setInterviews(data.interviews);
      }
    } catch (error) {
      console.error('Error fetching interviews:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Scheduled Interviews
        </h1>
        <Link
          href="/dashboard/applications"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Schedule New
        </Link>
      </div>

      {interviews.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
          <Calendar className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">No interviews scheduled</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Get started by scheduling an interview from an application.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {interviews.map((interview) => (
            <div
              key={interview.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-l-4 border-blue-500"
            >
              <div className="flex flex-col md:flex-row justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 font-medium">
                    <Calendar className="h-4 w-4" />
                    {format(new Date(interview.scheduledAt), 'EEEE, MMMM d, yyyy')}
                    <span className="text-gray-300 dark:text-gray-600">|</span>
                    <Clock className="h-4 w-4" />
                    {format(new Date(interview.scheduledAt), 'h:mm a')} ({interview.duration} min)
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    {interview.application.user.firstName} {interview.application.user.lastName}
                  </h3>
                  
                  <div className="text-sm text-gray-600 dark:text-gray-300">
                    Candidate for <span className="font-semibold">{interview.application.job.title}</span>
                  </div>

                  <div className="flex flex-wrap gap-4 mt-2">
                    <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                      <Video className="h-4 w-4" />
                      {interview.type}
                    </div>
                    {interview.meetingUrl && (
                      <a
                        href={interview.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
                      >
                        Join Meeting
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold text-center ${
                    interview.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                    interview.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {interview.status}
                  </span>
                  <Link
                    href={`/dashboard/applications/${interview.application.id}`}
                    className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 text-center"
                  >
                    View Application
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
