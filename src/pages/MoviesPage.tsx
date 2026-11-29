import React, { useState, useMemo } from "react";
import {
  Film,
  Plus,
  Search,
  LayoutGrid,
  List,
  Star,
  Clapperboard,
  CheckCircle2,
  Edit2,
  Trash2,
  AlertTriangle,
  Image as ImageIcon,
  X,
  Info,
} from "lucide-react";
import { useMovies } from "../hooks";
import {
  MovieDetail,
  MovieFilter,
  MovieStatus,
  CreateMovieInput,
  UpdateMovieInput,
} from "../lib/db/types";
import { Button } from "../components/common/Button";
import { Badge } from "../components/common/Badge";
import { Card } from "../components/common/Card";
import { Input } from "../components/common/Input";
import { Modal } from "../components/common/Modal";
import { CatalogueDatabase } from "../lib/catalog/database";
import { cn } from "../lib/utils";

function getTodayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const MoviesPage: React.FC = () => {
  const {
    movies,
    filteredMovies,
    statusFilter,
    setStatusFilter,
    genreFilter,
    setGenreFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    availableGenres,
    loading,
    error,
    createMovie,
    updateMovie,
    deleteMovie,
  } = useMovies("all");

  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [movieToEdit, setMovieToEdit] = useState<MovieDetail | null>(null);
  const [movieToDelete, setMovieToDelete] = useState<MovieDetail | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<MovieDetail | null>(null);
  const [rateModalMovie, setRateModalMovie] = useState<MovieDetail | null>(null);
  const [selfRating, setSelfRating] = useState<number>(8.0);
  const [selfRatingInput, setSelfRatingInput] = useState<string>("8.0");
  const [hoverStar, setHoverStar] = useState<number | null>(null);
  const [isCompletionPrompt, setIsCompletionPrompt] = useState(false);

  // Resolve default ratings from Discover catalogue for any movie lacking an explicit rating
  const defaultRatingMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of movies) {
      if (m.rating !== undefined && m.rating !== null) {
        map.set(m.id, m.rating);
        continue;
      }
      const res = CatalogueDatabase.query(
        { mediaType: "movie", searchQuery: m.title },
        { page: 1, pageSize: 5 }
      );
      const exact = res.items.find(
        (item) =>
          item.primaryTitle.trim().toLowerCase() === m.title.trim().toLowerCase() &&
          (!m.releaseYear || item.releaseYear === m.releaseYear)
      );
      map.set(m.id, exact?.rating ?? 8.0);
    }
    return map;
  }, [movies]);

  const getDisplayRating = (movie: MovieDetail): number => {
    return movie.rating ?? defaultRatingMap.get(movie.id) ?? 8.0;
  };

  // Form State
  const [title, setTitle] = useState("");
  const [releaseYear, setReleaseYear] = useState<string>("2024");
  const [status, setStatus] = useState<MovieStatus>("planned");
  const [rating, setRating] = useState<string>("8.0");
  const [dateWatched, setDateWatched] = useState<string>("2026-11-16");
  const [genres, setGenres] = useState<string[]>(["Sci-Fi"]);
  const [customGenre, setCustomGenre] = useState("");
  const [notes, setNewNotes] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [formError, setFormError] = useState("");

  // Counts for status tabs
  const counts = useMemo(() => {
    return {
      all: movies.length,
      planned: movies.filter((m) => m.status === "planned").length,
      watching: movies.filter((m) => m.status === "watching").length,
      completed: movies.filter((m) => m.status === "completed").length,
    };
  }, [movies]);

  const statusBadgeVariant = (
    s: MovieStatus
  ): "success" | "teal" | "amber" | "default" => {
    switch (s) {
      case "completed":
        return "success";
      case "watching":
        return "teal";
      case "planned":
        return "amber";
      default:
        return "default";
    }
  };

  const handleOpenCreateModal = () => {
    setMovieToEdit(null);
    setTitle("");
    setReleaseYear(String(new Date().getFullYear()));
    setStatus("planned");
    setRating("8.0");
    setDateWatched(getTodayLocalISO());
    setGenres(["Sci-Fi"]);
    setNewNotes("");
    setPosterUrl("");
    setFormError("");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (movie: MovieDetail) => {
    setMovieToEdit(movie);
    setTitle(movie.title);
    setReleaseYear(movie.releaseYear ? String(movie.releaseYear) : "");
    setStatus(movie.status);
    setRating(String(getDisplayRating(movie)));
    setDateWatched(movie.dateWatched || getTodayLocalISO());
    setGenres([...movie.genres]);
    setNewNotes(movie.notes || "");
    setPosterUrl(movie.posterUrl || "");
    setFormError("");
    setIsModalOpen(true);
    if (selectedMovie) setSelectedMovie(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Movie title is required");
      return;
    }

    const yearNum = releaseYear.trim() ? parseInt(releaseYear, 10) : undefined;
    const ratingNum = rating ? parseFloat(rating) : 8.0;
    const dateVal = status === "completed" ? dateWatched : undefined;

    if (movieToEdit) {
      const wasCompleted = movieToEdit.status === "completed";
      const updatePayload: UpdateMovieInput = {
        id: movieToEdit.id,
        title: title.trim(),
        releaseYear: yearNum,
        status,
        rating: ratingNum,
        dateWatched: dateVal,
        genres,
        notes: notes.trim() || undefined,
        posterUrl: posterUrl.trim() || undefined,
      };
      await updateMovie(updatePayload);
      setIsModalOpen(false);

      // Prompt user to rate themselves right after marking a movie completed
      if (!wasCompleted && status === "completed") {
        setRateModalMovie({
          ...movieToEdit,
          ...updatePayload,
          genres,
        });
        setSelfRatingBoth(ratingNum);
        setHoverStar(null);
        setIsCompletionPrompt(true);
      }
      return;
    } else {
      const createPayload: CreateMovieInput = {
        title: title.trim(),
        releaseYear: yearNum,
        status,
        rating: ratingNum,
        dateWatched: dateVal,
        isHistorical: false,
        genres,
        notes: notes.trim() || undefined,
        posterUrl: posterUrl.trim() || undefined,
      };
      await createMovie(createPayload);
    }

    setIsModalOpen(false);
  };

  const setSelfRatingBoth = (val: number) => {
    const clamped = Math.min(10, Math.max(0, Math.round(val * 10) / 10));
    setSelfRating(clamped);
    setSelfRatingInput(clamped.toFixed(1));
  };

  const handleMarkCompleted = async (movie: MovieDetail) => {
    const defaultScore = getDisplayRating(movie);
    const watchedDate = movie.dateWatched || getTodayLocalISO();
    const updatePayload: UpdateMovieInput = {
      id: movie.id,
      title: movie.title,
      releaseYear: movie.releaseYear,
      status: "completed",
      rating: defaultScore,
      dateWatched: watchedDate,
      genres: movie.genres,
      notes: movie.notes,
      posterUrl: movie.posterUrl,
      posterColor: movie.posterColor,
    };
    await updateMovie(updatePayload);
    const updatedMovie: MovieDetail = {
      ...movie,
      status: "completed",
      rating: defaultScore,
      dateWatched: watchedDate,
    };
    setSelectedMovie(updatedMovie);
    setRateModalMovie(updatedMovie);
    setSelfRatingBoth(defaultScore);
    setHoverStar(null);
    setIsCompletionPrompt(true);
  };

  const handleOpenRateMyself = (movie: MovieDetail) => {
    setRateModalMovie(movie);
    setSelfRatingBoth(getDisplayRating(movie));
    setHoverStar(null);
    setIsCompletionPrompt(false);
  };

  const handleSaveSelfRating = async () => {
    if (!rateModalMovie) return;
    const parsed = parseFloat(selfRatingInput);
    const finalRating = Number.isFinite(parsed)
      ? Math.min(10, Math.max(0, Math.round(parsed * 10) / 10))
      : selfRating;
    const watchedDate = rateModalMovie.dateWatched || getTodayLocalISO();
    await updateMovie({
      id: rateModalMovie.id,
      title: rateModalMovie.title,
      releaseYear: rateModalMovie.releaseYear,
      status: rateModalMovie.status,
      rating: finalRating,
      dateWatched: rateModalMovie.status === "completed" ? watchedDate : rateModalMovie.dateWatched,
      genres: rateModalMovie.genres,
      notes: rateModalMovie.notes,
      posterUrl: rateModalMovie.posterUrl,
      posterColor: rateModalMovie.posterColor,
    });
    if (selectedMovie?.id === rateModalMovie.id) {
      setSelectedMovie({
        ...selectedMovie,
        rating: finalRating,
      });
    }
    setRateModalMovie(null);
  };

  const handleConfirmDelete = async () => {
    if (!movieToDelete) return;
    await deleteMovie(movieToDelete.id);
    setMovieToDelete(null);
    if (selectedMovie?.id === movieToDelete.id) {
      setSelectedMovie(null);
    }
  };

  const toggleGenre = (genre: string) => {
    setGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleAddCustomGenre = () => {
    const trimmed = customGenre.trim();
    if (trimmed) {
      if (!genres.includes(trimmed)) {
        setGenres((prev) => [...prev, trimmed]);
      }
      setCustomGenre("");
    }
  };

  const allGenreOptions = useMemo(() => {
    const base = [
      "Sci-Fi",
      "Action",
      "Drama",
      "Thriller",
      "Crime",
      "Comedy",
      "Adventure",
      "Mystery",
      "Animation",
      "Horror",
      "Fantasy",
      "Romance",
      "Documentary",
    ];
    const set = new Set([...base, ...availableGenres, ...genres]);
    return Array.from(set);
  }, [availableGenres, genres]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <Film className="w-4 h-4" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Movie Tracker
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track planned films, active screenings, and permanent completion archives with personal ratings out of 10.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            size="md"
            onClick={handleOpenCreateModal}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Movie
          </Button>
        </div>
      </div>

      {/* Status Segmented Tabs & Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-charcoal-700 pb-3">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-charcoal-800/80 border border-slate-200/80 dark:border-charcoal-700/80">
          {(["all", "planned", "watching", "completed"] as MovieFilter[]).map(
            (tab) => {
              const isActive = statusFilter === tab;
              const count = counts[tab];
              const label = tab.charAt(0).toUpperCase() + tab.slice(1);
              return (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer",
                    isActive
                      ? "bg-white dark:bg-charcoal-700 text-teal-600 dark:text-teal-400 shadow-sm font-semibold border border-slate-200/60 dark:border-charcoal-600"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  )}
                >
                  <span>{label}</span>
                  <span
                    className={cn(
                      "text-[10px] px-1.5 py-0.2 rounded-full font-mono",
                      isActive
                        ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 font-bold"
                        : "bg-slate-200 dark:bg-charcoal-600 text-slate-500 dark:text-slate-400"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            }
          )}
        </div>

        {/* View Toggle & Sorting Controls */}
        <div className="flex items-center gap-2">
          {/* Genre Filter */}
          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="text-xs py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-charcoal-800 border border-slate-200 dark:border-charcoal-600 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer"
          >
            <option value="all">All Genres</option>
            {availableGenres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          {/* Sort Filter */}
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "rating" | "year" | "title" | "dateWatched"
              )
            }
            className="text-xs py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-charcoal-800 border border-slate-200 dark:border-charcoal-600 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer"
          >
            <option value="rating">Rating (Highest)</option>
            <option value="year">Year (Newest)</option>
            <option value="dateWatched">Date Watched</option>
            <option value="title">Title (A-Z)</option>
          </select>

          {/* Grid / Table Toggle */}
          <div className="flex items-center rounded-lg bg-slate-100 dark:bg-charcoal-800 border border-slate-200 dark:border-charcoal-600 p-0.5">
            <button
              onClick={() => setViewMode("grid")}
              className={cn(
                "p-1.5 rounded-md transition-colors cursor-pointer",
                viewMode === "grid"
                  ? "bg-white dark:bg-charcoal-700 text-teal-500 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              )}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={cn(
                "p-1.5 rounded-md transition-colors cursor-pointer",
                viewMode === "table"
                  ? "bg-white dark:bg-charcoal-700 text-teal-500 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              )}
              title="Table View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Search Input Bar (Expands while searching) */}
      <div className="w-full max-w-xs focus-within:max-w-xl transition-all duration-300 ease-out">
        <Input
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by title, notes, or genre..."
          icon={Search}
          clearable
          inputSize="sm"
        />
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-64 rounded-xl bg-slate-100 dark:bg-charcoal-800/50 border border-slate-200 dark:border-charcoal-700/60 animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Error Banner */}
      {error && !loading && (
        <Card className="p-6 text-center border-rose-500/30 bg-rose-500/10">
          <p className="text-xs text-rose-400">Failed to load movies: {error}</p>
        </Card>
      )}

      {/* Empty State */}
      {!loading && filteredMovies.length === 0 && (
        <Card className="text-center py-16 px-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center mx-auto mb-4 border border-teal-500/20">
            <Clapperboard className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No movies match your criteria
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1.5 mb-5 leading-relaxed">
            {searchQuery
              ? `No movie titles or notes found containing "${searchQuery}".`
              : `Your ${statusFilter} list is currently empty. Add films to track.`}
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreateModal}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Add First Movie
          </Button>
        </Card>
      )}

      {/* Movies Grid View */}
      {!loading && viewMode === "grid" && filteredMovies.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredMovies.map((movie) => {
            return (
              <div
                key={movie.id}
                onClick={() => setSelectedMovie(movie)}
                className="group relative flex flex-col rounded-xl bg-white dark:bg-charcoal-800/90 border border-slate-200/80 dark:border-charcoal-700/80 hover:border-teal-500/40 dark:hover:border-teal-500/30 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer overflow-hidden"
              >
                {/* Poster / Artwork */}
                <div
                  className="h-36 w-full relative flex items-center justify-center p-4 bg-gradient-to-br from-charcoal-850 via-charcoal-800 to-charcoal-900 border-b border-slate-100 dark:border-charcoal-700/50"
                  style={{
                    backgroundColor: movie.posterColor || undefined,
                  }}
                >
                  {movie.posterUrl ? (
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-teal-400 shadow-inner group-hover:scale-105 transition-transform">
                      <Film className="w-6 h-6" />
                    </div>
                  )}

                  {/* Top-Right Overlay: Default / Personal Rating & Small Details Icon */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <div
                      className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-charcoal-950/80 backdrop-blur-md border border-white/10 text-amber-400 text-xs font-bold shadow-md"
                      title={
                        movie.rating !== undefined
                          ? `Rating: ${getDisplayRating(movie).toFixed(1)}`
                          : `Default Rating: ${getDisplayRating(movie).toFixed(1)}`
                      }
                    >
                      <Star className="w-3 h-3 fill-amber-400" />
                      <span>{getDisplayRating(movie).toFixed(1)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMovie(movie);
                      }}
                      className="w-6 h-6 rounded-full bg-charcoal-950/80 hover:bg-teal-500/90 text-slate-200 hover:text-white backdrop-blur-md border border-white/15 flex items-center justify-center shadow-md transition-all cursor-pointer"
                      title="Show movie details"
                      aria-label={`Show details for ${movie.title}`}
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Card Title Only (Clean Minimal Front) */}
                <div className="px-3.5 py-3 flex items-center">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1 group-hover:text-teal-500 transition-colors">
                    {movie.title}
                  </h3>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Movies Table View */}
      {!loading && viewMode === "table" && filteredMovies.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-charcoal-700 overflow-hidden bg-white dark:bg-charcoal-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-charcoal-850 border-b border-slate-200 dark:border-charcoal-700 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-3">Year</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Genres</th>
                  <th className="py-3 px-3 text-center">Rating</th>
                  <th className="py-3 px-4">Watched Date</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-charcoal-700/60">
                {filteredMovies.map((movie) => (
                  <tr
                    key={movie.id}
                    onClick={() => setSelectedMovie(movie)}
                    className="hover:bg-slate-50 dark:hover:bg-charcoal-750 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Film className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span>{movie.title}</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-500 dark:text-slate-400">
                      {movie.releaseYear || "—"}
                    </td>
                    <td className="py-3 px-3">
                      <Badge variant={statusBadgeVariant(movie.status)}>
                        {movie.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1">
                        {movie.genres.map((g) => (
                          <span
                            key={g}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-charcoal-700 text-slate-600 dark:text-slate-300"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-amber-400">
                      <div className="flex items-center justify-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400" />
                        <span>{getDisplayRating(movie).toFixed(1)}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                      {movie.dateWatched || "—"}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditModal(movie);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-teal-400"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMovieToDelete(movie);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Movie Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={movieToEdit ? "Edit Movie" : "Add New Movie"}
        description={
          movieToEdit
            ? "Update film details, personal rating, or watch status."
            : "Record a film to your planned watchlist, active viewing, or permanent archive."
        }
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleFormSubmit}
              disabled={!title.trim()}
              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
            >
              {movieToEdit ? "Save Changes" : "Save Movie"}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <Input
            label="Movie Title *"
            value={title}
            onChange={(val) => {
              setTitle(val);
              if (val.trim()) setFormError("");
            }}
            placeholder="e.g. Blade Runner 2049"
            error={formError}
            required
            autoFocus
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Release Year"
              value={releaseYear}
              onChange={setReleaseYear}
              placeholder="e.g. 2017"
              type="number"
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Viewing Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MovieStatus)}
                className="w-full text-xs py-2 px-3 rounded-lg bg-slate-100 dark:bg-charcoal-700 border border-slate-200 dark:border-charcoal-600 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer"
              >
                <option value="planned">Planned (Watchlist)</option>
                <option value="watching">Currently Watching</option>
                <option value="completed">Completed (Archived)</option>
              </select>
            </div>
          </div>

          {/* Rating and Watched Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Personal Rating (/10)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.5"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="flex-1 accent-teal-500 cursor-pointer"
                />
                <span className="font-mono text-sm font-bold text-amber-400 w-10 text-right">
                  {parseFloat(rating).toFixed(1)}
                </span>
              </div>
            </div>

            {status === "completed" && (
              <Input
                label="Completion / Watched Date"
                value={dateWatched}
                onChange={setDateWatched}
                type="date"
              />
            )}
          </div>

          {/* Genres Tagging */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Genre & Tag Selection
              </label>
              <span className="text-[11px] text-slate-400">
                {genres.length} selected
              </span>
            </div>

            {/* Selected Tags Row with Remove Buttons */}
            {genres.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-charcoal-750 border border-slate-200/80 dark:border-charcoal-600/80">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mr-1">
                  Active Tags:
                </span>
                {genres.map((g) => (
                  <span
                    key={g}
                    className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-lg bg-teal-500/15 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/30 font-medium"
                  >
                    <span>{g}</span>
                    <button
                      type="button"
                      onClick={() => toggleGenre(g)}
                      className="hover:text-rose-500 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      title="Remove tag"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Genre Tiles: Presets + Custom Added Tiles */}
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto py-1">
              {allGenreOptions.map((g) => {
                const isSelected = genres.includes(g);
                return (
                  <button
                    type="button"
                    key={g}
                    onClick={() => toggleGenre(g)}
                    className={cn(
                      "text-xs px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1",
                      isSelected
                        ? "bg-teal-500 text-charcoal-950 font-bold shadow-xs scale-102"
                        : "bg-slate-100 dark:bg-charcoal-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-charcoal-600"
                    )}
                  >
                    <span>{g}</span>
                    {isSelected && <CheckCircle2 className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>

            {/* Custom Genre Input */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={customGenre}
                onChange={(e) => setCustomGenre(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomGenre();
                  }
                }}
                placeholder="Type new genre or tag (e.g. Cyberpunk, Noir)..."
                className="flex-1 text-xs py-1.5 px-3 rounded-lg bg-slate-100 dark:bg-charcoal-700 border border-slate-200 dark:border-charcoal-600 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddCustomGenre}
                disabled={!customGenre.trim()}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                Add Tag
              </Button>
            </div>
          </div>

          {/* Optional Poster Image URL */}
          <Input
            label="Poster URL (Optional)"
            value={posterUrl}
            onChange={setPosterUrl}
            placeholder="https://... or local path"
            icon={ImageIcon}
          />

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Personal Notes / Review
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Atmospheric cinematography, director highlights..."
              rows={2}
              className="w-full text-xs p-2.5 rounded-lg bg-slate-100 dark:bg-charcoal-700 border border-slate-200 dark:border-charcoal-600 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500 resize-none"
            />
          </div>
        </form>
      </Modal>

      {/* Inspect Movie Detail Modal */}
      {selectedMovie && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedMovie(null)}
          title={selectedMovie.title}
          description={`Released in ${selectedMovie.releaseYear || "Unknown"} • Status: ${selectedMovie.status}`}
          size="md"
          footer={
            <div className="flex items-center justify-between w-full">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setMovieToDelete(selectedMovie);
                }}
                icon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete
              </Button>

              <div className="flex items-center gap-2 flex-wrap justify-end">
                {selectedMovie.status !== "completed" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleMarkCompleted(selectedMovie)}
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    Mark Completed
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenRateMyself(selectedMovie)}
                    icon={<Star className="w-3.5 h-3.5 fill-amber-300" />}
                  >
                    Rate Myself
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenEditModal(selectedMovie)}
                  icon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Edit Movie
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedMovie(null)}
                >
                  Close
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-charcoal-850 border border-slate-200 dark:border-charcoal-700">
              <div className="flex items-center gap-2">
                <Badge variant={statusBadgeVariant(selectedMovie.status)}>
                  {selectedMovie.status}
                </Badge>
                {selectedMovie.dateWatched && (
                  <span className="text-xs text-slate-400 font-mono">
                    Watched: {selectedMovie.dateWatched}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 font-bold text-amber-400 text-sm">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <span>{getDisplayRating(selectedMovie).toFixed(1)} / 10</span>
                </div>
                {selectedMovie.status === "completed" && (
                  <button
                    type="button"
                    onClick={() => handleOpenRateMyself(selectedMovie)}
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 transition-colors cursor-pointer"
                  >
                    Rate Myself
                  </button>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Genres
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedMovie.genres.map((g) => (
                  <Badge key={g} variant="default">
                    {g}
                  </Badge>
                ))}
              </div>
            </div>

            {selectedMovie.notes && (
              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Personal Review & Notes
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed p-3 rounded-lg bg-slate-50 dark:bg-charcoal-800 border border-slate-200 dark:border-charcoal-700">
                  {selectedMovie.notes}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Dialog */}
      {movieToDelete && (
        <Modal
          isOpen={true}
          onClose={() => setMovieToDelete(null)}
          title="Delete Movie"
          size="sm"
          footer={
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMovieToDelete(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmDelete}
                icon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete Movie
              </Button>
            </div>
          }
        >
          <div className="flex items-start gap-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-200">Are you sure?</p>
              <p className="mt-1 leading-relaxed">
                Permanently delete{" "}
                <span className="font-semibold text-white">
                  "{movieToDelete.title}"
                </span>{" "}
                from your database?
              </p>
            </div>
          </div>
        </Modal>
      )}

      {/* Completion Celebration & Rate Myself Modal */}
      {rateModalMovie && (
        <Modal
          isOpen={true}
          onClose={() => setRateModalMovie(null)}
          title={isCompletionPrompt ? "🎉 Movie Completed!" : "⭐ Rate Myself"}
          description={`"${rateModalMovie.title}" — Keep the default rating or set your own personal score.`}
          size="sm"
          footer={
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRateModalMovie(null)}
              >
                Keep Default
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveSelfRating}
                icon={<Star className="w-3.5 h-3.5 fill-amber-400 text-amber-300" />}
              >
                Save My Rating
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            {/* Editable Score Readout */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-charcoal-850 border border-slate-200 dark:border-charcoal-700">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Your Personal Rating
              </span>
              <div className="flex items-center gap-1.5 font-mono text-lg font-bold text-amber-400">
                <Star className="w-5 h-5 fill-amber-400 shrink-0" />
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={selfRatingInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setSelfRatingInput(raw);
                    const num = parseFloat(raw);
                    if (Number.isFinite(num)) {
                      setSelfRating(Math.min(10, Math.max(0, Math.round(num * 10) / 10)));
                    }
                  }}
                  onBlur={() => setSelfRatingBoth(selfRating)}
                  className="w-16 text-right bg-white dark:bg-charcoal-900 border border-slate-300 dark:border-charcoal-600 rounded-lg px-2 py-0.5 text-base font-bold text-amber-500 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  aria-label="Enter rating out of 10"
                />
                <span className="text-sm text-slate-400">/ 10</span>
              </div>
            </div>

            {/* Interactive 1–10 Star Bar */}
            <div
              className="flex items-center justify-between gap-1 px-1"
              onMouseLeave={() => setHoverStar(null)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((starVal) => {
                const activeLimit = hoverStar ?? selfRating;
                const isFilled = starVal <= Math.round(activeLimit);
                return (
                  <button
                    key={starVal}
                    type="button"
                    onMouseEnter={() => setHoverStar(starVal)}
                    onClick={() => setSelfRatingBoth(starVal)}
                    className="p-1 rounded-md transition-transform hover:scale-125 cursor-pointer"
                    title={`Rate ${starVal} / 10`}
                    aria-label={`Rate ${starVal} out of 10`}
                  >
                    <Star
                      className={cn(
                        "w-5 h-5 transition-colors",
                        isFilled
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300 dark:text-charcoal-600"
                      )}
                    />
                  </button>
                );
              })}
            </div>

            {/* Fine-Grained 0.0 – 10.0 Slider (0.1 steps) */}
            <div className="space-y-1">
              <input
                type="range"
                min="0"
                max="10"
                step="0.1"
                value={selfRating}
                onChange={(e) => setSelfRatingBoth(parseFloat(e.target.value))}
                className="w-full accent-teal-500 cursor-pointer"
                aria-label="Personal movie rating slider out of 10"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>0.0</span>
                <span>5.0</span>
                <span>10.0</span>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default MoviesPage;
