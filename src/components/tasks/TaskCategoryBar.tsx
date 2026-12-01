import React from "react";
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
 * Clickable animated category selector: displays only category icons at rest
 * and smoothly expands to reveal the category name when selected.
 */
export const TaskCategoryBar: React.FC<TaskCategoryBarProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
}) => {
  const isAllSelected = selectedCategoryId === "all";

  return (
    <div
      className="flex items-center gap-2 flex-wrap"
      role="group"
      aria-label="Filter tasks by category"
    >
      {/* All Categories Pill */}
      <button
        type="button"
        onClick={() => onSelectCategory("all")}
        title="All Categories"
        aria-label="All Categories"
        aria-pressed={isAllSelected}
        className={cn(
          "h-9 rounded-full flex items-center justify-center border transition-all duration-300 ease-out cursor-pointer overflow-hidden active:scale-95",
          isAllSelected
            ? "px-3.5 gap-2 bg-blue-500/15 border-blue-500/50 text-blue-600 dark:text-blue-400 shadow-sm"
            : "w-9 bg-white dark:bg-[#1f2228] border-slate-200 dark:border-[#2c3038] text-slate-500 dark:text-slate-400 hover:scale-110 hover:border-blue-500/40 hover:text-blue-500"
        )}
      >
        <Layers className="w-4 h-4 shrink-0" />
        {isAllSelected && (
          <span className="text-xs font-bold whitespace-nowrap animate-in fade-in slide-in-from-left-1 duration-200">
            All
          </span>
        )}
      </button>

      {/* Individual Category Logo Buttons (Name hidden until clicked) */}
      {categories.map((cat) => {
        const IconComp = resolveCategoryIcon(cat);
        const isSelected = selectedCategoryId === cat.id;

        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(isSelected ? "all" : cat.id)}
            title={cat.name}
            aria-label={cat.name}
            aria-pressed={isSelected}
            style={
              isSelected
                ? {
                    backgroundColor: `${cat.color}20`,
                    borderColor: `${cat.color}88`,
                    color: cat.color,
                    boxShadow: `0 0 12px ${cat.color}28`,
                  }
                : undefined
            }
            className={cn(
              "h-9 rounded-full flex items-center justify-center border transition-all duration-300 ease-out cursor-pointer overflow-hidden active:scale-95",
              isSelected
                ? "px-3.5 gap-2 shadow-sm scale-[1.03]"
                : "w-9 bg-white dark:bg-[#1f2228] border-slate-200 dark:border-[#2c3038] text-slate-500 dark:text-slate-400 hover:scale-110 hover:border-slate-300 dark:hover:border-slate-600"
            )}
          >
            <IconComp
              className={cn("w-4 h-4 shrink-0 transition-transform duration-200", isSelected && "scale-110")}
              style={!isSelected ? { color: cat.color } : undefined}
            />
            {isSelected && (
              <span className="text-xs font-bold whitespace-nowrap animate-in fade-in slide-in-from-left-1 duration-200">
                {cat.name}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
