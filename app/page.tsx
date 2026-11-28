"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import TopBar from "@/components/TopBar";
import Sidebar from "@/components/Sidebar";
import DocumentEditor from "@/components/DocumentEditor";

export default function Home() {
  const [userId, setUserId] = useState("u_alice");
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem("ajaia_user_id");
    if (savedUser) setUserId(savedUser);
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string, type: "success" | "error") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  const handleUserChange = useCallback((newUserId: string) => {
    setUserId(newUserId);
    localStorage.setItem("ajaia_user_id", newUserId);
    setActiveDocId(null);
    setRefreshKey((k) => k + 1);
  }, []);

  const handleGoHome = useCallback(() => {
    setActiveDocId(null);
  }, []);

  const handleNewDoc = useCallback(async () => {
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify({ title: "Untitled Document" }),
      });

      if (!res.ok) {
        showToast("Failed to create document", "error");
        return;
      }

      const doc = await res.json();
      setActiveDocId(doc.id);
      setRefreshKey((k) => k + 1);
      showToast("Document created", "success");
    } catch {
      showToast("Failed to create document", "error");
    }
  }, [userId, showToast]);

  const handleUpload = useCallback(
    async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch("/api/documents/upload", {
          method: "POST",
          headers: { "x-user-id": userId },
          body: formData,
        });

        const data = await res.json();

        if (!res.ok) {
          showToast(data.error || "Upload failed", "error");
          return;
        }

        setActiveDocId(data.id);
        setRefreshKey((k) => k + 1);
        showToast(`"${file.name}" uploaded successfully`, "success");
      } catch {
        showToast("Upload failed", "error");
      }
    },
    [userId, showToast]
  );

  const handleDocumentUpdate = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const handleDocumentDelete = useCallback(() => {
    setActiveDocId(null);
    setRefreshKey((k) => k + 1);
    showToast("Document deleted", "success");
  }, [showToast]);

  const handleSelectDoc = useCallback((id: string) => {
    setActiveDocId(id);
  }, []);

  return (
    <div className="flex flex-col h-screen bg-[#F3F4F5] text-[#1F2326]">
      <TopBar
        userId={userId}
        onUserChange={handleUserChange}
        onNewDoc={handleNewDoc}
        onUpload={handleUpload}
        onGoHome={handleGoHome}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          userId={userId}
          activeDocId={activeDocId}
          onSelectDoc={handleSelectDoc}
          onGoHome={handleGoHome}
          refreshKey={refreshKey}
        />

        {/* Main Content */}
        {activeDocId ? (
          <DocumentEditor
            key={activeDocId}
            documentId={activeDocId}
            userId={userId}
            onDocumentUpdate={handleDocumentUpdate}
            onDocumentDelete={handleDocumentDelete}
            onToast={showToast}
          />
        ) : (
          <main className="flex-1 flex items-center justify-center bg-[#F3F4F5] p-6">
            <div className="w-full max-w-md bg-white border border-[#E2E4E7] rounded-md px-8 py-9 text-center shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.04)]">
              <div className="w-11 h-11 bg-[#EBF3EE] border border-[#C3DFCE] rounded-md flex items-center justify-center mx-auto mb-5 text-[#17593A]">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h2 className="text-lg font-semibold tracking-tight text-[#1F2326]">
                Welcome to Ajaia Docs
              </h2>
              <p className="text-sm text-[#5C646C] mt-1.5 leading-relaxed">
                Create a new document, import an existing file, or select one from the sidebar.
              </p>
              <div className="flex items-center gap-2.5 justify-center mt-6">
                <button
                  type="button"
                  onClick={handleNewDoc}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#17593A] rounded-md hover:bg-[#11442C] transition-colors cursor-pointer"
                >
                  + New Document
                </button>
                <label className="px-4 py-2 text-xs font-medium text-[#1F2326] bg-white border border-[#E2E4E7] rounded-md hover:bg-[#F3F4F5] hover:border-[#CFD3D8] transition-colors cursor-pointer">
                  ↑ Upload File
                  <input
                    type="file"
                    accept=".txt,.md,.docx"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUpload(file);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </label>
              </div>
              <p className="text-[11px] text-[#7D858E] mt-5 pt-4 border-t border-[#E2E4E7]">
                Supports .txt, .md, and .docx files up to 2 MB
              </p>
            </div>
          </main>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60]">
          <div
            role="status"
            className={`toast px-3.5 py-2.5 rounded-md shadow-lg text-xs font-medium border ${
              toast.type === "success"
                ? "bg-[#17593A] text-white border-[#11442C]"
                : "bg-[#A63A2B] text-white border-[#8C2F22]"
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
