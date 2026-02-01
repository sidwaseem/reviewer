"use client";

import { useState, useRef } from "react";
import {
  FileText,
  Cpu,
  Code,
  AlignLeft,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Briefcase,
  XCircle,
  Pencil,
  Trash2,
  Star,
  Globe,
  Upload,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import CVMatchesView from "./CVMatchesView";
import CVEditModal from "./CVEditModal";
import DeleteConfirmDialog from "./DeleteConfirmDialog";

interface CVDetailViewProps {
  cv: any;
}

export default function CVDetailView({ cv }: CVDetailViewProps) {
  const searchParams = useSearchParams();
  const matchJobId = searchParams.get("matchJob");

  const [activeTab, setActiveTab] = useState(
    matchJobId ? "matches" : "analysis",
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [extractingSkills, setExtractingSkills] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showReuploadConfirm, setShowReuploadConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const parsedData = cv.parsedData ? JSON.parse(cv.parsedData) : null;
  const latestAnalysis = cv.analyses?.[0];
  const skills = cv.skills || [];

  const handleAnalyze = async (forceRefresh = false) => {
    setAnalyzing(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch("/api/cv/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId: cv.id, forceRefresh }),
      });

      if (response.ok) {
        setSuccess("Analysis completed successfully!");
        router.refresh();
      } else {
        const data = await response.json();
        setError(data.error || "Analysis failed. Please try again.");
      }
    } catch (error) {
      console.error("Analysis failed", error);
      setError("An unexpected error occurred during analysis.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReupload = async (file: File) => {
    setUploading(true);
    setError(null);
    setSuccess(null);
    setShowReuploadConfirm(false);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("cvId", cv.id); // Link to existing CV for replacement
      formData.append("forceReparse", "true");

      const response = await fetch("/api/cv/upload", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        setSuccess("CV re-uploaded successfully! Running analysis...");
        // Trigger re-analysis after upload
        await handleAnalyze(true);
        router.refresh();
      } else {
        const data = await response.json();
        setError(data.error || "Upload failed. Please try again.");
      }
    } catch (error) {
      console.error("Upload failed", error);
      setError("An unexpected error occurred during upload.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
      if (!allowedTypes.includes(file.type)) {
        setError("Please upload a PDF, DOCX, or TXT file.");
        return;
      }
      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB.");
        return;
      }
      setShowReuploadConfirm(true);
    }
  };

  const confirmReupload = () => {
    const file = fileInputRef.current?.files?.[0];
    if (file) {
      handleReupload(file);
    }
  };

  const handleExtractSkills = async () => {
    setExtractingSkills(true);
    setError(null);
    try {
      const response = await fetch("/api/cv/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId: cv.id }),
      });

      if (response.ok) {
        router.refresh();
      } else {
        const data = await response.json();
        setError(data.error || "Skills extraction failed. Please try again.");
      }
    } catch (error) {
      console.error("Skills extraction failed", error);
      setError("An unexpected error occurred during skills extraction.");
    } finally {
      setExtractingSkills(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Link
                href="/dashboard"
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mr-4"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {cv.title || parsedData?.personalInfo?.fullName || cv.fileName}
              </h1>
              {cv.isPrimary && (
                <span className="ml-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300">
                  <Star className="h-3 w-3 mr-1" />
                  Primary
                </span>
              )}
              {cv.isPublic && (
                <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                  <Globe className="h-3 w-3 mr-1" />
                  Public
                </span>
              )}
              <span
                className={`ml-3 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  latestAnalysis
                    ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
                    : "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300"
                }`}
              >
                {latestAnalysis ? "Analyzed" : "Pending Analysis"}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              {/* Hidden file input for re-upload */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center px-3 py-1.5 border border-indigo-300 dark:border-indigo-600 shadow-sm text-sm font-medium rounded-md text-indigo-700 dark:text-indigo-300 bg-white dark:bg-gray-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="animate-spin h-4 w-4 mr-1.5" />
                ) : (
                  <Upload className="h-4 w-4 mr-1.5" />
                )}
                {uploading ? "Uploading..." : "Re-upload"}
              </button>
              <button
                onClick={() => handleAnalyze(true)}
                disabled={analyzing}
                className="inline-flex items-center px-3 py-1.5 border border-green-300 dark:border-green-600 shadow-sm text-sm font-medium rounded-md text-green-700 dark:text-green-300 bg-white dark:bg-gray-700 hover:bg-green-50 dark:hover:bg-green-900/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="animate-spin h-4 w-4 mr-1.5" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-1.5" />
                )}
                {analyzing ? "Analyzing..." : "Re-analyze"}
              </button>
              <button
                onClick={() => setShowEditModal(true)}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <Pencil className="h-4 w-4 mr-1.5" />
                Edit
              </button>
              <button
                onClick={() => setShowDeleteDialog(true)}
                className="inline-flex items-center px-3 py-1.5 border border-red-300 dark:border-red-600 shadow-sm text-sm font-medium rounded-md text-red-700 dark:text-red-300 bg-white dark:bg-gray-700 hover:bg-red-50 dark:hover:bg-red-900/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                <Trash2 className="h-4 w-4 mr-1.5" />
                Delete
              </button>
            </div>
          </div>

          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab("analysis")}
              className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                activeTab === "analysis"
                  ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <Cpu className="h-4 w-4 mr-2" />
              AI Analysis
            </button>
            <button
              onClick={() => setActiveTab("skills")}
              className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                activeTab === "skills"
                  ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <Code className="h-4 w-4 mr-2" />
              Skills
            </button>
            <button
              onClick={() => setActiveTab("matches")}
              className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                activeTab === "matches"
                  ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <Briefcase className="h-4 w-4 mr-2" />
              Matches
            </button>
            {/* <button
              onClick={() => setActiveTab("parsed")}
              className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                activeTab === "parsed"
                  ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <FileText className="h-4 w-4 mr-2" />
              Parsed Data
            </button> 
            <button
              onClick={() => setActiveTab("raw")}
              className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                activeTab === "raw"
                  ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <AlignLeft className="h-4 w-4 mr-2" />
              Raw Text
            </button>*/}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Message */}
        {success && (
          <div className="rounded-md bg-green-50 dark:bg-green-900/50 p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <CheckCircle className="h-5 w-5 text-green-400" aria-hidden="true" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-800 dark:text-green-200">
                  {success}
                </p>
              </div>
              <div className="ml-auto pl-3">
                <button
                  type="button"
                  onClick={() => setSuccess(null)}
                  className="inline-flex rounded-md bg-green-50 dark:bg-green-900/50 p-1.5 text-green-500 hover:bg-green-100 dark:hover:bg-green-900"
                >
                  <span className="sr-only">Dismiss</span>
                  <XCircle className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="rounded-md bg-red-50 dark:bg-red-900/50 p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <XCircle className="h-5 w-5 text-red-400" aria-hidden="true" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                  Error
                </h3>
                <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                  <p>{error}</p>
                </div>
              </div>
              <div className="ml-auto pl-3">
                <div className="-mx-1.5 -my-1.5">
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    className="inline-flex rounded-md bg-red-50 dark:bg-red-900/50 p-1.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-900 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 focus:ring-offset-red-50"
                  >
                    <span className="sr-only">Dismiss</span>
                    <XCircle className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Re-upload Confirmation Dialog */}
        {showReuploadConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Replace CV?
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                This will replace the current CV file with the new one. The existing analysis, skills, and job matches will be cleared and regenerated.
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-6">
                <strong>File:</strong> {fileInputRef.current?.files?.[0]?.name}
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowReuploadConfirm(false);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmReupload}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700"
                >
                  Replace CV
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Analysis Tab */}
        {activeTab === "analysis" && (
          <div className="space-y-6">
            {latestAnalysis && (
              <div className="flex justify-end">
                <button
                  onClick={() => handleAnalyze(false)}
                  disabled={analyzing}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {analyzing ? (
                    <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                  ) : (
                    <Cpu className="-ml-1 mr-2 h-4 w-4" />
                  )}
                  {analyzing ? "Analyzing..." : "Regenerate Analysis"}
                </button>
              </div>
            )}
            {!latestAnalysis ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
                <Cpu className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No Analysis Yet
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6">
                  Run AI analysis to get scores, insights, and recommendations.
                </p>
                <button
                  onClick={() => handleAnalyze(false)}
                  disabled={analyzing}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 dark:disabled:bg-indigo-900"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                      Analyzing...
                    </>
                  ) : (
                    "Run AI Analysis"
                  )}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                      Executive Summary
                    </h3>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      {latestAnalysis.summary || (
                        <span className="text-gray-400 italic">
                          Summary not available. Try re-analyzing the CV.
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                      Recommendations
                    </h3>
                    <ul className="space-y-3">
                      {(() => {
                        try {
                          const recs =
                            typeof latestAnalysis.recommendations === "string"
                              ? JSON.parse(latestAnalysis.recommendations)
                              : latestAnalysis.recommendations || [];
                          return Array.isArray(recs) ? (
                            recs.map((rec: string, i: number) => (
                              <li key={i} className="flex items-start">
                                <AlertCircle className="h-5 w-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
                                <span className="text-gray-700 dark:text-gray-300">
                                  {rec}
                                </span>
                              </li>
                            ))
                          ) : (
                            <p className="text-gray-500 dark:text-gray-400">
                              No specific recommendations found.
                            </p>
                          );
                        } catch (e) {
                          return (
                            <p className="text-red-500">
                              Error loading recommendations.
                            </p>
                          );
                        }
                      })()}
                    </ul>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      Overall Score
                    </h3>
                    <div className="flex items-end">
                      {latestAnalysis.score != null ? (
                        <>
                          <span className="text-5xl font-bold text-indigo-600 dark:text-indigo-400">
                            {typeof latestAnalysis.score === "number"
                              ? latestAnalysis.score.toFixed(0)
                              : latestAnalysis.score}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400 mb-2 ml-1">
                            /100
                          </span>
                        </>
                      ) : (
                        <span className="text-gray-400 italic">
                          Score not available
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      Details
                    </h3>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-gray-500 dark:text-gray-400">
                          Model
                        </dt>
                        <dd className="font-medium text-gray-900 dark:text-white">
                          -
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500 dark:text-gray-400">
                          Date
                        </dt>
                        <dd className="font-medium text-gray-900 dark:text-white">
                          {new Date(
                            latestAnalysis.createdAt,
                          ).toLocaleDateString()}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Skills Tab */}
        {activeTab === "skills" && (
          <div className="space-y-6">
            {skills.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
                <Code className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No Structured Skills
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6">
                  Extract structured skills to improve job matching.
                </p>
                <button
                  onClick={handleExtractSkills}
                  disabled={extractingSkills}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 dark:disabled:bg-indigo-900"
                >
                  {extractingSkills ? (
                    <>
                      <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                      Extracting...
                    </>
                  ) : (
                    "Extract Skills"
                  )}
                </button>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                    Extracted Skills ({skills.length})
                  </h3>
                </div>
                <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                  {skills.map((skillItem: any) => (
                    <li
                      key={skillItem.id}
                      className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 truncate">
                            {skillItem.skill.name}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {skillItem.skill.category || "Uncategorized"}
                          </p>
                        </div>
                        <div className="flex items-center">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                            {skillItem.level}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Matches Tab */}
        {activeTab === "matches" && (
          <CVMatchesView cvId={cv.id} initialMatches={cv.jobMatches} />
        )}

        {/* Parsed Data Tab */}
        {activeTab === "parsed" && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 overflow-auto">
            <pre className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
              {JSON.stringify(parsedData, null, 2)}
            </pre>
          </div>
        )}

        {/* Raw Text Tab */}
        {activeTab === "raw" && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <pre className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-mono">
              {cv.rawText}
            </pre>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <CVEditModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        cv={{
          id: cv.id,
          title: cv.title,
          summary: cv.summary,
          isPrimary: cv.isPrimary,
          isPublic: cv.isPublic,
        }}
        onSave={() => router.refresh()}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        cvId={cv.id}
        cvTitle={cv.title || cv.fileName}
        onDeleted={() => router.push("/dashboard")}
      />
    </div>
  );
}
