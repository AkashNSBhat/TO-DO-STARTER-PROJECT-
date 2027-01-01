import React, { useState } from "react";
import { ChevronRight } from "lucide-react";
import { TaskFilter } from "../../lib/db/types";
import { cn } from "../../lib/utils";

export interface TaskFilterTabsProps {
  activeFilter: TaskFilter;
  onFilterChange: (filter: TaskFilter) => void;
  counts: {
    all: number;
    today: number;
    upcoming: number;
    overdue: number;
    completed: number;
  };
}

export const TaskFilterTabs: React.FC<TaskFilterTabsProps> = ({
  activeFilter,
  onFilterChange,
  counts,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const tabs: Array<{ id: TaskFilter; label: string; count: number }> = [
    { id: "today", label: "Today", count: counts.today },
    { id: "upcoming", label: "Upcoming", count: counts.upcoming },
    { id: "overdue", label: "Overdue", count: counts.overdue },
    { id: "completed", label: "Completed", count: counts.completed },
    { id: "all", label: "All Tasks", count: counts.all },
  ];

  const activeTab = tabs.find((t) => t.id === activeFilter) || tabs[0];
  const otherTabs = tabs.filter((t) => t.id !== activeTab.id);

  const handleSelectFilter = (id: TaskFilter) => {
    onFilterChange(id);
    setIsExpanded(false);
  };

  return (
    <div className="inline-flex items-center p-1 rounded-full bg-slate-100/90 dark:bg-[#1a1d24] border border-slate-200/80 dark:border-[#2a2e38] shadow-xs max-w-full overflow-x-auto">
      {/* Main Active Pill Button */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-[#1a73e8] text-white shadow-sm transition-all duration-200 cursor-pointer shrink-0"
        aria-expanded={isExpanded}
      >
        <span>{activeTab.label}</span>
        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-black/20 text-white/95">
          {activeTab.count}
        </span>
      </button>

      {/* Expandable Other Views (Hidden until > is clicked) */}
      <div
        className={cn(
          "flex items-center gap-1 transition-all duration-300 ease-out overflow-hidden",
          isExpanded
            ? "max-w-[600px] opacity-100 ml-1.5"
            : "max-w-0 opacity-0 pointer-events-none"
        )}
        aria-hidden={!isExpanded}
      >
        {otherTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleSelectFilter(tab.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#252932] transition-colors cursor-pointer shrink-0"
          >
            <span>{tab.label}</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 dark:bg-[#262a33] text-slate-600 dark:text-slate-400">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Small '>' Toggle Button at the Right */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="ml-1 w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#252932] transition-all duration-200 cursor-pointer shrink-0"
        title={isExpanded ? "Collapse views" : "Switch task view"}
        aria-label={isExpanded ? "Collapse task views" : "Expand task views"}
      >
        <ChevronRight
          className={cn(
            "w-3.5 h-3.5 transition-transform duration-200",
            isExpanded && "rotate-180"
          )}
        />
      </button>
    </div>
  );
};
