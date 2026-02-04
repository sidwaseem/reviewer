'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MessageCircle,
  Mic,
  DollarSign,
  FileEdit,
  Briefcase,
  Search,
  Building2,
  CheckSquare,
  Sparkles,
  ArrowRight,
  Bot,
} from 'lucide-react';

export default function FeaturesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const jobSeekerFeatures = [
    {
      id: 'chat-JARVIS',
      name: 'Chat with JARVIS',
      description: 'Your AI career assistant for job search, advice, and guidance',
      icon: MessageCircle,
      color: 'blue',
      href: '/chat',
      badge: 'AI Assistant',
    },
    {
      id: 'mock-interview',
      name: 'Mock Interviews',
      description: 'Practice technical and behavioral interviews with AI feedback and scoring',
      icon: Mic,
      color: 'orange',
      href: '/features/interview',
      badge: 'New',
    },
    {
      id: 'salary',
      name: 'Salary Negotiation',
      description: 'Get market rate data and practice negotiation scenarios with AI coaching',
      icon: DollarSign,
      color: 'green',
      href: '/features/salary',
      badge: 'New',
    },
    {
      id: 'cover-letter',
      name: 'Cover Letter Generator',
      description: 'AI-generated personalized cover letters tailored to each job application',
      icon: FileEdit,
      color: 'purple',
      href: '/features/cover-letter',
      badge: 'New',
    },
    {
      id: 'application',
      name: 'Application Assistant',
      description: 'Company research, talking points, follow-up strategies, and thank you notes',
      icon: Briefcase,
      color: 'indigo',
      href: '/features/application',
      badge: 'New',
    },
    {
      id: 'job-matching',
      name: 'Smart Job Matching',
      description: 'AI-powered job recommendations based on your CV and preferences',
      icon: Search,
      color: 'cyan',
      href: '/jobs',
    },
  ];

  const recruiterFeatures = [
    {
      id: 'chat-friday',
      name: 'Chat with Friday',
      description: 'Your AI recruiting assistant for sourcing and hiring',
      icon: MessageCircle,
      color: 'purple',
      href: '/chat',
      badge: 'AI Assistant',
    },
    {
      id: 'candidate-search',
      name: 'Candidate Sourcing',
      description: 'AI-powered candidate search and matching for your open positions',
      icon: Search,
      color: 'blue',
      href: '/chat?action=find-candidates',
    },
    {
      id: 'outreach',
      name: 'Outreach Drafting',
      description: 'Generate personalized outreach messages for candidates',
      icon: FileEdit,
      color: 'green',
      href: '/chat?action=draft-outreach',
    },
    {
      id: 'screening',
      name: 'Candidate Screening',
      description: 'AI-assisted evaluation and screening criteria development',
      icon: CheckSquare,
      color: 'orange',
      href: '/chat?action=screen-candidate',
    },
    {
      id: 'company-profile',
      name: 'Company Profile',
      description: 'Manage your company profile to attract top talent',
      icon: Building2,
      color: 'indigo',
      href: '/company/edit',
    },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; border: string; hover: string }> = {
      blue: {
        bg: 'bg-blue-100 dark:bg-blue-900/30',
        text: 'text-blue-600 dark:text-blue-400',
        border: 'border-blue-200 dark:border-blue-800',
        hover: 'hover:border-blue-400 dark:hover:border-blue-600',
      },
      purple: {
        bg: 'bg-purple-100 dark:bg-purple-900/30',
        text: 'text-purple-600 dark:text-purple-400',
        border: 'border-purple-200 dark:border-purple-800',
        hover: 'hover:border-purple-400 dark:hover:border-purple-600',
      },
      green: {
        bg: 'bg-green-100 dark:bg-green-900/30',
        text: 'text-green-600 dark:text-green-400',
        border: 'border-green-200 dark:border-green-800',
        hover: 'hover:border-green-400 dark:hover:border-green-600',
      },
      orange: {
        bg: 'bg-orange-100 dark:bg-orange-900/30',
        text: 'text-orange-600 dark:text-orange-400',
        border: 'border-orange-200 dark:border-orange-800',
        hover: 'hover:border-orange-400 dark:hover:border-orange-600',
      },
      indigo: {
        bg: 'bg-indigo-100 dark:bg-indigo-900/30',
        text: 'text-indigo-600 dark:text-indigo-400',
        border: 'border-indigo-200 dark:border-indigo-800',
        hover: 'hover:border-indigo-400 dark:hover:border-indigo-600',
      },
      cyan: {
        bg: 'bg-cyan-100 dark:bg-cyan-900/30',
        text: 'text-cyan-600 dark:text-cyan-400',
        border: 'border-cyan-200 dark:border-cyan-800',
        hover: 'hover:border-cyan-400 dark:hover:border-cyan-600',
      },
    };
    return colors[color] || colors.blue;
  };

  const FeatureCard = ({ feature }: { feature: typeof jobSeekerFeatures[0] }) => {
    const colors = getColorClasses(feature.color);
    const Icon = feature.icon;

    return (
      <Link
        href={feature.href}
        className={`group relative block p-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border ${colors.border} ${colors.hover} transition-all hover:shadow-md`}
      >
        {feature.badge && (
          <span className={`absolute top-4 right-4 px-2 py-1 text-xs font-medium rounded-full ${colors.bg} ${colors.text}`}>
            {feature.badge}
          </span>
        )}
        <div className={`w-12 h-12 rounded-xl ${colors.bg} flex items-center justify-center mb-4`}>
          <Icon className={`h-6 w-6 ${colors.text}`} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          {feature.name}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          {feature.description}
        </p>
        <div className={`flex items-center text-sm font-medium ${colors.text} group-hover:translate-x-1 transition-transform`}>
          <span>Get started</span>
          <ArrowRight className="ml-1 h-4 w-4" />
        </div>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white">
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full mb-6">
              <Sparkles className="h-5 w-5" />
              <span className="text-sm font-medium">AI-Powered Career Tools</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Meet JARVIS & Friday
            </h1>
            <p className="text-xl text-blue-100 mb-8">
              Your AI assistants for job search, interviews, salary negotiation, and recruiting.
              Powered by advanced AI to help you succeed in your career journey.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/chat"
                className="inline-flex items-center px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
              >
                <MessageCircle className="mr-2 h-5 w-5" />
                Start Chatting
              </Link>
              {!session && (
                <Link
                  href="/register"
                  className="inline-flex items-center px-6 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-400 transition-colors"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* AI Assistants Section */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto -mt-16">
          {/* JARVIS Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border-t-4 border-blue-600">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center">
                <Bot className="h-8 w-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">JARVIS</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Career Assistant</p>
              </div>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Your personal career coach. JARVIS helps job seekers with everything from finding jobs
              to acing interviews and negotiating salaries.
            </p>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-6">
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-500" />
                Job search and matching
              </li>
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-500" />
                Interview preparation
              </li>
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-500" />
                Salary negotiation coaching
              </li>
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-500" />
                Career advice and guidance
              </li>
            </ul>
            <Link
              href="/chat"
              className="block w-full text-center px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              Chat with JARVIS
            </Link>
          </div>

          {/* Friday Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border-t-4 border-purple-600">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-full bg-purple-600 flex items-center justify-center">
                <Bot className="h-8 w-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Friday</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Recruiter Assistant</p>
              </div>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Your recruiting partner. Friday helps employers find, engage, and hire top talent
              with AI-powered sourcing and outreach.
            </p>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-6">
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-500" />
                Candidate sourcing
              </li>
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-500" />
                Personalized outreach drafting
              </li>
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-500" />
                Candidate screening assistance
              </li>
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-green-500" />
                Interview planning
              </li>
            </ul>
            <Link
              href="/chat"
              className="block w-full text-center px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors"
            >
              Chat with Friday
            </Link>
          </div>
        </div>
      </div>

      {/* Job Seeker Features */}
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            For Job Seekers
          </h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Everything you need to land your dream job - from AI-powered job matching to
            interview preparation and salary negotiation coaching.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {jobSeekerFeatures.map((feature) => (
            <FeatureCard key={feature.id} feature={feature} />
          ))}
        </div>
      </div>

      {/* Recruiter Features */}
      <div className="bg-gray-100 dark:bg-gray-900">
        <div className="container mx-auto px-4 py-12">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              For Recruiters & Employers
            </h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Streamline your hiring process with AI-powered candidate sourcing,
              automated outreach, and intelligent screening tools.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {recruiterFeatures.map((feature) => (
              <FeatureCard key={feature.id} feature={feature} />
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Ready to supercharge your career?
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            Join thousands of job seekers and recruiters who are already using JARVIS & Friday
            to achieve their goals faster.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/chat"
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
            >
              <MessageCircle className="mr-2 h-5 w-5" />
              Start Chatting Now
            </Link>
            {!session && (
              <Link
                href="/register"
                className="inline-flex items-center px-8 py-4 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg font-semibold border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Create Free Account
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
