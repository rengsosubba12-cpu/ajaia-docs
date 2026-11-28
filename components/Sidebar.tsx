"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface SidebarProps {
  userId: string;
  activeDocId: string | null;
  onSelectDoc: (id: string) => void;
  onGoHome: () => void;
  refreshKey: number;
}

interface DocListItem {
  id: string;
  title: string;
  owner_id: string;
  source_filename: string | null;
  updated_at: string;
  owner_name?: string;
  permission?: string;
}

export default function Sidebar({
  userId,
  activeDocId,
  onSelectDoc,
  onGoHome,
  refreshKey,
}: SidebarProps) {
  const [owned, setOwned] = useState<DocListItem[]>([]);
  const [shared, setShared] = useState<DocListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const fetchRef = useRef(0);
  const loadedUserRef = useRef<string | null>(null);

  const fetchDocs = useCallback(async () => {
    const id = ++fetchRef.current;
    const isInitialForUser = loadedUserRef.current !== userId;
    if (isInitialForUser) {
      setIsLoading(true);
    }

    try {
      const res = await fetch("/api/documents", {
        headers: { "x-user-id": userId },
      });
      const data = await res.json();

      if (id !== fetchRef.current) return; // stale

      setOwned(data.owned || []);
      setShared(data.shared || []);
      loadedUserRef.current = userId;
    } catch {
      // silent
    } finally {
      if (id === fetchRef.current) setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs, refreshKey]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const docItem = (doc: DocListItem, showMeta?: boolean) => {
    const isActive = doc.id === activeDocId;
    return (
      <button
        type="button"
        key={doc.id}
        onClick={() => onSelectDoc(doc.id)}
        className={`w-full text-left px-3 py-2 rounded-r-md border-l-[3px] transition-colors cursor-pointer ${
          isActive
            ? "bg-[#EBF3EE] border-l-[#17593A] text-[#1F2326]"
            : "border-l-transparent text-[#1F2326] hover:bg-[#F3F4F5]"
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`text-[13px] truncate flex-1 ${
              isActive ? "font-semibold text-[#17593A]" : "font-medium text-[#1F2326]"
            }`}
          >
            {doc.title || "Untitled"}
          </span>
          {doc.source_filename && (
            <span className="text-[10px] px-1.5 py-0.5 bg-[#F3F4F5] border border-[#E2E4E7] text-[#5C646C] rounded flex-shrink-0">
              imported
            </span>
          )}
        </div>
        {showMeta && (
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-[11px] text-[#5C646C] truncate">
              {doc.owner_name}
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 border ${
                doc.permission === "editor"
                  ? "text-[#17593A] bg-[#EBF3EE] border-[#C3DFCE]"
                  : "text-[#A63A2B] bg-[#FDF1EF] border-[#E8B4AC]"
              }`}
            >
              {doc.permission === "editor" ? "Editor" : "Viewer"}
            </span>
          </div>
        )}
        <p className="text-[11px] text-[#7D858E] mt-0.5">
          {formatDate(doc.updated_at)}
        </p>
      </button>
    );
  };

  return (
    <aside className="w-64 bg-white border-r border-[#E2E4E7] flex flex-col h-full overflow-hidden flex-shrink-0">
      <div className="px-3.5 py-2.5 border-b border-[#E2E4E7] flex items-center justify-between">
        <h2 className="text-[11px] font-semibold text-[#5C646C] uppercase tracking-[0.06em]">
          Documents
        </h2>
        <button
          type="button"
          onClick={onGoHome}
          className={`text-[11px] font-medium px-2 py-0.5 rounded transition-colors cursor-pointer ${
            activeDocId
              ? "text-[#5C646C] hover:text-[#17593A] hover:bg-[#EBF3EE]"
              : "text-[#17593A] bg-[#EBF3EE]"
          }`}
          title="Return to Welcome screen"
        >
          ← Home
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-5">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-5 h-5 border-2 border-[#17593A] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* My Documents */}
            <div>
              <h3 className="text-[11px] font-semibold text-[#5C646C] uppercase tracking-[0.06em] px-2.5 mb-1.5">
                My Documents
              </h3>
              {owned.length === 0 ? (
                <p className="text-xs text-[#7D858E] px-2.5 py-1.5">
                  No documents yet
                </p>
              ) : (
                <div className="space-y-0.5">{owned.map((d) => docItem(d))}</div>
              )}
            </div>

            {/* Shared With Me */}
            {shared.length > 0 && (
              <div>
                <h3 className="text-[11px] font-semibold text-[#5C646C] uppercase tracking-[0.06em] px-2.5 mb-1.5">
                  Shared With Me
                </h3>
                <div className="space-y-0.5">
                  {shared.map((d) => docItem(d, true))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
