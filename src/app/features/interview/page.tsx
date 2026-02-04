'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Mic,
  Play,
  Clock,
  Target,
  CheckCircle,
  ArrowRight,
  Loader2,
  MessageCircle,
  Star,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface InterviewQuestion {
  id: string;
  question: string;
  category: string;
  time_limit_seconds: number;
}

interface InterviewSession {
  session_id: string;
  job_type: string;
  difficulty: string;
  interview_type: string;
  total_questions: number;
  current_question: InterviewQuestion | null;
  started_at: string;
}

interface InterviewFeedback {
  score: number;
  strengths: string[];
  improvements: string[];
  sample_answer: string;
  detailed_feedback: string;
}

export default function MockInterviewPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [isStarting, setIsStarting] = useState(false);
  const [interviewSession, setInterviewSession] = useState<InterviewSession | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [showFeedback, setShowFeedback] = useState(false);

  // Form state
  const [jobType, setJobType] = useState('Software Engineer');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [interviewType, setInterviewType] = useState('GENERAL');
  const [numQuestions, setNumQuestions] = useState(5);

  const AI_SERVICE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

  const startInterview = async () => {
    if (!session?.user?.id) {
      router.push('/login?callbackUrl=/features/interview');
      return;
    }

    setIsStarting(true);
    try {
      const response = await fetch(
        `${AI_SERVICE_URL}/api/features/interview/start?user_id=${session.user.id}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            job_type: jobType,
            difficulty,
            interview_type: interviewType,
            num_questions: numQuestions,
          }),
        }
      );

      if (!response.ok) throw new Error('Failed to start interview');

      const data = await response.json();
      setInterviewSession(data);
      setQuestionNumber(1);
      setFeedback(null);
      setShowFeedback(false);
    } catch (error) {
      console.error('Error starting interview:', error);
      alert('Failed to start interview. Please try again.');
    } finally {
      setIsStarting(false);
    }
  };

  const submitAnswer = async () => {
    if (!interviewSession?.current_question || !currentAnswer.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(
        `${AI_SERVICE_URL}/api/features/interview/${interviewSession.session_id}/answer?user_id=${session?.user?.id}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answer: currentAnswer }),
        }
      );

      if (!response.ok) throw new Error('Failed to submit answer');

      const data = await response.json();
      setFeedback(data.feedback);
      setShowFeedback(true);

      if (data.next_question) {
        setInterviewSession({
          ...interviewSession,
          current_question: data.next_question,
        });
      } else {
        // Interview complete
        setInterviewSession({
          ...interviewSession,
          current_question: null,
        });
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      alert('Failed to submit answer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextQuestion = () => {
    setCurrentAnswer('');
    setFeedback(null);
    setShowFeedback(false);
    setQuestionNumber((prev) => prev + 1);
  };

  const resetInterview = () => {
    setInterviewSession(null);
    setCurrentAnswer('');
    setFeedback(null);
    setShowFeedback(false);
    setQuestionNumber(1);
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-red-600 text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 mb-4">
              <Mic className="h-8 w-8" />
              <h1 className="text-3xl font-bold">Mock Interview Practice</h1>
            </div>
            <p className="text-orange-100 text-lg">
              Practice your interview skills with AI-powered questions and get instant feedback
              on your responses. Prepare for technical, behavioral, and general interviews.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {!interviewSession ? (
          /* Setup Form */
          <div className="max-w-2xl mx-auto">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Configure Your Interview
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Target Role
                  </label>
                  <input
                    type="text"
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500"
                    placeholder="e.g., Software Engineer, Product Manager"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Interview Type
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {['GENERAL', 'TECHNICAL', 'BEHAVIORAL'].map((type) => (
                      <button
                        key={type}
                        onClick={() => setInterviewType(type)}
                        className={`px-4 py-3 rounded-lg border-2 font-medium transition-all ${
                          interviewType === type
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300'
                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                        }`}
                      >
                        {type.charAt(0) + type.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Difficulty Level
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {['EASY', 'MEDIUM', 'HARD'].map((level) => (
                      <button
                        key={level}
                        onClick={() => setDifficulty(level)}
                        className={`px-4 py-3 rounded-lg border-2 font-medium transition-all ${
                          difficulty === level
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300'
                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                        }`}
                      >
                        {level.charAt(0) + level.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Number of Questions: {numQuestions}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={numQuestions}
                    onChange={(e) => setNumQuestions(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>1</span>
                    <span>10</span>
                  </div>
                </div>

                <button
                  onClick={startInterview}
                  disabled={isStarting || !session}
                  className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-lg font-semibold hover:from-orange-600 hover:to-red-700 disabled:opacity-50 transition-all"
                >
                  {isStarting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Preparing Interview...
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5" />
                      Start Interview
                    </>
                  )}
                </button>

                {!session && (
                  <p className="text-center text-sm text-gray-500">
                    <Link href="/login?callbackUrl=/features/interview" className="text-orange-600 hover:underline">
                      Sign in
                    </Link>{' '}
                    to start your mock interview
                  </p>
                )}
              </div>
            </div>

            {/* Tips Section */}
            <div className="mt-8 grid md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
                <Clock className="h-6 w-6 text-orange-500 mb-2" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Timed Practice</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Each question has a time limit to simulate real interview pressure
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
                <Target className="h-6 w-6 text-orange-500 mb-2" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Instant Feedback</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Get detailed AI feedback on your answers with improvement suggestions
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
                <Star className="h-6 w-6 text-orange-500 mb-2" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Sample Answers</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  See model answers to learn from and improve your responses
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Interview in Progress */
          <div className="max-w-3xl mx-auto">
            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
                <span>Question {questionNumber} of {interviewSession.total_questions}</span>
                <span className="capitalize">{interviewSession.interview_type.toLowerCase()} Interview</span>
              </div>
              <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-red-600 transition-all"
                  style={{ width: `${(questionNumber / interviewSession.total_questions) * 100}%` }}
                />
              </div>
            </div>

            {interviewSession.current_question ? (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                {/* Question */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-2 py-1 text-xs font-medium bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded">
                      {interviewSession.current_question.category}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      {interviewSession.current_question.time_limit_seconds}s limit
                    </span>
                  </div>
                  <p className="text-lg text-gray-900 dark:text-white">
                    {interviewSession.current_question.question}
                  </p>
                </div>

                {/* Answer Input */}
                <div className="p-6">
                  <textarea
                    value={currentAnswer}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    placeholder="Type your answer here..."
                    className="w-full h-48 px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 resize-none"
                    disabled={isSubmitting || showFeedback}
                  />

                  {!showFeedback && (
                    <button
                      onClick={submitAnswer}
                      disabled={isSubmitting || currentAnswer.length < 10}
                      className="mt-4 w-full flex items-center justify-center gap-2 px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 disabled:opacity-50 transition-colors"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-5 w-5" />
                          Submit Answer
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Feedback Section */}
                {showFeedback && feedback && (
                  <div className="border-t border-gray-200 dark:border-gray-700 p-6 bg-gray-50 dark:bg-gray-900/50">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        AI Feedback
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">Score:</span>
                        <span className={`text-2xl font-bold ${
                          feedback.score >= 80 ? 'text-green-600' :
                          feedback.score >= 60 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {feedback.score}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {feedback.strengths.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">
                            Strengths
                          </h4>
                          <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
                            {feedback.strengths.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {feedback.improvements.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-orange-700 dark:text-orange-400 mb-2">
                            Areas for Improvement
                          </h4>
                          <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
                            {feedback.improvements.map((i, idx) => (
                              <li key={idx}>{i}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {feedback.sample_answer && (
                        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Sample Answer
                          </h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 p-4 rounded-lg">
                            {feedback.sample_answer}
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={nextQuestion}
                      className="mt-6 w-full flex items-center justify-center gap-2 px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors"
                    >
                      Next Question
                      <ArrowRight className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Interview Complete */
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <CheckCircle className="h-10 w-10 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Interview Complete!
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-8">
                  Great job completing your mock interview. Keep practicing to improve your skills!
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button
                    onClick={resetInterview}
                    className="px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors"
                  >
                    Start New Interview
                  </button>
                  <Link
                    href="/chat"
                    className="px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="h-5 w-5" />
                    Chat with JARVIS
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
