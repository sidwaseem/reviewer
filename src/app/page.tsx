import Link from "next/link";
import {
  CheckCircle,
  FileText,
  Target,
  Linkedin,
  ArrowRight,
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-6xl mb-6">
              Improve your resume and LinkedIn profile
            </h1>
            <p className="mx-auto max-w-2xl text-lg text-gray-600 dark:text-gray-300 mb-10">
              Designed by top recruiters, our AI-powered platform instantly
              gives you tailored feedback on your resume and LinkedIn profile.
              Land 5x more interviews, opportunities, and job offers.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/cv/upload"
                className="w-full sm:w-auto rounded-full bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-all"
              >
                Get started for free
              </Link>
              <Link
                href="#demo"
                className="w-full sm:w-auto rounded-full bg-white dark:bg-gray-800 px-8 py-3.5 text-base font-semibold text-gray-900 dark:text-white ring-1 ring-inset ring-gray-300 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
              >
                See preview
              </Link>
            </div>

            <div className="mt-12 text-sm text-gray-500 dark:text-gray-400 font-medium">
              Trusted by over 1 million jobseekers from top companies
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-8 opacity-60 grayscale">
              {/* Placeholders for company logos */}
              <div className="h-8 w-24 bg-gray-300 dark:bg-gray-700 rounded animate-pulse"></div>
              <div className="h-8 w-24 bg-gray-300 dark:bg-gray-700 rounded animate-pulse"></div>
              <div className="h-8 w-24 bg-gray-300 dark:bg-gray-700 rounded animate-pulse"></div>
              <div className="h-8 w-24 bg-gray-300 dark:bg-gray-700 rounded animate-pulse"></div>
              <div className="h-8 w-24 bg-gray-300 dark:bg-gray-700 rounded animate-pulse"></div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 bg-gray-50 dark:bg-gray-900">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl mb-4">
                Your personal resume & LinkedIn coach
              </h2>
              <p className="max-w-2xl mx-auto text-lg text-gray-600 dark:text-gray-300">
                Join experienced professionals, graduates, and students who have
                used our toolkit to get ahead in their careers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">
              {/* Feature 1 */}
              <div className="flex flex-col">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <FileText className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  Instant Resume Review
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mb-6 flex-grow">
                  Score your resume on key criteria recruiters and hiring
                  managers look for. Upload your resume and in just 30 seconds,
                  you'll get actionable steps to revamp your resume and land
                  more interviews.
                </p>
                <Link
                  href="/cv/upload"
                  className="inline-flex items-center text-blue-600 font-semibold hover:text-blue-500"
                >
                  Upload resume <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>

              {/* Feature 2 */}
              <div className="flex flex-col">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Target className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  Target your resume to a job
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mb-6 flex-grow">
                  Our AI-powered platform analyzes the job description and
                  identifies important keywords and skills missing from your
                  resume. Learn how to tailor your resume to a specific job.
                </p>
                <Link
                  href="/jobs"
                  className="inline-flex items-center text-blue-600 font-semibold hover:text-blue-500"
                >
                  Target your resume <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>

              {/* Feature 3 */}
              <div className="flex flex-col">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-600 text-white">
                  <Linkedin className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  LinkedIn Optimization
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mb-6 flex-grow">
                  Instantly get tailored feedback on how to optimize your
                  LinkedIn profile. Generate 5x more jobs, leads and
                  opportunities by getting found by the right people.
                </p>
                <Link
                  href="/profile/edit"
                  className="inline-flex items-center text-blue-600 font-semibold hover:text-blue-500"
                >
                  Optimize LinkedIn profile{" "}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>

              {/* Feature 4 */}
              <div className="flex flex-col">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-green-600 text-white">
                  <CheckCircle className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  Resume Samples
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mb-6 flex-grow">
                  Successful job applicants have already spent hours crafting
                  the perfect resume lines. Find a line similar to your own
                  experience, tweak it and use it in your resume.
                </p>
                <Link
                  href="#"
                  className="inline-flex items-center text-blue-600 font-semibold hover:text-blue-500"
                >
                  See resume samples <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-20 bg-white dark:bg-gray-950">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold tracking-tight text-center text-gray-900 dark:text-white sm:text-4xl mb-16">
              Trusted by jobseekers around the world
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-gray-50 dark:bg-gray-900 p-8 rounded-2xl">
                <p className="text-lg text-gray-600 dark:text-gray-300 italic mb-6">
                  "I spent 6 months obsessively worrying about my resume. When I
                  finally decided to update it and found this tool, I had it
                  done in a short period of time. The key for me was having
                  guidance at a macro level and then breaking it down line by
                  line."
                </p>
                <div className="font-semibold text-gray-900 dark:text-white">
                  - Megan Zaharon
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-gray-900 p-8 rounded-2xl">
                <p className="text-lg text-gray-600 dark:text-gray-300 italic mb-6">
                  "Best investment I've made in a long time. My resume has never
                  received so much positive feedback since using your service.
                  I'll be sure to refer your program to friends and family.
                  Thank you!"
                </p>
                <div className="font-semibold text-gray-900 dark:text-white">
                  - Lupe Cazares
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-blue-600">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl mb-6">
              Ready to land your dream job?
            </h2>
            <p className="mx-auto max-w-2xl text-xl text-blue-100 mb-10">
              Get instant feedback on your resume and LinkedIn profile today.
            </p>
            <Link
              href="/register"
              className="inline-block rounded-full bg-white px-8 py-3.5 text-base font-bold text-blue-600 shadow-sm hover:bg-blue-50 transition-all"
            >
              Get started for free
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-500 dark:text-gray-400 text-sm">
          <p>
            &copy; {new Date().getFullYear()} CV Reviewer. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
