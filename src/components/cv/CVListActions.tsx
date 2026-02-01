"use client";

import { useState, useRef, useEffect } from "react";
import { MoreVertical, Pencil, Trash2, Eye, Star, Globe, RefreshCw, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import CVEditModal from "./CVEditModal";
import DeleteConfirmDialog from "./DeleteConfirmDialog";

interface CVListActionsProps {
  cv: {
    id: string;
    title: string | null;
    fileName: string;
    summary: string | null;
    isPrimary: boolean;
    isPublic: boolean;
  };
}

export default function CVListActions({ cv }: CVListActionsProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const handleReanalyze = async () => {
    setAnalyzing(true);
    setShowMenu(false);
    try {
      const response = await fetch("/api/cv/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId: cv.id, forceRefresh: true }),
      });

      if (response.ok) {
        router.refresh();
      } else {
        console.error("Re-analysis failed");
      }
    } catch (error) {
      console.error("Re-analysis failed:", error);
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleQuickAction = async (action: "primary" | "public") => {
    try {
      const response = await fetch(`/api/cv/${cv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [action === "primary" ? "isPrimary" : "isPublic"]:
            action === "primary" ? !cv.isPrimary : !cv.isPublic,
        }),
      });

      if (response.ok) {
        router.refresh();
      }
    } catch (error) {
      console.error(`Failed to toggle ${action}:`, error);
    }
    setShowMenu(false);
  };

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            setShowMenu(!showMenu);
          }}
          className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <MoreVertical className="h-5 w-5 text-gray-400" />
        </button>

        {showMenu && (
          <div className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white dark:bg-gray-800 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
            <div className="py-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  router.push(`/cv/${cv.id}`);
                }}
                className="flex w-full items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Eye className="mr-3 h-4 w-4" />
                View Details
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setShowMenu(false);
                  setShowEditModal(true);
                }}
                className="flex w-full items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Pencil className="mr-3 h-4 w-4" />
                Edit CV
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleReanalyze();
                }}
                disabled={analyzing}
                className="flex w-full items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="mr-3 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-3 h-4 w-4" />
                )}
                {analyzing ? "Analyzing..." : "Re-analyze"}
              </button>

              <div className="border-t border-gray-100 dark:border-gray-700" />

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleQuickAction("primary");
                }}
                className="flex w-full items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Star
                  className={`mr-3 h-4 w-4 ${
                    cv.isPrimary ? "fill-yellow-400 text-yellow-400" : ""
                  }`}
                />
                {cv.isPrimary ? "Remove Primary" : "Set as Primary"}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleQuickAction("public");
                }}
                className="flex w-full items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Globe
                  className={`mr-3 h-4 w-4 ${cv.isPublic ? "text-blue-500" : ""}`}
                />
                {cv.isPublic ? "Make Private" : "Make Public"}
              </button>

              <div className="border-t border-gray-100 dark:border-gray-700" />

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setShowMenu(false);
                  setShowDeleteDialog(true);
                }}
                className="flex w-full items-center px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <Trash2 className="mr-3 h-4 w-4" />
                Delete CV
              </button>
            </div>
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
        onDeleted={() => router.refresh()}
      />
    </>
  );
}
