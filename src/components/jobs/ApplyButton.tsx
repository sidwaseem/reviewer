"use client";

import { useState } from "react";
import { Loader2, CheckCircle, AlertCircle, FileText } from "lucide-react";
import { useRouter } from "next/navigation";

interface ApplyButtonProps {
  jobId: string;
  userCVs: Array<{ id: string; title?: string | null; createdAt: Date }>;
  hasApplied?: boolean;
}

export default function ApplyButton({ jobId, userCVs, hasApplied = false }: ApplyButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCV, setSelectedCV] = useState(userCVs[0]?.id || "");
  const [coverLetter, setCoverLetter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(hasApplied);
  const router = useRouter();

  const handleApply = async () => {
    if (!selectedCV) {
      setError("Please select a CV to apply with.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          cvId: selectedCV,
          coverLetter,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to submit application");
      }

      setSuccess(true);
      setIsOpen(false);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <button
        disabled
        className="w-full bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 py-3 rounded-md font-bold text-lg flex items-center justify-center gap-2 cursor-default border border-green-200 dark:border-green-800"
      >
        <CheckCircle className="w-5 h-5" />
        Applied
      </button>
    );
  }

  if (userCVs.length === 0) {
    return (
      <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/30 rounded-md border border-yellow-200 dark:border-yellow-800">
        <p className="text-yellow-800 dark:text-yellow-200 mb-2 font-medium">Upload a CV to apply</p>
        <button
          onClick={() => router.push("/cv/upload")}
          className="text-yellow-900 dark:text-yellow-100 underline hover:text-yellow-700 dark:hover:text-yellow-300"
        >
          Go to Upload
        </button>
      </div>
    );
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="w-full bg-blue-600 text-white py-3 rounded-md font-bold text-lg hover:bg-blue-700 transition-colors"
      >
        Apply Now
      </button>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-lg animate-in fade-in zoom-in duration-200">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Submit Application</h3>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 p-3 rounded-md mb-4 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Select CV
          </label>
          <div className="space-y-2">
            {userCVs.map((cv) => (
              <div
                key={cv.id}
                onClick={() => setSelectedCV(cv.id)}
                className={`flex items-center p-3 border rounded-md cursor-pointer transition-colors ${
                  selectedCV === cv.id
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-500"
                    : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
              >
                <input
                  type="radio"
                  name="cv"
                  checked={selectedCV === cv.id}
                  onChange={() => setSelectedCV(cv.id)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600 dark:bg-gray-800"
                />
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {cv.title || "Untitled CV"}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Uploaded {new Date(cv.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <FileText className="w-5 h-5 text-gray-400 dark:text-gray-500" />
              </div>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="coverLetter"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Cover Letter (Optional)
          </label>
          <textarea
            id="coverLetter"
            rows={4}
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
            placeholder="Why are you a good fit for this role?"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={() => setIsOpen(false)}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Submitting..." : "Submit Application"}
          </button>
        </div>
      </div>
    </div>
  );
}
