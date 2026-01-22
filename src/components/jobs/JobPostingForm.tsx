"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Briefcase,
  MapPin,
  DollarSign,
  CheckCircle,
  AlertCircle,
  Sparkles,
} from "lucide-react";

export default function JobPostingForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    employmentType: "FULL_TIME",
    experienceLevel: "Entry",
    location: "",
    isRemote: false,
    remoteType: "Fully Remote",
    salaryMin: "",
    salaryMax: "",
    salaryCurrency: "USD",
    requirements: "",
    responsibilities: "",
    qualifications: "",
  });

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleGenerate = async () => {
    if (!formData.title) {
      setError("Please enter a job title first to generate a description.");
      return;
    }

    setGenerating(true);
    setError(null);

    try {
      const res = await fetch("/api/jobs/generate-description", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: formData.title,
          experienceLevel: formData.experienceLevel,
          employmentType: formData.employmentType,
          location: formData.location,
          isRemote: formData.isRemote,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to generate job description");
      }

      const data = await res.json();

      // Format the structured data into markdown-like text
      const description = `${data.overview}\n\n${data.aboutRole?.summary || ""}\n\n${data.aboutRole?.impact || ""}`;

      const responsibilities =
        data.responsibilities
          ?.map(
            (cat: any) =>
              `### ${cat.category}\n${cat.items.map((item: string) => `- ${item}`).join("\n")}`,
          )
          .join("\n\n") || "";

      const requirements =
        [
          ...(data.requirements?.required || []).map(
            (cat: any) =>
              `### ${cat.category}\n${cat.items.map((item: string) => `- ${item}`).join("\n")}`,
          ),
          ...(data.requirements?.preferred || []).map(
            (cat: any) =>
              `### Preferred: ${cat.category}\n${cat.items.map((item: string) => `- ${item}`).join("\n")}`,
          ),
        ].join("\n\n") || "";

      const qualifications =
        (data.requirements?.bonusPoints || [])
          .map((item: string) => `- ${item}`)
          .join("\n") || "";

      setFormData((prev) => ({
        ...prev,
        description,
        responsibilities,
        requirements,
        qualifications,
      }));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Convert numeric strings to numbers
      const payload = {
        ...formData,
        salaryMin: formData.salaryMin
          ? parseInt(formData.salaryMin)
          : undefined,
        salaryMax: formData.salaryMax
          ? parseInt(formData.salaryMax)
          : undefined,
      };

      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        let errorMessage = data.error || "Failed to create job";
        if (data.details) {
          errorMessage += ": " + data.details.map((d: any) => d.message).join(", ");
        }
        throw new Error(errorMessage);
      }

      setSuccess(true);
      // Redirect after short delay
      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800">
        <CheckCircle className="w-12 h-12 text-green-500 dark:text-green-400 mb-4" />
        <h2 className="text-2xl font-bold text-green-800 dark:text-green-300">
          Job Posted Successfully!
        </h2>
        <p className="text-green-600 dark:text-green-400 mt-2">
          Redirecting you to dashboard...
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700"
    >
      <div className="border-b border-gray-200 dark:border-gray-700 pb-4 mb-4">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          Post a New Job
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Fill in the details to find your next great hire.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 p-4 rounded-md flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Basic Info */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
          Basic Information
        </h3>

        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Job Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            required
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Senior Frontend Engineer"
            minLength={3}
            className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="employmentType"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Employment Type
            </label>
            <select
              id="employmentType"
              name="employmentType"
              value={formData.employmentType}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            >
              <option value="FULL_TIME">Full Time</option>
              <option value="PART_TIME">Part Time</option>
              <option value="CONTRACT">Contract</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="FREELANCE">Freelance</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="experienceLevel"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Experience Level
            </label>
            <select
              id="experienceLevel"
              name="experienceLevel"
              value={formData.experienceLevel}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            >
              <option value="Entry">Entry Level</option>
              <option value="Mid">Mid Level</option>
              <option value="Senior">Senior Level</option>
              <option value="Lead">Lead / Manager</option>
              <option value="Executive">Executive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          Location
        </h3>

        <div className="flex items-center gap-2 mb-2">
          <input
            type="checkbox"
            id="isRemote"
            name="isRemote"
            checked={formData.isRemote}
            onChange={handleChange}
            className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 h-4 w-4 bg-white dark:bg-gray-900"
          />
          <label
            htmlFor="isRemote"
            className="text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            This is a remote position
          </label>
        </div>

        {formData.isRemote ? (
          <div>
            <label
              htmlFor="remoteType"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Remote Type
            </label>
            <select
              id="remoteType"
              name="remoteType"
              value={formData.remoteType}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            >
              <option value="Fully Remote">Fully Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Remote-first">Remote-first</option>
            </select>
          </div>
        ) : (
          <div>
            <label
              htmlFor="location"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Office Location
            </label>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="e.g. San Francisco, CA"
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
          </div>
        )}
      </div>

      {/* Compensation */}
      <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          Compensation
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="salaryMin"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Min Salary
            </label>
            <input
              type="number"
              id="salaryMin"
              name="salaryMin"
              value={formData.salaryMin}
              onChange={handleChange}
              placeholder="e.g. 80000"
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label
              htmlFor="salaryMax"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Max Salary
            </label>
            <input
              type="number"
              id="salaryMax"
              name="salaryMax"
              value={formData.salaryMax}
              onChange={handleChange}
              placeholder="e.g. 120000"
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label
              htmlFor="salaryCurrency"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Currency
            </label>
            <select
              id="salaryCurrency"
              name="salaryCurrency"
              value={formData.salaryCurrency}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="CAD">CAD ($)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Job Details
          </h3>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {generating ? "Generating..." : "Generate with AI"}
          </button>
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Job Description <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            name="description"
            required
            rows={6}
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe the role, team, and company..."
            minLength={10}
            className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="requirements"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Requirements
          </label>
          <textarea
            id="requirements"
            name="requirements"
            rows={4}
            value={formData.requirements}
            onChange={handleChange}
            placeholder="List key requirements..."
            className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="responsibilities"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Responsibilities
          </label>
          <textarea
            id="responsibilities"
            name="responsibilities"
            rows={4}
            value={formData.responsibilities}
            onChange={handleChange}
            placeholder="List key responsibilities..."
            className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
          />
        </div>
      </div>

      <div className="pt-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? "Posting..." : "Post Job"}
        </button>
      </div>
    </form>
  );
}
