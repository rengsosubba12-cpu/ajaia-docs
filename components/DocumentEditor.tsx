"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";
import FormatToolbar from "./FormatToolbar";
import ShareModal from "./ShareModal";
import { htmlToMarkdown } from "@/lib/html-to-markdown";

interface DocumentEditorProps {
  documentId: string;
  userId: string;
  onDocumentUpdate: () => void;
  onDocumentDelete: () => void;
  onToast?: (message: string, type: "success" | "error") => void;
}

interface DocumentData {
  id: string;
  title: string;
  content_html: string;
  owner_id: string;
  source_filename: string | null;
  permission: "owner" | "editor" | "viewer";
  owner: { id: string; name: string; email?: string };
  shares: Array<{
    user_id: string;
    permission: string;
    user: { id: string; name: string; email?: string };
  }>;
}

type SaveStatus = "saved" | "saving" | "unsaved" | "readonly" | "error";

export default function DocumentEditor({
  documentId,
  userId,
  onDocumentUpdate,
  onDocumentDelete,
  onToast,
}: DocumentEditorProps) {
  const [doc, setDoc] = useState<DocumentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [showShareModal, setShowShareModal] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [error, setError] = useState("");

  const editorRef = useRef<HTMLDivElement>(null);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const contentRef = useRef("");
  const loadedDocIdRef = useRef<string | null>(null);

  // Fetch document data
  const fetchDocument = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
        setError("");
      }

      try {
        const res = await fetch(`/api/documents/${documentId}`, {
          headers: { "x-user-id": userId },
        });

        if (!res.ok) {
          if (!silent) {
            if (res.status === 403) {
              setError("You don't have access to this document.");
            } else {
              setError("Failed to load document.");
            }
          }
          return;
        }

        const data = await res.json();
        setDoc(data);

        if (!silent) {
          contentRef.current = data.content_html || "";
          loadedDocIdRef.current = null;
          if (data.permission === "viewer") {
            setSaveStatus("readonly");
          } else {
            setSaveStatus("saved");
          }
        }
      } catch {
        if (!silent) {
          setError("Failed to load document.");
        }
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [documentId, userId]
  );

  useEffect(() => {
    fetchDocument(false);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [fetchDocument]);

  // Populate editor canvas once per loaded document (do not clobber edits on share/title refreshes)
  useEffect(() => {
    if (doc && editorRef.current && loadedDocIdRef.current !== doc.id) {
      editorRef.current.innerHTML = doc.content_html || "";
      loadedDocIdRef.current = doc.id;
    }
  }, [doc]);

  // Save function
  const saveContent = useCallback(
    async (html: string) => {
      if (!doc || doc.permission === "viewer") return;

      setSaveStatus("saving");

      try {
        const res = await fetch(`/api/documents/${documentId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": userId,
          },
          body: JSON.stringify({ content_html: html }),
        });

        if (!res.ok) {
          setSaveStatus("error");
          return;
        }

        setSaveStatus("saved");
        onDocumentUpdate();
      } catch {
        setSaveStatus("error");
      }
    },
    [doc, documentId, userId, onDocumentUpdate]
  );

  // Handle editor input with debounced autosave
  const handleInput = useCallback(() => {
    if (!editorRef.current || !doc || doc.permission === "viewer") return;

    const html = editorRef.current.innerHTML;
    contentRef.current = html;
    setSaveStatus("unsaved");

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      saveContent(html);
    }, 800);
  }, [doc, saveContent]);

  // Manual save
  const handleManualSave = useCallback(() => {
    if (!editorRef.current || !doc || doc.permission === "viewer") return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    saveContent(editorRef.current.innerHTML);
  }, [doc, saveContent]);

  // Rename (owner only)
  const handleRename = useCallback(async () => {
    if (!doc || doc.permission !== "owner" || !titleDraft.trim()) {
      setIsEditingTitle(false);
      return;
    }

    try {
      const res = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify({ title: titleDraft.trim() }),
      });

      if (res.ok) {
        setDoc((prev) => (prev ? { ...prev, title: titleDraft.trim() } : prev));
        onDocumentUpdate();
      }
    } catch {
      // silent
    }

    setIsEditingTitle(false);
  }, [doc, documentId, userId, titleDraft, onDocumentUpdate]);

  // Delete (owner only)
  const handleDelete = useCallback(async () => {
    if (!doc || doc.permission !== "owner") return;
    if (!confirm("Delete this document permanently?")) return;

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }

    try {
      const res = await fetch(`/api/documents/${documentId}`, {
        method: "DELETE",
        headers: { "x-user-id": userId },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        onToast?.(data.error || "Failed to delete document", "error");
        return;
      }

      onDocumentDelete();
    } catch {
      onToast?.("Failed to delete document", "error");
    }
  }, [doc, documentId, userId, onDocumentDelete, onToast]);

  // Export as Markdown
  const handleExportMd = useCallback(() => {
    if (!editorRef.current || !doc) return;
    const md = htmlToMarkdown(editorRef.current.innerHTML);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title || "document"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [doc]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#F3F4F5]">
        <div className="w-7 h-7 border-2 border-[#17593A] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#F3F4F5] p-6">
        <div className="bg-white border border-[#E8B4AC] rounded-md px-6 py-4 text-center">
          <p className="text-[#A63A2B] text-sm font-medium">{error}</p>
        </div>
      </div>
    );
  }

  if (!doc) return null;

  const isViewer = doc.permission === "viewer";
  const isOwner = doc.permission === "owner";
  const isDirty = saveStatus === "unsaved" || saveStatus === "error";

  const saveStatusLabel: Record<SaveStatus, { text: string; color: string; dot: string }> = {
    saved: { text: "Saved", color: "text-[#17593A]", dot: "bg-[#17593A]" },
    saving: { text: "Saving...", color: "text-[#5C646C]", dot: "bg-[#858D95]" },
    unsaved: { text: "Unsaved changes", color: "text-[#9A6700]", dot: "bg-[#D97706]" },
    readonly: { text: "Read-only", color: "text-[#A63A2B]", dot: "bg-[#A63A2B]" },
    error: { text: "Save failed", color: "text-[#A63A2B]", dot: "bg-[#A63A2B]" },
  };

  const status = saveStatusLabel[saveStatus];

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Viewer Banner */}
      {isViewer && (
        <div className="bg-[#FDF1EF] border-b border-[#E8B4AC] px-6 py-2 flex items-center gap-2">
          <svg
            className="w-3.5 h-3.5 text-[#A63A2B] flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
          <span className="text-[#A63A2B] text-xs font-medium">
            Read-only — You have viewer access to this document
          </span>
        </div>
      )}

      {/* Document Header */}
      <div className="bg-white border-b border-[#E2E4E7] px-6 py-2.5 flex items-center justify-between gap-4">
        {/* Title & Status */}
        <div className="flex-1 min-w-0">
          {isEditingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={handleRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleRename();
                if (e.key === "Escape") setIsEditingTitle(false);
              }}
              className="text-lg font-semibold tracking-tight text-[#1F2326] bg-transparent border-b-2 border-[#17593A] outline-none w-full py-0.5"
            />
          ) : (
            <h1
              className={`text-lg font-semibold tracking-tight text-[#1F2326] truncate ${
                isOwner ? "cursor-pointer hover:text-[#17593A] transition-colors" : ""
              }`}
              onClick={() => {
                if (isOwner) {
                  setTitleDraft(doc.title);
                  setIsEditingTitle(true);
                }
              }}
              title={isOwner ? "Click to rename" : undefined}
            >
              {doc.title || "Untitled"}
            </h1>
          )}
          <div className="flex items-center gap-2 mt-0.5">
            {doc.source_filename && (
              <span className="text-[10px] px-1.5 py-0.5 bg-[#F3F4F5] border border-[#E2E4E7] text-[#5C646C] rounded font-medium">
                {doc.source_filename}
              </span>
            )}
            <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${status.color}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
              {status.text}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {!isViewer && (
            <button
              type="button"
              onClick={handleManualSave}
              disabled={!isDirty}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                isDirty
                  ? "bg-[#17593A] text-white border-[#17593A] hover:bg-[#11442C] cursor-pointer"
                  : "bg-white text-[#858D95] border-[#E2E4E7] cursor-not-allowed"
              }`}
            >
              Save
            </button>
          )}

          <button
            type="button"
            onClick={handleExportMd}
            className="px-3 py-1.5 text-xs font-medium text-[#1F2326] bg-white border border-[#E2E4E7] rounded-md hover:bg-[#F3F4F5] hover:border-[#CFD3D8] transition-colors cursor-pointer"
            title="Export as Markdown"
          >
            Export .md
          </button>

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#17593A] border border-[#17593A] rounded-md hover:bg-[#11442C] transition-colors cursor-pointer"
          >
            Share
          </button>

          {isOwner && (
            <>
              <div className="w-px h-4 bg-[#E2E4E7] mx-0.5" />
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#A63A2B] border border-[#A63A2B] rounded-md hover:bg-[#8C2F22] transition-colors cursor-pointer"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {/* Format Toolbar */}
      <FormatToolbar editorRef={editorRef} disabled={isViewer} />

      {/* Editor Canvas */}
      <div className="flex-1 overflow-y-auto bg-[#F3F4F5] px-6 py-8">
        <div className="max-w-[780px] mx-auto">
          <div className="paper-sheet bg-white rounded-md border border-[#E2E4E7] min-h-[720px]">
            <div
              ref={editorRef}
              contentEditable={!isViewer}
              suppressContentEditableWarning
              onInput={handleInput}
              className="editor-canvas p-12"
              data-placeholder={isViewer ? "" : "Start typing..."}
            />
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <ShareModal
          documentId={doc.id}
          userId={userId}
          isOwner={isOwner}
          owner={doc.owner}
          shares={doc.shares}
          onClose={() => setShowShareModal(false)}
          onUpdate={() => {
            fetchDocument(true);
            onDocumentUpdate();
          }}
          onToast={onToast}
        />
      )}
    </div>
  );
}
