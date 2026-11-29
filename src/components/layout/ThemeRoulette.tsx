import React, { useState, useRef, useEffect } from "react";
import { Moon, Sun, Palette, Sparkles, Snowflake, Flame } from "lucide-react";
import { Theme, THEMES_LIST, ThemeMeta } from "../../hooks/useTheme";
import { cn } from "../../lib/utils";

interface ThemeRouletteProps {
  theme: Theme;
  onToggleTheme: () => void;
  onSelectTheme?: (theme: Theme) => void;
}

const THEME_ICONS: Record<Theme, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  dark: Moon,
  light: Sun,
  midnight: Sparkles,
  nord: Snowflake,
  sunset: Flame,
};

/**
 * Generates an SVG annular sector (pie wedge) path between inner radius r1 and outer radius r2.
 */
function describeSector(
  cx: number,
  cy: number,
  r1: number,
  r2: number,
  startDeg: number,
  endDeg: number
): string {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const a1 = toRad(startDeg);
  const a2 = toRad(endDeg);

  const x1 = cx + r2 * Math.cos(a1);
  const y1 = cy + r2 * Math.sin(a1);
  const x2 = cx + r2 * Math.cos(a2);
  const y2 = cy + r2 * Math.sin(a2);

  const x3 = cx + r1 * Math.cos(a2);
  const y3 = cy + r1 * Math.sin(a2);
  const x4 = cx + r1 * Math.cos(a1);
  const y4 = cy + r1 * Math.sin(a1);

  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${r2} ${r2} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${r1} ${r1} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export const ThemeRoulette: React.FC<ThemeRouletteProps> = ({
  theme,
  onToggleTheme,
  onSelectTheme,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredTheme, setHoveredTheme] = useState<Theme | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimeout = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const handleOpen = () => {
    clearCloseTimeout();
    setIsOpen(true);
  };

  const handleCloseDelayed = () => {
    clearCloseTimeout();
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
      setHoveredTheme(null);
    }, 140);
  };

  useEffect(() => {
    return () => clearCloseTimeout();
  }, []);

  // Geometry constants for 164x164 GTA V-style roulette wheel
  const size = 164;
  const cx = size / 2;
  const cy = size / 2;
  const rInner = 24;
  const rOuter = 76;
  const rIcon = 50;
  const sectorStep = 360 / THEMES_LIST.length;
  const sectorGapDeg = 2.6;

  const activeMeta: ThemeMeta =
    THEMES_LIST.find((t) => t.id === (hoveredTheme || theme)) || THEMES_LIST[0];
  const HubIcon = THEME_ICONS[activeMeta.id] || Palette;

  const handleSelect = (t: Theme) => {
    if (onSelectTheme) {
      onSelectTheme(t);
    } else {
      onToggleTheme();
    }
  };

  return (
    <div
      className="relative flex items-center"
      onMouseEnter={handleOpen}
      onMouseLeave={handleCloseDelayed}
    >
      {/* Trigger Button */}
      <button
        type="button"
        onClick={onToggleTheme}
        onFocus={handleOpen}
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer",
          isOpen
            ? "bg-slate-200/80 dark:bg-[#252932] text-slate-900 dark:text-white scale-105 ring-1 ring-teal-500/40"
            : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1f2228]"
        )}
        title={`Theme: ${theme.toUpperCase()} (Hover wheel or click to cycle)`}
        aria-label={`Current theme is ${theme}. Hover for theme roulette or click to cycle.`}
        aria-expanded={isOpen}
      >
        {theme === "light" ? (
          <Sun className="w-4 h-4 text-amber-500" />
        ) : theme === "dark" ? (
          <Moon className="w-4 h-4 text-blue-400" />
        ) : (
          <Palette className="w-4 h-4 text-teal-400" />
        )}
      </button>

      {/* GTA V Style Radial Roulette Wheel on Hover */}
      {isOpen && (
        <div
          className="absolute left-1/2 -translate-x-1/2 top-full pt-2.5 z-50 animate-in fade-in zoom-in-95 duration-150"
          role="menu"
          aria-label="Theme roulette wheel"
        >
          <div
            className="relative rounded-full shadow-2xl shadow-black/50 ring-1 ring-white/15 dark:ring-white/10 backdrop-blur-xl"
            style={{
              width: size,
              height: size,
              background: "radial-gradient(circle, rgba(17,20,27,0.92) 0%, rgba(12,15,21,0.96) 100%)",
            }}
          >
            {/* Segmented SVG Roulette Wedges */}
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="block overflow-visible"
            >
              {THEMES_LIST.map((t, index) => {
                const centerDeg = -90 + index * sectorStep;
                const startDeg = centerDeg - sectorStep / 2 + sectorGapDeg / 2;
                const endDeg = centerDeg + sectorStep / 2 - sectorGapDeg / 2;
                const midRad = (centerDeg * Math.PI) / 180;

                const isSelected = theme === t.id;
                const isHovered = hoveredTheme === t.id;
                const isLit = isSelected || isHovered;

                // Subtle radial pop-out on hover (classic weapon-wheel feel)
                const popOffset = isHovered ? 3 : 0;
                const dx = Math.cos(midRad) * popOffset;
                const dy = Math.sin(midRad) * popOffset;

                const pathD = describeSector(cx, cy, rInner, rOuter, startDeg, endDeg);

                return (
                  <g
                    key={t.id}
                    transform={`translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`}
                    onMouseEnter={() => setHoveredTheme(t.id)}
                    onMouseLeave={() => setHoveredTheme(null)}
                    onClick={() => handleSelect(t.id)}
                    className="cursor-pointer transition-transform duration-150 ease-out"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    aria-label={t.name}
                  >
                    <title>{t.name}</title>
                    <path
                      d={pathD}
                      fill={
                        isHovered
                          ? `${t.preview.accent}33`
                          : isSelected
                          ? `${t.preview.accent}24`
                          : t.category === "light"
                          ? "rgba(241, 245, 249, 0.14)"
                          : "rgba(30, 35, 45, 0.85)"
                      }
                      stroke={isLit ? t.preview.accent : "rgba(148, 163, 184, 0.18)"}
                      strokeWidth={isHovered ? 1.8 : isSelected ? 1.4 : 1}
                      className="transition-all duration-150"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Small Theme Icons Positioned Inside Each Roulette Wedge */}
            {THEMES_LIST.map((t, index) => {
              const centerDeg = -90 + index * sectorStep;
              const midRad = (centerDeg * Math.PI) / 180;
              const isSelected = theme === t.id;
              const isHovered = hoveredTheme === t.id;
              const popOffset = isHovered ? 3 : 0;

              const iconX = cx + Math.cos(midRad) * (rIcon + popOffset);
              const iconY = cy + Math.sin(midRad) * (rIcon + popOffset);
              const IconComp = THEME_ICONS[t.id];
              const iconColor = t.id === "light" ? "#fbbf24" : t.preview.accent;

              return (
                <button
                  key={`icon-${t.id}`}
                  type="button"
                  onMouseEnter={() => setHoveredTheme(t.id)}
                  onMouseLeave={() => setHoveredTheme(null)}
                  onClick={() => handleSelect(t.id)}
                  title={t.name}
                  aria-label={`Select ${t.name} theme`}
                  style={{
                    left: iconX,
                    top: iconY,
                  }}
                  className={cn(
                    "absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center pointer-events-auto cursor-pointer transition-transform duration-150",
                    isHovered ? "scale-125" : isSelected ? "scale-110" : "opacity-85 hover:opacity-100"
                  )}
                >
                  <IconComp
                    className="w-4 h-4 drop-shadow-xs"
                    style={{ color: iconColor }}
                  />
                  {isSelected && (
                    <span
                      className="absolute -bottom-0.5 w-1 h-1 rounded-full"
                      style={{ backgroundColor: iconColor }}
                    />
                  )}
                </button>
              );
            })}

            {/* Center Hub Disc Showing Active / Hovered Theme */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center bg-[#0d1017] border shadow-inner pointer-events-none transition-all duration-150"
              style={{
                borderColor: `${activeMeta.preview.accent}88`,
                boxShadow: `0 0 12px ${activeMeta.preview.accent}28`,
              }}
            >
              <HubIcon
                className="w-4 h-4 transition-all duration-150"
                style={{
                  color: activeMeta.id === "light" ? "#fbbf24" : activeMeta.preview.accent,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
