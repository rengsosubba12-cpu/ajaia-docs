"use client";

import { useState, useCallback, useRef, useEffect } from "react";

interface FormatToolbarProps {
  editorRef: React.RefObject<HTMLDivElement | null>;
  disabled?: boolean;
}

type HeadingLevel = "P" | "H1" | "H2" | "H3";

interface FormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  heading: HeadingLevel;
  unorderedList: boolean;
  orderedList: boolean;
}

export default function FormatToolbar({ editorRef, disabled }: FormatToolbarProps) {
  const [formatState, setFormatState] = useState<FormatState>({
    bold: false,
    italic: false,
    underline: false,
    heading: "P",
    unorderedList: false,
    orderedList: false,
  });

  const updateRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const updateFormatState = useCallback(() => {
    if (updateRef.current) clearTimeout(updateRef.current);
    updateRef.current = setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;

      const bold = document.queryCommandState("bold");
      const italic = document.queryCommandState("italic");
      const underline = document.queryCommandState("underline");
      const unorderedList = document.queryCommandState("insertUnorderedList");
      const orderedList = document.queryCommandState("insertOrderedList");

      // Detect heading level
      let heading: HeadingLevel = "P";
      const block = document.queryCommandValue("formatBlock").toLowerCase();
      if (block === "h1") heading = "H1";
      else if (block === "h2") heading = "H2";
      else if (block === "h3") heading = "H3";

      setFormatState({ bold, italic, underline, heading, unorderedList, orderedList });
    }, 50);
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", updateFormatState);
    return () => document.removeEventListener("selectionchange", updateFormatState);
  }, [updateFormatState]);

  const exec = useCallback(
    (command: string, value?: string) => {
      editorRef.current?.focus();
      document.execCommand(command, false, value);
      updateFormatState();
    },
    [editorRef, updateFormatState]
  );

  const setHeading = useCallback(
    (level: HeadingLevel) => {
      editorRef.current?.focus();
      if (level === "P") {
        document.execCommand("formatBlock", false, "p");
      } else {
        document.execCommand("formatBlock", false, level.toLowerCase());
      }
      updateFormatState();
    },
    [editorRef, updateFormatState]
  );

  const clearFormatting = useCallback(() => {
    exec("removeFormat");
    exec("formatBlock", "p");
  }, [exec]);

  const btnClass = (active: boolean) =>
    `px-2 py-1 rounded text-xs font-medium transition-colors ${
      disabled
        ? "text-[#9DA4AC] cursor-not-allowed"
        : active
        ? "bg-[#EBF3EE] text-[#17593A] cursor-pointer"
        : "text-[#1F2326] hover:bg-[#F3F4F5] cursor-pointer"
    }`;

  return (
    <div className="flex items-center gap-0.5 px-6 py-1.5 border-b border-[#E2E4E7] bg-white flex-wrap">
      {/* Heading Selector */}
      <select
        aria-label="Text style"
        value={formatState.heading}
        onChange={(e) => setHeading(e.target.value as HeadingLevel)}
        disabled={disabled}
        className="px-2 py-1 rounded text-xs font-medium border border-[#E2E4E7] bg-white text-[#1F2326] hover:border-[#CFD3D8] focus:outline-none focus:border-[#17593A] disabled:text-[#9DA4AC] disabled:bg-[#F3F4F5] disabled:cursor-not-allowed mr-1 cursor-pointer"
      >
        <option value="P">Normal</option>
        <option value="H1">Heading 1</option>
        <option value="H2">Heading 2</option>
        <option value="H3">Heading 3</option>
      </select>

      <div className="w-px h-4 bg-[#E2E4E7] mx-1.5" />

      {/* Bold */}
      <button
        type="button"
        onClick={() => exec("bold")}
        disabled={disabled}
        className={`${btnClass(formatState.bold)} min-w-[26px]`}
        title="Bold (Ctrl+B)"
      >
        <strong>B</strong>
      </button>

      {/* Italic */}
      <button
        type="button"
        onClick={() => exec("italic")}
        disabled={disabled}
        className={`${btnClass(formatState.italic)} min-w-[26px]`}
        title="Italic (Ctrl+I)"
      >
        <em>I</em>
      </button>

      {/* Underline */}
      <button
        type="button"
        onClick={() => exec("underline")}
        disabled={disabled}
        className={`${btnClass(formatState.underline)} min-w-[26px]`}
        title="Underline (Ctrl+U)"
      >
        <span className="underline">U</span>
      </button>

      <div className="w-px h-4 bg-[#E2E4E7] mx-1.5" />

      {/* Bulleted List */}
      <button
        type="button"
        onClick={() => exec("insertUnorderedList")}
        disabled={disabled}
        className={btnClass(formatState.unorderedList)}
        title="Bulleted List"
      >
        • List
      </button>

      {/* Numbered List */}
      <button
        type="button"
        onClick={() => exec("insertOrderedList")}
        disabled={disabled}
        className={btnClass(formatState.orderedList)}
        title="Numbered List"
      >
        1. List
      </button>

      <div className="w-px h-4 bg-[#E2E4E7] mx-1.5" />

      {/* Clear Formatting */}
      <button
        type="button"
        onClick={clearFormatting}
        disabled={disabled}
        className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
          disabled
            ? "text-[#9DA4AC] cursor-not-allowed"
            : "text-[#5C646C] hover:text-[#1F2326] hover:bg-[#F3F4F5] cursor-pointer"
        }`}
        title="Clear Formatting"
      >
        ✕ Clear
      </button>
    </div>
  );
}
