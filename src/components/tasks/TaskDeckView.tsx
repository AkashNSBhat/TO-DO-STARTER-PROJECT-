import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { TaskDetail } from "../../lib/db/types";
import { TaskCard } from "./TaskCard";
import { cn } from "../../lib/utils";

export interface TaskDeckViewProps {
  tasks: TaskDetail[];
  onToggle: (taskId: string, isCompleted: boolean) => void;
  onEdit: (task: TaskDetail) => void;
  onDelete: (task: TaskDetail) => void;
}

/**
 * Displays tasks as a fanned playing-card hand with one focused center card,
 * faded tilted cards behind it, and Prev/Next navigation controls.
 */
export const TaskDeckView: React.FC<TaskDeckViewProps> = ({
  tasks,
  onToggle,
  onEdit,
  onDelete,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  // Clamp index if tasks list shrinks
  useEffect(() => {
    if (tasks.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= tasks.length) {
      setActiveIndex(tasks.length - 1);
    }
  }, [tasks.length, activeIndex]);

  if (tasks.length === 0) return null;

  const safeIndex = Math.min(activeIndex, tasks.length - 1);
  const total = tasks.length;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : total - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev < total - 1 ? prev + 1 : 0));
  };

  // Compute relative offset (-2..2) wrapping cleanly when >= 3 tasks
  const getVisibleDeckSlots = () => {
    const slots: Array<{ task: TaskDetail; index: number; offset: number }> = [];

    if (total === 1) {
      slots.push({ task: tasks[0], index: 0, offset: 0 });
      return slots;
    }

    if (total === 2) {
      const otherIdx = safeIndex === 0 ? 1 : 0;
      slots.push({ task: tasks[otherIdx], index: otherIdx, offset: 1 });
      slots.push({ task: tasks[safeIndex], index: safeIndex, offset: 0 });
      return slots;
    }

    const maxSpread = total >= 5 ? 2 : 1;
    for (let offset = -maxSpread; offset <= maxSpread; offset++) {
      if (offset === 0) continue;
      const idx = (safeIndex + offset + total) % total;
      slots.push({ task: tasks[idx], index: idx, offset });
    }
    // Center card rendered last so it stays on top
    slots.push({ task: tasks[safeIndex], index: safeIndex, offset: 0 });
    return slots;
  };

  const getSlotTransformClass = (offset: number) => {
    switch (offset) {
      case -2:
        return "-translate-x-20 sm:-translate-x-32 translate-y-4 -rotate-12 scale-[0.86] opacity-20 z-10";
      case -1:
        return "-translate-x-10 sm:-translate-x-16 translate-y-2 -rotate-6 scale-[0.93] opacity-45 hover:opacity-65 z-20";
      case 1:
        return "translate-x-10 sm:translate-x-16 translate-y-2 rotate-6 scale-[0.93] opacity-45 hover:opacity-65 z-20";
      case 2:
        return "translate-x-20 sm:translate-x-32 translate-y-4 rotate-12 scale-[0.86] opacity-20 z-10";
      default:
        return "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100 z-30";
    }
  };

  const visibleSlots = getVisibleDeckSlots();

  return (
    <div className="flex flex-col items-center py-4 sm:py-6 select-none">
      {/* Fanned Playing-Card Hand Stage */}
      <div className="relative w-full max-w-xl min-h-[260px] sm:min-h-[280px] flex items-center justify-center px-6 sm:px-14">
        {visibleSlots.map(({ task, index, offset }) => {
          const isCenter = offset === 0;
          return (
            <div
              key={`${task.id}-${offset}`}
              onClick={!isCenter ? () => setActiveIndex(index) : undefined}
              className={cn(
                "w-full max-w-md transition-all duration-300 ease-out origin-bottom",
                isCenter ? "relative shadow-2xl rounded-2xl" : "absolute cursor-pointer",
                getSlotTransformClass(offset)
              )}
              aria-hidden={!isCenter}
            >
              <div className={cn(!isCenter && "pointer-events-none blur-[0.5px]")}>
                <TaskCard
                  task={task}
                  onToggle={onToggle}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Prev / Counter / Next Controls */}
      <div className="mt-6 flex items-center gap-4">
        <button
          type="button"
          onClick={handlePrev}
          disabled={total <= 1}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#1f2228] border border-slate-200 dark:border-[#2c3038] text-slate-700 dark:text-slate-200 hover:border-blue-500/50 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs cursor-pointer"
          aria-label="Previous task card"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Prev</span>
        </button>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-[#1a1d23] border border-slate-200/80 dark:border-[#282c35] text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
          <Layers className="w-3.5 h-3.5 text-blue-500" />
          <span>
            {safeIndex + 1} / {total}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNext}
          disabled={total <= 1}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#1f2228] border border-slate-200 dark:border-[#2c3038] text-slate-700 dark:text-slate-200 hover:border-blue-500/50 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs cursor-pointer"
          aria-label="Next task card"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Subtle Card Indicator Dots (up to 10) */}
      {total > 1 && total <= 10 && (
        <div className="mt-3 flex items-center gap-1.5">
          {tasks.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "h-1.5 rounded-full transition-all duration-200 cursor-pointer",
                idx === safeIndex
                  ? "w-5 bg-blue-500"
                  : "w-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400"
              )}
              aria-label={`Select task ${idx + 1}: ${t.title}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
