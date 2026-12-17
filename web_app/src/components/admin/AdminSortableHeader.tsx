"use client";

import { cn } from "@/lib/utils";

interface AdminSortableHeaderProps {
  label: string;
  /** Whether the table is currently sorted by this column. */
  active: boolean;
  direction: "asc" | "desc";
  onSort: () => void;
  className?: string;
}

/** A table header cell that sorts from the mouse or the keyboard and announces its state. */
export default function AdminSortableHeader({
  label,
  active,
  direction,
  onSort,
  className,
}: AdminSortableHeaderProps) {
  return (
    <th
      scope="col"
      tabIndex={0}
      aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"}
      onClick={onSort}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSort();
        }
      }}
      className={cn(
        "cursor-pointer select-none px-4 py-3 text-start font-semibold",
        className,
      )}
    >
      {label}
      {active ? (
        <span className="ms-1 text-primary" aria-hidden="true">
          {direction === "asc" ? "↑" : "↓"}
        </span>
      ) : (
        <span className="ms-1 text-muted-foreground/40" aria-hidden="true">
          ↕
        </span>
      )}
    </th>
  );
}
