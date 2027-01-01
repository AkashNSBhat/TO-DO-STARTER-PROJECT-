import React, { useState, useEffect, useRef } from "react";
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
 * Horizontal slide-bar carousel displaying a single focused task card in the center,
 * flanked by morphed and blurred previous/next cards with swipe and click-to-slide navigation.
 */
export const TaskDeckView: React.FC<TaskDeckViewProps> = ({
  tasks,
  onToggle,
  onEdit,
  onDelete,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);

  // Clamp index if tasks list shrinks
  useEffect(() => {
    if (tasks.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= tasks.length) {
      setActiveIndex(tasks.length - 1);
    }
  }, [tasks.length, activeIndex]);

  if (tasks.length === 0) return null;

  const total = tasks.length;
  const safeIndex = Math.min(activeIndex, total - 1);

  const goPrev = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : total - 1));
  };

  const goNext = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev < total - 1 ? prev + 1 : 0));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const deltaX = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(deltaX) > 48) {
      if (deltaX < 0) goNext();
      else goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  // Build visible slide slots: left morphed/blurred (-1), center sharp (0), right morphed/blurred (+1)
  const getSlideSlots = () => {
    const slots: Array<{ task: TaskDetail; index: number; offset: -1 | 0 | 1 }> = [];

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

    const prevIdx = (safeIndex - 1 + total) % total;
    const nextIdx = (safeIndex + 1) % total;
    slots.push({ task: tasks[prevIdx], index: prevIdx, offset: -1 });
    slots.push({ task: tasks[nextIdx], index: nextIdx, offset: 1 });
    slots.push({ task: tasks[safeIndex], index: safeIndex, offset: 0 });
    return slots;
  };

  const slideSlots = getSlideSlots();

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative w-full overflow-hidden py-6 sm:py-8 flex items-center justify-center select-none focus:outline-none touch-pan-y"
      aria-label="Daily task slide bar"
    >
      <div className="relative w-full max-w-3xl min-h-[220px] flex items-center justify-center px-4">
        {slideSlots.map(({ task, index, offset }) => {
          const isCenter = offset === 0;
          return (
            <div
              key={`${task.id}-${offset}`}
              onClick={!isCenter ? () => setActiveIndex(index) : undefined}
              className={cn(
                "w-full max-w-md transition-all duration-300 ease-out",
                isCenter
                  ? "relative z-20 translate-x-0 scale-100 opacity-100 blur-none shadow-2xl rounded-2xl"
                  : "absolute z-10 cursor-pointer",
                offset === -1 &&
                  "-translate-x-[62%] sm:-translate-x-[76%] scale-[0.86] opacity-35 blur-[4px] hover:opacity-55 hover:blur-[2px]",
                offset === 1 &&
                  "translate-x-[62%] sm:translate-x-[76%] scale-[0.86] opacity-35 blur-[4px] hover:opacity-55 hover:blur-[2px]"
              )}
              aria-hidden={!isCenter}
            >
              <div className={cn(!isCenter && "pointer-events-none")}>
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
    </div>
  );
};
