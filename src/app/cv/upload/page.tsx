"use client";

import { useState, useEffect } from "react";
import {
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function CVUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<any | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const router = useRouter();

  // Auto-redirect to CV detail page after analysis
  useEffect(() => {
    if (analysisResult && parseResult?.cvId && redirectCountdown === null) {
      setRedirectCountdown(5);
    }
  }, [analysisResult, parseResult?.cvId, redirectCountdown]);

  useEffect(() => {
    if (redirectCountdown !== null && redirectCountdown > 0) {
      const timer = setTimeout(() => setRedirectCountdown(redirectCountdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (redirectCountdown === 0 && parseResult?.cvId) {
      router.push(`/cv/${parseResult.cvId}`);
    }
  }, [redirectCountdown, parseResult?.cvId, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/cv/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Upload failed");
      }

      const data = await response.json();
      setParseResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!parseResult?.cvId) return;

    setAnalyzing(true);
    setError(null);

    try {
      const response = await fetch("/api/cv/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId: parseResult.cvId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Analysis failed");
      }

      const data = await response.json();

      // Validate analysis result has required fields
      if (!data.analysis) {
        throw new Error("Analysis returned empty result");
      }

      // Ensure score exists and is valid
      if (data.analysis.score === null || data.analysis.score === undefined) {
        console.warn("Analysis completed but score is missing");
      }

      setAnalysisResult(data.analysis);
    } catch (err: any) {
      setError(err.message || "Failed to analyze CV. Please try again.");
      // Allow retry by not clearing parseResult
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            CV Review & Analysis
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Upload your resume to get instant AI analysis and feedback
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow px-6 py-8">
          {!parseResult ? (
            <form onSubmit={handleUpload} className="space-y-6">
              <div className="flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 dark:border-gray-600 border-dashed rounded-md hover:border-blue-400 transition-colors">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600 dark:text-gray-400">
                    <label
                      htmlFor="file-upload"
                      className="relative cursor-pointer bg-white dark:bg-gray-800 rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
                    >
                      <span>Upload a file</span>
                      <input
                        id="file-upload"
                        name="file-upload"
                        type="file"
                        className="sr-only"
                        accept=".pdf,.docx,.txt"
                        onChange={handleFileChange}
                      />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-gray-500">
                    PDF, DOCX, TXT up to 10MB
                  </p>
                </div>
              </div>

              {file && (
                <div className="flex items-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-md">
                  <FileText className="h-5 w-5 text-blue-500 mr-3" />
                  <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                    {file.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="ml-auto text-sm text-red-500 hover:text-red-700 dark:hover:text-red-400"
                  >
                    Remove
                  </button>
                </div>
              )}

              {error && (
                <div className="flex items-center p-4 bg-red-50 dark:bg-red-900/20 rounded-md text-red-700 dark:text-red-300">
                  <AlertCircle className="h-5 w-5 mr-2" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!file || uploading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-300 dark:disabled:bg-blue-800"
              >
                {uploading ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                    Parsing CV...
                  </>
                ) : (
                  "Upload & Parse CV"
                )}
              </button>
            </form>
          ) : !analysisResult ? (
            <div className="space-y-6">
              <div className="flex items-center justify-center p-6 bg-green-50 dark:bg-green-900/20 rounded-md text-green-700 dark:text-green-300">
                <CheckCircle className="h-8 w-8 mr-3" />
                <span className="text-lg font-medium">
                  CV Parsed Successfully!
                </span>
              </div>

              {
                parseResult?.parsed?.personalInfo ? (<div className="bg-gray-50 dark:bg-gray-700 rounded-md p-4">
                  <h3 className="text-md font-medium text-gray-900 dark:text-white mb-2">
                    Detected Info:
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    <strong className="text-gray-900 dark:text-white">Name:</strong>{" "}
                    {parseResult.parsed.personalInfo?.fullName || "N/A"}
                  </p>
                  <p className="text-gray-700 dark:text-gray-300">
                    <strong className="text-gray-900 dark:text-white">Email:</strong>{" "}
                    {parseResult.parsed.personalInfo?.email || "N/A"}
                  </p>
                  <p className="text-gray-700 dark:text-gray-300">
                    <strong className="text-gray-900 dark:text-white">Skills:</strong>{" "}
                    {parseResult.parsed.skills?.length || 0} found
                  </p>
                </div>) : null
              }


              <div className="flex space-x-4">
                <button
                  onClick={() => {
                    setParseResult(null);
                    setFile(null);
                    setAnalysisResult(null);
                  }}
                  className="flex-1 py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
                >
                  Start Over
                </button>
                <button
                  onClick={handleAnalyze}
                  disabled={analyzing}
                  className="flex-1 flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 dark:disabled:bg-indigo-900"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                      Analyzing...
                    </>
                  ) : (
                    "Run Detailed Analysis"
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-center p-6 bg-indigo-50 dark:bg-indigo-900/20 rounded-md text-indigo-700 dark:text-indigo-300">
                <CheckCircle className="h-8 w-8 mr-3" />
                <span className="text-lg font-medium">Analysis Complete!</span>
              </div>

              {/* Auto-redirect notice */}
              {redirectCountdown !== null && redirectCountdown > 0 && (
                <div className="text-center text-sm text-gray-500 dark:text-gray-400">
                  Redirecting to full analysis in {redirectCountdown} seconds...
                  <button
                    onClick={() => setRedirectCountdown(null)}
                    className="ml-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 underline"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Overall Score</h2>
                  <span className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                    {analysisResult.score !== null && analysisResult.score !== undefined
                      ? `${analysisResult.score}/100`
                      : "Calculating..."}
                  </span>
                </div>

                <div className="border-t dark:border-gray-700 pt-4">
                  <h3 className="font-semibold mb-2 text-gray-900 dark:text-white">Summary</h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    {analysisResult.summary || "Analysis summary is being generated..."}
                  </p>
                </div>

                <div className="border-t dark:border-gray-700 pt-4">
                  <h3 className="font-semibold mb-2 text-red-600 dark:text-red-400">
                    Top Recommendations
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-gray-700 dark:text-gray-300">
                    {(() => {
                      try {
                        let recommendations: string[] = [];
                        if (typeof analysisResult.recommendations === "string") {
                          recommendations = JSON.parse(analysisResult.recommendations);
                        } else if (Array.isArray(analysisResult.recommendations)) {
                          recommendations = analysisResult.recommendations;
                        }
                        if (recommendations.length > 0) {
                          return recommendations.map((rec: string, i: number) => (
                            <li key={i}>{rec}</li>
                          ));
                        }
                        return <li>View full report for detailed recommendations.</li>;
                      } catch {
                        return <li>View full report for detailed recommendations.</li>;
                      }
                    })()}
                  </ul>
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={() => {
                    setRedirectCountdown(null);
                    router.push(`/cv/${parseResult.cvId}`);
                  }}
                  className="flex-1 flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  View Full Analysis
                </button>
                <button
                  onClick={() => {
                    setRedirectCountdown(null);
                    router.push("/dashboard");
                  }}
                  className="flex-1 flex justify-center py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
