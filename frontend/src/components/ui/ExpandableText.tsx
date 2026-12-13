// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useState } from "react";

interface ExpandableTextProps {
  text?: string | null;
  maxLength?: number;
  className?: string;
  toggleClassName?: string;
}

/** Truncates long text with a "بیشتر بخوانید" / "کمتر بخوانید" toggle. */
export default function ExpandableText({
  text,
  maxLength = 200,
  className = "",
  toggleClassName = "",
}: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);

  if (!text) return null;

  const isLong = text.length > maxLength;
  const displayText =
    isLong && !expanded ? `${text.slice(0, maxLength).trimEnd()}...` : text;

  return (
    <p className={`text-justify ${className}`}>
      {displayText}
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className={`ms-1.5 font-semibold text-brand-teal hover:underline not-italic ${toggleClassName}`}
        >
          {expanded ? "کمتر بخوانید" : "بیشتر بخوانید"}
        </button>
      )}
    </p>
  );
}
