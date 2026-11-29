import React, { useState, useEffect } from "react";
import { Star, Check, Plus, Film, Tv, Globe, Info, X } from "lucide-react";
import { MediaCatalogItem } from "../../lib/catalog/types";
import { CatalogueClient } from "../../lib/catalog/client";

interface DiscoverCardProps {
  item: MediaCatalogItem;
  onSelect: (item: MediaCatalogItem) => void;
  onWatchlistChanged?: () => void;
}

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  kn: "Kannada",
  de: "German",
  es: "Spanish",
  ja: "Japanese",
  ko: "Korean",
  fr: "French",
  it: "Italian",
};

export const DiscoverCard: React.FC<DiscoverCardProps> = ({
  item,
  onSelect,
  onWatchlistChanged,
}) => {
  const [isInWatchlist, setIsInWatchlist] = useState<boolean>(false);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [showDetails, setShowDetails] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    CatalogueClient.isItemInWatchlist(
      item.primaryTitle,
      item.releaseYear,
      item.mediaType
    ).then((inList) => {
      if (mounted) setIsInWatchlist(inList);
    });
    return () => {
      mounted = false;
    };
  }, [item.primaryTitle, item.releaseYear, item.mediaType]);

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isInWatchlist || isAdding) return;

    setIsAdding(true);
    const result = await CatalogueClient.addToWatchlist(item);
    setIsAdding(false);

    if (result.success || result.alreadyExisted) {
      setIsInWatchlist(true);
      onWatchlistChanged?.();
    }
  };

  const originalLangName =
    LANGUAGE_LABELS[item.originalLanguage.toLowerCase()] ||
    item.originalLanguage.toUpperCase();

  return (
    <div
      onClick={() => onSelect(item)}
      className="group relative flex flex-col rounded-xl bg-charcoal-900/60 border border-charcoal-800/80 hover:border-teal-500/50 hover:bg-charcoal-850/80 transition-all duration-200 overflow-hidden cursor-pointer shadow-sm hover:shadow-md hover:shadow-teal-950/20"
    >
      {/* Poster Image Container */}
      <div className="relative aspect-[2/3] w-full bg-charcoal-950 overflow-hidden">
        {item.posterUrl ? (
          <img
            src={item.posterUrl}
            alt={item.primaryTitle}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onError={(e) => {
              // Fallback to placeholder visual on image load failure
              (e.currentTarget as HTMLElement).style.display = "none";
            }}
          />
        ) : null}

        {/* Fallback Graphic if no image or error */}
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-charcoal-900 to-charcoal-950 -z-0">
          {item.mediaType === "movie" ? (
            <Film className="w-12 h-12 text-charcoal-700 mb-2" />
          ) : (
            <Tv className="w-12 h-12 text-charcoal-700 mb-2" />
          )}
          <span className="text-xs font-medium text-charcoal-400 line-clamp-2">
            {item.primaryTitle}
          </span>
        </div>

        {/* Top-Right Overlay: Rating & Small Details Icon Only */}
        <div className="absolute top-2 right-2 flex items-center gap-1.5 z-20">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-charcoal-950/85 backdrop-blur-md text-amber-400 border border-amber-500/30 shadow">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            {item.rating.toFixed(1)}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowDetails((prev) => !prev);
            }}
            className={`w-6 h-6 rounded-full flex items-center justify-center backdrop-blur-md border shadow transition-all cursor-pointer ${
              showDetails
                ? "bg-teal-500 text-white border-teal-400"
                : "bg-charcoal-950/85 hover:bg-teal-500/90 text-charcoal-200 hover:text-white border-charcoal-700/70"
            }`}
            title={showDetails ? "Hide details" : "Show details"}
            aria-label={showDetails ? `Hide details for ${item.primaryTitle}` : `Show details for ${item.primaryTitle}`}
          >
            {showDetails ? <X className="w-3.5 h-3.5" /> : <Info className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Details Drawer Overlay (Only visible when top-right details icon is toggled) */}
        <div
          onClick={(e) => {
            if (showDetails) {
              e.stopPropagation();
            }
          }}
          className={`absolute inset-0 z-10 p-3.5 pt-10 flex flex-col justify-between bg-charcoal-950/92 backdrop-blur-md transition-opacity duration-200 ${
            showDetails ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
          aria-hidden={!showDetails}
        >
          <div className="space-y-2 overflow-y-auto">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold uppercase bg-charcoal-800 text-charcoal-200 border border-charcoal-700">
                {item.mediaType === "movie" ? (
                  <Film className="w-2.5 h-2.5 text-teal-400" />
                ) : (
                  <Tv className="w-2.5 h-2.5 text-indigo-400" />
                )}
                {item.mediaType === "movie" ? "Movie" : `${item.totalSeasons || 1}S`}
              </span>
              <span className="font-mono font-semibold text-charcoal-300">
                {item.releaseYear}
              </span>
            </div>

            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-teal-500/15 text-teal-300 border border-teal-500/25">
              <Globe className="w-2.5 h-2.5" />
              {originalLangName}
            </div>

            {item.originalTitle !== item.primaryTitle && (
              <p className="text-[11px] text-charcoal-400 italic line-clamp-2">
                Orig: {item.originalTitle}
              </p>
            )}

            <div className="flex flex-wrap gap-1 pt-0.5">
              {item.genres.slice(0, 3).map((genre) => (
                <span
                  key={genre}
                  className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-charcoal-800 text-charcoal-300 border border-charcoal-700/60"
                >
                  {genre}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(item);
            }}
            className="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 transition-colors cursor-pointer"
          >
            Full Overview
          </button>
        </div>
      </div>

      {/* Card Title Only & Watchlist Action */}
      <div className="flex flex-col flex-1 p-3.5 gap-2">
        <h3 className="font-semibold text-sm text-charcoal-100 group-hover:text-teal-400 transition-colors line-clamp-1">
          {item.primaryTitle}
        </h3>

        {/* Action Button: Add to Watchlist */}
        <button
          onClick={handleQuickAdd}
          disabled={isInWatchlist || isAdding}
          className={`w-full mt-auto inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
            isInWatchlist
              ? "bg-teal-500/10 text-teal-300 border border-teal-500/30 cursor-default"
              : "bg-charcoal-800 hover:bg-teal-500 hover:text-charcoal-950 text-charcoal-200 border border-charcoal-700"
          }`}
          title={
            isInWatchlist
              ? "Already in Watchlist"
              : `Add "${item.primaryTitle}" to Watchlist`
          }
        >
          {isInWatchlist ? (
            <>
              <Check className="w-3.5 h-3.5 text-teal-400" />
              <span>In Watchlist</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>{isAdding ? "Adding..." : "Add to Watchlist"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
