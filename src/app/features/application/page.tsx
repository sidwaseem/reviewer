'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  Briefcase,
  Building2,
  Search,
  CheckSquare,
  Clock,
  Mail,
  Loader2,
  ArrowRight,
  MessageCircle,
  Lightbulb,
  FileText,
  Calendar,
} from 'lucide-react';

interface CompanyResearch {
  company_name: string;
  overview: string;
  culture: string[];
  interview_tips: string[];
  recent_news: string[];
  key_questions: string[];
}

export default function ApplicationAssistantPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<'research' | 'checklist' | 'followup' | 'thankyou'>('research');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  // Form states
  const [companyName, setCompanyName] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [appliedDate, setAppliedDate] = useState('');
  const [interviewerName, setInterviewerName] = useState('');
  const [interviewHighlights, setInterviewHighlights] = useState('');

  const AI_SERVICE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

  const researchCompany = async () => {
    if (!companyName.trim()) {
      alert('Please enter a company name');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${AI_SERVICE_URL}/api/features/application/research-company`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          job_role: jobRole,
        }),
      });

      if (!response.ok) throw new Error('Failed to research company');
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to get company research. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const createChecklist = async () => {
    if (!companyName.trim() || !jobRole.trim()) {
      alert('Please enter company name and job role');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${AI_SERVICE_URL}/api/features/application/checklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_title: jobRole,
          company_name: companyName,
        }),
      });

      if (!response.ok) throw new Error('Failed to create checklist');
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to create checklist. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getFollowupStrategy = async () => {
    if (!companyName.trim() || !jobRole.trim() || !appliedDate) {
      alert('Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${AI_SERVICE_URL}/api/features/application/followup-strategy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_title: jobRole,
          company_name: companyName,
          applied_date: appliedDate,
          status: 'submitted',
        }),
      });

      if (!response.ok) throw new Error('Failed to get follow-up strategy');
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to get follow-up strategy. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const generateThankYou = async () => {
    if (!interviewerName.trim() || !companyName.trim() || !jobRole.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${AI_SERVICE_URL}/api/features/application/thank-you-note`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interviewer_name: interviewerName,
          job_title: jobRole,
          company_name: companyName,
          interview_highlights: interviewHighlights.split('\n').filter(Boolean),
        }),
      });

      if (!response.ok) throw new Error('Failed to generate thank you note');
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to generate thank you note. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const tabs = [
    { id: 'research', label: 'Company Research', icon: Building2 },
    { id: 'checklist', label: 'Application Checklist', icon: CheckSquare },
    { id: 'followup', label: 'Follow-up Strategy', icon: Clock },
    { id: 'thankyou', label: 'Thank You Note', icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-500 to-blue-600 text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 mb-4">
              <Briefcase className="h-8 w-8" />
              <h1 className="text-3xl font-bold">Application Assistant</h1>
            </div>
            <p className="text-indigo-100 text-lg">
              Get help with every step of your job application - from company research
              to interview follow-ups and thank you notes.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Tabs */}
          <div className="flex flex-wrap gap-2 mb-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setResult(null);
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Input Form */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              {activeTab === 'research' && (
                <>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-indigo-500" />
                    Company Research
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Company Name *
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Google"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Job Role (optional)
                      </label>
                      <input
                        type="text"
                        value={jobRole}
                        onChange={(e) => setJobRole(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Software Engineer"
                      />
                    </div>
                    <button
                      onClick={researchCompany}
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                    >
                      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
                      Research Company
                    </button>
                  </div>
                </>
              )}

              {activeTab === 'checklist' && (
                <>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                    <CheckSquare className="h-5 w-5 text-indigo-500" />
                    Application Checklist
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Company Name *
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Google"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Job Role *
                      </label>
                      <input
                        type="text"
                        value={jobRole}
                        onChange={(e) => setJobRole(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Software Engineer"
                      />
                    </div>
                    <button
                      onClick={createChecklist}
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                    >
                      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckSquare className="h-5 w-5" />}
                      Create Checklist
                    </button>
                  </div>
                </>
              )}

              {activeTab === 'followup' && (
                <>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                    <Clock className="h-5 w-5 text-indigo-500" />
                    Follow-up Strategy
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Company Name *
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Google"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Job Role *
                      </label>
                      <input
                        type="text"
                        value={jobRole}
                        onChange={(e) => setJobRole(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Software Engineer"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Application Date *
                      </label>
                      <input
                        type="date"
                        value={appliedDate}
                        onChange={(e) => setAppliedDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <button
                      onClick={getFollowupStrategy}
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                    >
                      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Calendar className="h-5 w-5" />}
                      Get Strategy
                    </button>
                  </div>
                </>
              )}

              {activeTab === 'thankyou' && (
                <>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                    <Mail className="h-5 w-5 text-indigo-500" />
                    Thank You Note
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Interviewer Name *
                      </label>
                      <input
                        type="text"
                        value={interviewerName}
                        onChange={(e) => setInterviewerName(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Sarah Johnson"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Company Name *
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Google"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Job Role *
                      </label>
                      <input
                        type="text"
                        value={jobRole}
                        onChange={(e) => setJobRole(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g., Software Engineer"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Interview Highlights (one per line)
                      </label>
                      <textarea
                        value={interviewHighlights}
                        onChange={(e) => setInterviewHighlights(e.target.value)}
                        className="w-full h-24 px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 resize-none"
                        placeholder="e.g., Discussed the new microservices architecture
Talked about team culture"
                      />
                    </div>
                    <button
                      onClick={generateThankYou}
                      disabled={isLoading}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                    >
                      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Mail className="h-5 w-5" />}
                      Generate Note
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Results */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                Results
              </h2>

              {result ? (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  {activeTab === 'research' && result.overview && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                          Company Overview
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400">{result.overview}</p>
                      </div>
                      {result.culture && (
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-2">Culture</h4>
                          <ul className="list-disc list-inside text-gray-600 dark:text-gray-400 space-y-1">
                            {result.culture.map((item: string, i: number) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {result.interview_tips && (
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-2">Interview Tips</h4>
                          <ul className="list-disc list-inside text-gray-600 dark:text-gray-400 space-y-1">
                            {result.interview_tips.map((tip: string, i: number) => (
                              <li key={i}>{tip}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'checklist' && result.checklist && (
                    <div className="space-y-3">
                      {result.checklist.map((item: any, i: number) => (
                        <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                          <CheckSquare className="h-5 w-5 text-indigo-500 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{item.task || item}</p>
                            {item.description && (
                              <p className="text-sm text-gray-500 dark:text-gray-400">{item.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'followup' && (
                    <div className="space-y-4">
                      {result.strategy && (
                        <p className="text-gray-600 dark:text-gray-400">{result.strategy}</p>
                      )}
                      {result.timeline && (
                        <div className="space-y-3">
                          {result.timeline.map((item: any, i: number) => (
                            <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                              <Clock className="h-5 w-5 text-indigo-500 mt-0.5 flex-shrink-0" />
                              <div>
                                <p className="font-medium text-gray-900 dark:text-white">{item.action || item}</p>
                                {item.timing && (
                                  <p className="text-sm text-gray-500 dark:text-gray-400">{item.timing}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'thankyou' && result.thank_you_note && (
                    <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                      {result.thank_you_note}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <Lightbulb className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400 mb-2">
                    Your results will appear here
                  </p>
                  <p className="text-sm text-gray-400 dark:text-gray-500">
                    Fill in the form and click the action button
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Chat CTA */}
          <div className="mt-8 bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center">
                  <MessageCircle className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Need more help?
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Chat with JARVIS for personalized application guidance
                  </p>
                </div>
              </div>
              <Link
                href="/chat"
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
              >
                Start Chat
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
