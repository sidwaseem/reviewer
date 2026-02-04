'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  DollarSign,
  TrendingUp,
  MapPin,
  Briefcase,
  Search,
  Loader2,
  ArrowRight,
  MessageCircle,
  Scale,
  Target,
} from 'lucide-react';

interface MarketRateData {
  role: string;
  location: string;
  experience: string;
  salary_range: {
    low: number;
    median: number;
    high: number;
  };
  factors: string[];
  recommendations: string[];
}

export default function SalaryNegotiationPage() {
  const { data: session } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [marketData, setMarketData] = useState<MarketRateData | null>(null);

  // Form state
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [experience, setExperience] = useState('Mid-level');
  const [skills, setSkills] = useState('');

  const AI_SERVICE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

  const getMarketRate = async () => {
    if (!role.trim() || !location.trim()) {
      alert('Please enter a role and location');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${AI_SERVICE_URL}/api/features/salary/market-rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          location,
          experience,
          skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });

      if (!response.ok) throw new Error('Failed to get market rate');

      const data = await response.json();
      setMarketData(data);
    } catch (error) {
      console.error('Error getting market rate:', error);
      alert('Failed to get market data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="h-8 w-8" />
              <h1 className="text-3xl font-bold">Salary Negotiation</h1>
            </div>
            <p className="text-green-100 text-lg">
              Get market rate data for your role and practice negotiation scenarios
              with AI coaching to maximize your compensation.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Market Rate Lookup */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Salary Market Research
            </h2>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Job Role
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500"
                    placeholder="e.g., Software Engineer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Location
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500"
                    placeholder="e.g., San Francisco, CA"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Experience Level
                </label>
                <select
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500"
                >
                  <option value="Entry-level">Entry-level (0-2 years)</option>
                  <option value="Mid-level">Mid-level (3-5 years)</option>
                  <option value="Senior">Senior (6-10 years)</option>
                  <option value="Lead/Staff">Lead/Staff (10+ years)</option>
                  <option value="Executive">Executive</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Key Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500"
                  placeholder="e.g., Python, AWS, Machine Learning"
                />
              </div>
            </div>

            <button
              onClick={getMarketRate}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg font-semibold hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 transition-all"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Researching...
                </>
              ) : (
                <>
                  <Search className="h-5 w-5" />
                  Get Market Rate
                </>
              )}
            </button>
          </div>

          {/* Market Data Results */}
          {marketData && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden mb-8">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-green-50 dark:bg-green-900/20">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {marketData.role} in {marketData.location}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {marketData.experience} experience level
                </p>
              </div>

              <div className="p-6">
                {/* Salary Range */}
                <div className="mb-8">
                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-4 uppercase tracking-wide">
                    Salary Range
                  </h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Low</p>
                      <p className="text-2xl font-bold text-gray-700 dark:text-gray-300">
                        {formatCurrency(marketData.salary_range.low)}
                      </p>
                    </div>
                    <div className="text-center p-4 bg-green-50 dark:bg-green-900/30 rounded-lg border-2 border-green-500">
                      <p className="text-sm text-green-600 dark:text-green-400 mb-1">Median</p>
                      <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                        {formatCurrency(marketData.salary_range.median)}
                      </p>
                    </div>
                    <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">High</p>
                      <p className="text-2xl font-bold text-gray-700 dark:text-gray-300">
                        {formatCurrency(marketData.salary_range.high)}
                      </p>
                    </div>
                  </div>

                  {/* Visual Range */}
                  <div className="mt-4 h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden relative">
                    <div
                      className="absolute h-full bg-gradient-to-r from-green-300 to-green-500"
                      style={{
                        left: '10%',
                        right: '10%',
                      }}
                    />
                    <div
                      className="absolute h-full w-1 bg-green-700 dark:bg-green-400"
                      style={{ left: '50%' }}
                    />
                  </div>
                </div>

                {/* Factors */}
                {marketData.factors && marketData.factors.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3 uppercase tracking-wide">
                      Factors Affecting Salary
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {marketData.factors.map((factor, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full text-sm"
                        >
                          {factor}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                {marketData.recommendations && marketData.recommendations.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3 uppercase tracking-wide">
                      Negotiation Tips
                    </h4>
                    <ul className="space-y-2">
                      {marketData.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <TrendingUp className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Additional Features */}
          <div className="grid md:grid-cols-2 gap-6">
            <Link
              href="/chat"
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow group"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <MessageCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Practice Negotiation
                  </h3>
                  <p className="text-sm text-gray-500">Chat with JARVIS</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Practice salary negotiation scenarios with AI coaching and get real-time feedback on your approach.
              </p>
              <span className="inline-flex items-center text-sm font-medium text-green-600 group-hover:translate-x-1 transition-transform">
                Start Practice
                <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>

            <Link
              href="/chat"
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow group"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Scale className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Compare Offers
                  </h3>
                  <p className="text-sm text-gray-500">Get AI analysis</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Have multiple offers? Let JARVIS help you compare total compensation and make the best decision.
              </p>
              <span className="inline-flex items-center text-sm font-medium text-blue-600 group-hover:translate-x-1 transition-transform">
                Compare Offers
                <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>
          </div>

          {/* Tips Section */}
          <div className="mt-8 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Target className="h-5 w-5 text-green-600" />
              Quick Negotiation Tips
            </h3>
            <ul className="grid md:grid-cols-2 gap-3 text-sm text-gray-600 dark:text-gray-400">
              <li className="flex items-start gap-2">
                <span className="text-green-500 font-bold">1.</span>
                Never give the first number - let them make an offer first
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 font-bold">2.</span>
                Research the market rate before any conversation
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 font-bold">3.</span>
                Consider total compensation, not just base salary
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 font-bold">4.</span>
                Practice your pitch and be confident in your value
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 font-bold">5.</span>
                Get the offer in writing before making a decision
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 font-bold">6.</span>
                Be prepared to walk away if the offer doesn't meet your needs
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
