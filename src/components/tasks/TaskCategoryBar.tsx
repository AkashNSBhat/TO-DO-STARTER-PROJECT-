import React, { useState } from "react";
import {
  Briefcase,
  Code2,
  Activity,
  User,
  Film,
  GraduationCap,
  Sparkles,
  Layers,
  Tag,
  ChevronRight,
} from "lucide-react";
import { CategoryDetail } from "../../lib/db/types";
import { cn } from "../../lib/utils";

export interface TaskCategoryBarProps {
  categories: CategoryDetail[];
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  film: Film,
  "graduation-cap": GraduationCap,
  sparkles: Sparkles,
  briefcase: Briefcase,
  code: Code2,
  activity: Activity,
  user: User,
};

function resolveCategoryIcon(category: CategoryDetail) {
  if (category.icon && ICON_MAP[category.icon]) {
    return ICON_MAP[category.icon];
  }
  const lower = category.name.toLowerCase();
  if (lower.includes("entertain")) return Film;
  if (lower.includes("educat") || lower.includes("study")) return GraduationCap;
  if (lower.includes("self")) return Sparkles;
  if (lower.includes("work")) return Briefcase;
  if (lower.includes("eng") || lower.includes("code")) return Code2;
  if (lower.includes("fit") || lower.includes("health")) return Activity;
  if (lower.includes("pers")) return User;
  return Tag;
}

/**
 * Compact single-pill category selector with a '>' toggle on the right
 * that expands to reveal icon-only category buttons.
 */
export const TaskCategoryBar: React.FC<TaskCategoryBarProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const selectedCat = categories.find((c) => c.id === selectedCategoryId) || null;
  const ActiveIcon = selectedCat ? resolveCategoryIcon(selectedCat) : Layers;

  const handleSelect = (id: string) => {
    onSelectCategory(id);
    setIsExpanded(false);
  };

  return (
    <div
      className="inline-flex items-center p-1 rounded-full bg-slate-100/90 dark:bg-[#1a1d24] border border-slate-200/80 dark:border-[#2a2e38] shadow-xs max-w-full overflow-x-auto"
      role="group"
      aria-label="Filter tasks by category"
    >
      {/* Main Active Category Pill */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        style={
          selectedCat
            ? {
                backgroundColor: `${selectedCat.color}20`,
                borderColor: `${selectedCat.color}88`,
                color: selectedCat.color,
              }
            : undefined
        }
        className={cn(
          "h-8 px-3.5 rounded-full inline-flex items-center gap-2 border text-xs font-bold transition-all duration-200 cursor-pointer shrink-0",
          !selectedCat &&
            "bg-blue-500/15 border-blue-500/50 text-blue-600 dark:text-blue-400 shadow-xs"
        )}
        aria-expanded={isExpanded}
      >
        <ActiveIcon className="w-3.5 h-3.5 shrink-0" />
        <span className="whitespace-nowrap">{selectedCat ? selectedCat.name : "All"}</span>
      </button>

      {/* Expandable Icon-Only Category Buttons */}
      <div
        className={cn(
          "flex items-center gap-1.5 transition-all duration-300 ease-out overflow-hidden",
          isExpanded
            ? "max-w-[520px] opacity-100 ml-1.5"
            : "max-w-0 opacity-0 pointer-events-none"
        )}
        aria-hidden={!isExpanded}
      >
        {selectedCat && (
          <button
            type="button"
            onClick={() => handleSelect("all")}
            title="All Categories"
            aria-label="All Categories"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-white dark:bg-[#1f2228] border border-slate-200 dark:border-[#2c3038] text-blue-500 hover:scale-110 transition-transform cursor-pointer shrink-0"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
        )}

        {categories
          .filter((cat) => cat.id !== selectedCategoryId)
          .map((cat) => {
            const IconComp = resolveCategoryIcon(cat);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelect(cat.id)}
                title={cat.name}
                aria-label={cat.name}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-white dark:bg-[#1f2228] border border-slate-200 dark:border-[#2c3038] hover:scale-110 hover:border-slate-300 dark:hover:border-slate-600 transition-transform cursor-pointer shrink-0"
              >
                <IconComp
                  className="w-3.5 h-3.5"
                  style={{ color: cat.color }}
                />
              </button>
            );
          })}
      </div>

      {/* Small '>' Toggle Button at the Right */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="ml-1 w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#252932] transition-all duration-200 cursor-pointer shrink-0"
        title={isExpanded ? "Collapse categories" : "Choose category"}
        aria-label={isExpanded ? "Collapse categories" : "Expand categories"}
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
