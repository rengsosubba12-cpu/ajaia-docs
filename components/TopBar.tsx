"use client";

import { useState, useCallback, useRef } from "react";

interface TopBarProps {
  userId: string;
  onUserChange: (userId: string) => void;
  onNewDoc: () => void;
  onUpload: (file: File) => void;
  onGoHome: () => void;
}

const DEMO_USERS = [
  { id: "u_alice", name: "Alice", color: "#17593A" },
  { id: "u_bob", name: "Bob", color: "#3D4349" },
  { id: "u_carol", name: "Carol", color: "#A63A2B" },
];

export default function TopBar({
  userId,
  onUserChange,
  onNewDoc,
  onUpload,
  onGoHome,
}: TopBarProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentUser = DEMO_USERS.find((u) => u.id === userId) || DEMO_USERS[0];

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onUpload(file);
        e.target.value = "";
      }
    },
    [onUpload]
  );

  return (
    <header className="h-12 bg-[#2C3034] border-b border-[#3D4349] flex items-center px-4 gap-2.5 flex-shrink-0">
      {/* Clickable Brand Logo -> Home */}
      <button
        type="button"
        onClick={onGoHome}
        className="flex items-center gap-2 px-1.5 py-1 -ml-1.5 rounded-md hover:bg-[#3D4349]/60 transition-colors cursor-pointer"
        title="Return to Welcome screen"
      >
        <div className="w-6 h-6 bg-[#17593A] rounded-[5px] flex items-center justify-center border border-[#237A50]/50">
          <span className="text-white text-xs font-bold leading-none">A</span>
        </div>
        <span className="text-white text-sm font-semibold tracking-tight">
          Ajaia Docs
        </span>
      </button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* New Document */}
      <button
        type="button"
        onClick={onNewDoc}
        className="px-3 py-1.5 text-xs font-medium text-white bg-[#17593A] rounded-md hover:bg-[#11442C] transition-colors flex items-center gap-1 cursor-pointer"
      >
        <span className="text-sm leading-none">+</span>
        <span>New Doc</span>
      </button>

      {/* Upload */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="px-3 py-1.5 text-xs font-medium text-[#D2D6DC] border border-[#3D4349] rounded-md hover:border-[#5C646C] hover:bg-[#3D4349]/40 hover:text-white transition-colors cursor-pointer"
        title="Upload .txt, .md, or .docx (max 2 MB)"
      >
        ↑ Upload
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.docx"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="w-px h-5 bg-[#3D4349] mx-0.5" />

      {/* User Switcher */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowUserMenu(!showUserMenu)}
          className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-[#3D4349]/60 transition-colors cursor-pointer"
        >
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-semibold"
            style={{ backgroundColor: currentUser.color }}
          >
            {currentUser.name.charAt(0)}
          </div>
          <span className="text-xs text-white font-medium">
            {currentUser.name}
          </span>
          <span className="text-[#9DA4AC] text-[10px]">▼</span>
        </button>

        {showUserMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowUserMenu(false)}
            />
            <div className="absolute right-0 top-full mt-1.5 bg-white rounded-md shadow-lg border border-[#E2E4E7] py-1 w-48 z-50">
              <p className="px-3 py-1.5 text-[10px] font-semibold text-[#5C646C] uppercase tracking-wider border-b border-[#E2E4E7]">
                Switch Demo User
              </p>
              {DEMO_USERS.map((user) => (
                <button
                  type="button"
                  key={user.id}
                  onClick={() => {
                    onUserChange(user.id);
                    setShowUserMenu(false);
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2.5 hover:bg-[#F3F4F5] transition-colors cursor-pointer ${
                    user.id === userId ? "bg-[#EBF3EE]" : ""
                  }`}
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-semibold flex-shrink-0"
                    style={{ backgroundColor: user.color }}
                  >
                    {user.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#1F2326]">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-[#5C646C]">{user.id}</p>
                  </div>
                  {user.id === userId && (
                    <span className="ml-auto text-[#17593A] text-xs font-semibold">
                      ✓
                    </span>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
