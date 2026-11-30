import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useDashboard } from "../hooks";
import { DashboardData } from "../lib/db/types";
import { Button } from "../components/common/Button";
import {
  GreetingCard,
  MetricCards,
  DailyChecklist,
  TodayGoalsCard,
  ScheduleTimeline,
  ActivitySplineChart,
  DashboardSkeleton,
} from "../components/dashboard";

export interface DashboardPageProps {
  initialData?: DashboardData;
  onNavigateToTasks?: () => void;
  onNavigateToMovies?: () => void;
  onNavigateToSeries?: () => void;
}

/**
 * Wraps a dashboard widget with a frosted blur at rest that clears smoothly on hover or focus.
 */
const BlurRevealCard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="group/blur relative rounded-2xl transition-all duration-300">
    <div className="transition-all duration-300 ease-out blur-[6px] opacity-70 group-hover/blur:blur-none group-hover/blur:opacity-100 group-focus-within/blur:blur-none group-focus-within/blur:opacity-100">
      {children}
    </div>
  </div>
);

export const DashboardPage: React.FC<DashboardPageProps> = ({
  initialData,
  onNavigateToTasks,
  onNavigateToMovies,
  onNavigateToSeries,
}) => {
  const {
    data: hookData,
    loading,
    error,
    refetch,
    toggleChecklistItem,
  } = useDashboard();

  const data = initialData ?? hookData;

  const handleSelectMetric = (metricId: string) => {
    if (metricId === "completed-tasks" || metricId === "pending-tasks") {
      onNavigateToTasks?.();
    } else if (metricId === "movies-watched") {
      onNavigateToMovies?.();
    } else if (metricId === "active-series") {
      onNavigateToSeries?.();
    }
  };

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  if (error && !data) {
    return (
      <div className="p-8 text-center rounded-2xl bg-rose-500/10 border border-rose-500/20 max-w-xl mx-auto my-12">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Unable to load Dashboard
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
          {error}
        </p>
        <Button
          variant="primary"
          size="sm"
          onClick={() => refetch()}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Retry Connection
        </Button>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* 1. Greeting & Streak Hero Banner with Dual Year/Month Progress Bars */}
      <BlurRevealCard>
        <GreetingCard
          greeting={data.greeting}
          streakCount={data.streakCount}
          yearProgressPct={data.yearProgressPct}
          monthProgressPct={data.monthProgressPct}
        />
      </BlurRevealCard>

      {/* 2. Four Key Summary Metric Cards */}
      <MetricCards
        completedTasksToday={data.metrics.completedTasksToday}
        pendingTasksToday={data.metrics.pendingTasksToday}
        totalMoviesWatched={data.metrics.totalMoviesWatched}
        activeSeriesCount={data.metrics.activeSeriesCount}
        onSelectMetric={handleSelectMetric}
      />

      {/* 3. Main Multi-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (span 7 or 8): Daily Checklist & Activity Spline */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          <BlurRevealCard>
            <DailyChecklist
              items={data.dailyChecklist}
              onToggle={toggleChecklistItem}
              onViewAll={onNavigateToTasks}
            />
          </BlurRevealCard>
          <BlurRevealCard>
            <ActivitySplineChart data={data.activitySpline} />
          </BlurRevealCard>
        </div>

        {/* Right Column (span 5 or 4): Today's Goals & Schedule Time Slots */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          <BlurRevealCard>
            <TodayGoalsCard
              goals={data.todayGoals}
              completedCount={data.metrics.completedTasksToday}
            />
          </BlurRevealCard>
          <BlurRevealCard>
            <ScheduleTimeline slots={data.scheduleSlots} />
          </BlurRevealCard>
        </div>
      </div>
    </div>
  );
};
