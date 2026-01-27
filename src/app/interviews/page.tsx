'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { format } from 'date-fns';
import { Calendar, Clock, Video, MapPin, Building } from 'lucide-react';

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
  };
}

export default function CandidateInterviewsPage() {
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
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-40 bg-white dark:bg-gray-800 rounded-lg shadow animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          My Interviews
        </h1>

        {interviews.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
            <Calendar className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">No upcoming interviews</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              When employers schedule an interview, it will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {interviews.map((interview) => (
              <div
                key={interview.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        {interview.application.job.title}
                      </h2>
                      <div className="flex items-center text-gray-600 dark:text-gray-300 mt-1">
                        <Building className="h-4 w-4 mr-1" />
                        {interview.application.job.company.name}
                      </div>
                    </div>
                    <div className={`mt-2 md:mt-0 px-3 py-1 rounded-full text-xs font-semibold ${
                      interview.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      interview.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {interview.status}
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4 border-t border-gray-100 dark:border-gray-700 pt-4">
                    <div className="flex items-center text-gray-700 dark:text-gray-200">
                      <Calendar className="h-5 w-5 mr-3 text-blue-500" />
                      <div>
                        <div className="text-sm font-medium">Date</div>
                        <div>{format(new Date(interview.scheduledAt), 'EEEE, MMMM d, yyyy')}</div>
                      </div>
                    </div>

                    <div className="flex items-center text-gray-700 dark:text-gray-200">
                      <Clock className="h-5 w-5 mr-3 text-blue-500" />
                      <div>
                        <div className="text-sm font-medium">Time</div>
                        <div>{format(new Date(interview.scheduledAt), 'h:mm a')} ({interview.duration} min)</div>
                      </div>
                    </div>

                    <div className="flex items-center text-gray-700 dark:text-gray-200">
                      <Video className="h-5 w-5 mr-3 text-blue-500" />
                      <div>
                        <div className="text-sm font-medium">Type</div>
                        <div>{interview.type}</div>
                      </div>
                    </div>

                    {interview.meetingUrl && (
                      <div className="flex items-center">
                        <a
                          href={interview.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                          Join Meeting
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
