"use client";

import { useState, useEffect, useRef, useMemo } from "react";

interface ShareModalProps {
  documentId: string;
  userId: string;
  isOwner: boolean;
  owner: { id: string; name: string; email?: string };
  shares: Array<{
    user_id: string;
    permission: string;
    user: { id: string; name: string; email?: string };
  }>;
  onClose: () => void;
  onUpdate: () => void;
  onToast?: (message: string, type: "success" | "error") => void;
}

interface User {
  id: string;
  name: string;
  email: string;
  role_title: string;
}

export default function ShareModal({
  documentId,
  userId,
  isOwner,
  owner,
  shares,
  onClose,
  onUpdate,
  onToast,
}: ShareModalProps) {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [localShares, setLocalShares] = useState(shares);
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedPermission, setSelectedPermission] = useState("editor");
  const [isLoading, setIsLoading] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [localToast, setLocalToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const localToastTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setLocalShares(shares);
  }, [shares]);

  useEffect(() => {
    return () => {
      if (localToastTimerRef.current) clearTimeout(localToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    fetch("/api/users", { headers: { "x-user-id": userId } })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setAllUsers(data);
        }
      })
      .catch(() => setError("Failed to load users"));
  }, [userId]);

  const availableUsers = useMemo(() => {
    const sharedIds = new Set(localShares.map((s) => s.user_id));
    return allUsers.filter((u) => u.id !== owner.id && !sharedIds.has(u.id));
  }, [allUsers, localShares, owner.id]);

  useEffect(() => {
    if (availableUsers.length === 0) {
      setSelectedUser("");
    } else if (!availableUsers.some((u) => u.id === selectedUser)) {
      setSelectedUser(availableUsers[0].id);
    }
  }, [availableUsers, selectedUser]);

  const notify = (message: string, type: "success" | "error") => {
    if (onToast) {
      onToast(message, type);
      return;
    }
    if (localToastTimerRef.current) clearTimeout(localToastTimerRef.current);
    setLocalToast({ message, type });
    localToastTimerRef.current = setTimeout(() => setLocalToast(null), 3000);
  };

  const handleShare = async () => {
    if (!selectedUser) return;
    setIsLoading(true);
    setError("");

    const addedUser = availableUsers.find((u) => u.id === selectedUser);

    try {
      const res = await fetch(`/api/documents/${documentId}/share`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify({
          user_id: selectedUser,
          permission: selectedPermission,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to share");
        return;
      }

      if (addedUser) {
        setLocalShares((prev) => [
          ...prev,
          {
            user_id: addedUser.id,
            permission: selectedPermission,
            user: { id: addedUser.id, name: addedUser.name, email: addedUser.email },
          },
        ]);
      }

      onUpdate();
      notify(
        `Shared with ${addedUser?.name || "user"} as ${
          selectedPermission === "editor" ? "Editor" : "Viewer"
        }`,
        "success"
      );
    } catch {
      setError("Failed to share document");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = async (
    targetUserId: string,
    targetUserName: string,
    newPermission: "editor" | "viewer"
  ) => {
    if (!isOwner) return;

    const previousShares = localShares;
    setError("");
    setUpdatingUserId(targetUserId);
    setLocalShares((prev) =>
      prev.map((s) =>
        s.user_id === targetUserId ? { ...s, permission: newPermission } : s
      )
    );

    try {
      const res = await fetch(`/api/documents/${documentId}/share`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify({
          user_id: targetUserId,
          permission: newPermission,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setLocalShares(previousShares);
        const msg = data.error || "Failed to update permission";
        setError(msg);
        notify(msg, "error");
        return;
      }

      onUpdate();
      notify(
        `Updated ${targetUserName} to ${newPermission === "editor" ? "Editor" : "Viewer"}`,
        "success"
      );
    } catch {
      setLocalShares(previousShares);
      setError("Failed to update permission");
      notify("Failed to update permission", "error");
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleRevoke = async (targetUserId: string, targetUserName: string) => {
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/documents/${documentId}/share?user_id=${targetUserId}`,
        {
          method: "DELETE",
          headers: { "x-user-id": userId },
        }
      );

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to revoke access");
        return;
      }

      setLocalShares((prev) => prev.filter((s) => s.user_id !== targetUserId));
      onUpdate();
      notify(`Removed ${targetUserName}'s access`, "success");
    } catch {
      setError("Failed to revoke access");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#1F2326]/45 flex items-center justify-center z-50">
      <div className="bg-white border border-[#E2E4E7] rounded-md shadow-[0_12px_36px_rgba(0,0,0,0.16)] w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E4E7]">
          <h2 className="text-base font-semibold text-[#1F2326] tracking-tight">
            Share Document
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#5C646C] hover:text-[#1F2326] hover:bg-[#F3F4F5] w-7 h-7 rounded flex items-center justify-center transition-colors text-sm cursor-pointer"
            aria-label="Close share dialog"
          >
            ✕
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Owner */}
          <div>
            <p className="text-[11px] font-semibold text-[#5C646C] uppercase tracking-[0.06em] mb-2">
              Owner
            </p>
            <div className="flex items-center gap-3 p-2.5 bg-[#F3F4F5] border border-[#E2E4E7] rounded-md">
              <div className="w-7 h-7 rounded-full bg-[#17593A] text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
                {owner.name?.charAt(0) || "?"}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#1F2326] truncate">
                  {owner.name}
                </p>
                {owner.email && (
                  <p className="text-[11px] text-[#5C646C] truncate">{owner.email}</p>
                )}
              </div>
              <span className="ml-auto text-[11px] font-medium text-[#17593A] bg-[#EBF3EE] border border-[#C3DFCE] px-2 py-0.5 rounded flex-shrink-0">
                Owner
              </span>
            </div>
          </div>

          {/* Shared Users */}
          {localShares.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-[#5C646C] uppercase tracking-[0.06em] mb-2">
                Shared With
              </p>
              <div className="space-y-1.5">
                {localShares.map((share) => {
                  const isRowBusy = updatingUserId === share.user_id || isLoading;
                  const isViewerRole = share.permission === "viewer";

                  return (
                    <div
                      key={share.user_id}
                      className="flex items-center gap-2.5 p-2.5 bg-[#F3F4F5] border border-[#E2E4E7] rounded-md"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#2C3034] text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
                        {share.user.name?.charAt(0) || "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-[#1F2326] truncate">
                          {share.user.name}
                        </p>
                        {share.user.email && (
                          <p className="text-[11px] text-[#5C646C] truncate">
                            {share.user.email}
                          </p>
                        )}
                      </div>
                      <select
                        aria-label={`Role for ${share.user.name}`}
                        value={share.permission}
                        disabled={!isOwner || isRowBusy}
                        onChange={(e) =>
                          handleRoleChange(
                            share.user_id,
                            share.user.name,
                            e.target.value as "editor" | "viewer"
                          )
                        }
                        className={`px-2 py-1 text-xs font-medium rounded border transition-colors focus:outline-none ${
                          isViewerRole
                            ? "text-[#A63A2B] bg-[#FDF1EF] border-[#E8B4AC]"
                            : "text-[#17593A] bg-[#EBF3EE] border-[#C3DFCE]"
                        } ${
                          !isOwner || isRowBusy
                            ? "opacity-75 cursor-not-allowed"
                            : "cursor-pointer hover:brightness-95"
                        }`}
                      >
                        <option value="editor" className="bg-white text-[#1F2326]">
                          Editor
                        </option>
                        <option value="viewer" className="bg-white text-[#1F2326]">
                          Viewer
                        </option>
                      </select>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => handleRevoke(share.user_id, share.user.name)}
                          disabled={isRowBusy}
                          className="px-2 py-1 text-xs font-medium text-[#A63A2B] hover:text-[#8C2F22] hover:bg-[#FDF1EF] rounded transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add Share (owner only) */}
          {isOwner && availableUsers.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-[#5C646C] uppercase tracking-[0.06em] mb-2">
                Add People
              </p>
              <div className="flex items-center gap-2">
                <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-[#E2E4E7] rounded-md bg-white text-[#1F2326] focus:outline-none focus:border-[#17593A]"
                >
                  {availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
                <select
                  value={selectedPermission}
                  onChange={(e) => setSelectedPermission(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#E2E4E7] rounded-md bg-white text-[#1F2326] focus:outline-none focus:border-[#17593A]"
                >
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
                <button
                  type="button"
                  onClick={handleShare}
                  disabled={isLoading || !selectedUser}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#17593A] rounded-md hover:bg-[#11442C] transition-colors disabled:opacity-50 cursor-pointer flex-shrink-0"
                >
                  Share
                </button>
              </div>
            </div>
          )}

          {/* Fallback local toast if parent did not pass onToast */}
          {localToast && (
            <p
              role="status"
              className={`text-xs font-medium px-3 py-2 rounded-md border ${
                localToast.type === "success"
                  ? "text-[#17593A] bg-[#EBF3EE] border-[#C3DFCE]"
                  : "text-[#A63A2B] bg-[#FDF1EF] border-[#E8B4AC]"
              }`}
            >
              {localToast.message}
            </p>
          )}

          {/* Error */}
          {error && (
            <p className="text-xs font-medium text-[#A63A2B] bg-[#FDF1EF] border border-[#E8B4AC] px-3 py-2 rounded-md">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#F3F4F5] border-t border-[#E2E4E7] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-[#1F2326] bg-white border border-[#E2E4E7] rounded-md hover:bg-[#E2E4E7]/40 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
