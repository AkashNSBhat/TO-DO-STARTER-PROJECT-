import React, { useState, useEffect, useRef } from "react";
import { Search, Bell, Settings, Menu, Smartphone, X } from "lucide-react";
import { NavTab } from "./Sidebar";
import { Theme } from "../../hooks/useTheme";
import { useSettings } from "../../hooks/useSettings";
import { cn } from "../../lib/utils";
import { ThemeRoulette } from "./ThemeRoulette";

interface HeaderProps {
  currentTab: NavTab;
  theme: Theme;
  onToggleTheme: () => void;
  onSelectTheme?: (theme: Theme) => void;
  onOpenSettings: () => void;
  onToggleMobileMenu?: () => void;
  onOpenApkModal?: () => void;
}

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: "Dashboard",
  tasks: "Daily Tasks",
  discover: "Discover Catalogue",
  movies: "Movie Tracker",
  series: "Series Tracker",
  archive: "Entertainment Archive",
  plan: "PLAN",
  activity: "Activity",
  statistics: "Statistics",
  settings: "Settings",
};

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  theme,
  onToggleTheme,
  onSelectTheme,
  onOpenSettings,
  onToggleMobileMenu,
  onOpenApkModal,
}) => {
  const { settings } = useSettings();
  const userName = settings?.user_name || "Vincent";
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchValue, setSearchValue] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  // Formatted date badge matching screenshot: "18 Nov 2026"
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="h-16 bg-white dark:bg-[#131518] border-b border-slate-200/80 dark:border-[#22252c] px-4 sm:px-6 flex items-center justify-between gap-4 z-30 shrink-0 transition-colors">
      {/* Left: Mobile Menu, Page Title & Left-Aligned Expandable Search Bar */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        {/* Mobile Menu Toggle Button */}
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1f2228] transition-colors cursor-pointer shrink-0"
          title="Toggle Navigation Menu"
          aria-label="Toggle Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight shrink-0">
          {TAB_TITLES[currentTab] || "DAYMARK"}
        </h1>

        {/* Left-Aligned Search Bar (Expands on Click/Focus) */}
        <div
          onClick={() => searchInputRef.current?.focus()}
          className={cn(
            "relative hidden md:block transition-all duration-300 ease-out cursor-text",
            isFocused || searchValue ? "w-72 lg:w-[420px]" : "w-40 lg:w-48"
          )}
        >
          <div className="relative flex items-center">
            <Search
              className={cn(
                "w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-200",
                isFocused ? "text-teal-600 dark:text-teal-400" : "text-slate-400"
              )}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setSearchValue("");
                  searchInputRef.current?.blur();
                }
              }}
              placeholder="Search..."
              className={cn(
                "w-full bg-slate-100 dark:bg-[#1b1d22] border rounded-xl pl-9 pr-14 py-1.5 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-all duration-300",
                isFocused
                  ? "border-teal-500/80 dark:border-teal-400/80 shadow-md shadow-teal-500/10 ring-2 ring-teal-500/20 bg-white dark:bg-[#14171d]"
                  : "border-slate-200/80 dark:border-[#2a2d35] hover:border-slate-300 dark:hover:border-slate-600"
              )}
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchValue ? (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault(); // prevent blur before click
                    setSearchValue("");
                  }}
                  className="p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-[#252830] text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700 pointer-events-none">
                  Ctrl K
                </kbd>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Controls: APK Demo Pill, Date, Theme, Profile Avatar */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Mobile APK Download Button */}
        <button
          type="button"
          onClick={onOpenApkModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 border border-teal-500/30 transition-all cursor-pointer shadow-2xs hover:scale-105 shrink-0"
          title="Download Android APK (Demo)"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Mobile APK</span>
          <span className="sm:hidden text-[11px]">APK</span>
        </button>

        {/* Date Pill (Figma style) */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-[#1f2228] border border-slate-200/80 dark:border-[#2c3038] text-xs font-medium text-slate-600 dark:text-slate-300">
          <span>{formattedDate}</span>
        </div>

        {/* Notification Bell */}
        <button
          className="relative w-8 h-8 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1f2228] transition-colors cursor-pointer"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-500" />
        </button>

        {/* GTA V Style Radial Theme Roulette on Hover */}
        <ThemeRoulette
          theme={theme}
          onToggleTheme={onToggleTheme}
          onSelectTheme={onSelectTheme}
        />

        {/* Settings Button */}
        <button
          onClick={onOpenSettings}
          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1f2228] transition-colors cursor-pointer"
          title="Open Settings"
          aria-label="Open Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* User Avatar Circle */}
        <div
          onClick={onOpenSettings}
          className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-xs shadow-sm cursor-pointer hover:ring-2 hover:ring-blue-500/50 transition-all shrink-0 ml-1"
          title={`Signed in as ${userName}`}
        >
          {userName.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  );
};
