"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addFavorite, listFavorites, removeFavorite, searchMovies, type MovieSummary } from "@/lib/api";
import Link from "next/link";

export default function Home() {
  const [query, setQuery] = useState("");
  const queryClient = useQueryClient();

  const { data: results = [], isFetching } = useQuery({
    queryKey: ["search", query],
    queryFn: () => searchMovies(query),
    enabled: query.trim().length > 0,
  });

  const { data: favorites = [] } = useQuery({
    queryKey: ["favorites"],
    queryFn: () => listFavorites(),
  });

  const favIds = new Set(favorites.map((f) => f.imdbID));

  const addMut = useMutation({
    mutationFn: (m: MovieSummary) => addFavorite(m),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => removeFavorite(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  const toggleFavorite = (m: MovieSummary) => {
    if (favIds.has(m.imdbID)) delMut.mutate(m.imdbID);
    else addMut.mutate(m);
  };

  return (
    <div className="min-h-screen px-6 py-10 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-12">
        <h1 className="text-4xl font-bold header-title">Movies Diary</h1>
        <nav className="text-sm">
          <Link className="nav-link px-4 py-2 rounded-lg glass-card" href="/favorites">
            ⭐ My Favorites
          </Link>
        </nav>
      </header>

      <div className="flex gap-3 mb-8">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for your favorite movies..."
          className="w-full search-input rounded-lg px-4 py-3 text-lg"
        />
      </div>

      {isFetching && <p className="text-sm loading-text mb-4">Discovering movies in the cosmos...</p>}

      <section className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {results.map((m) => (
          <article key={m.imdbID} className="glass-card rounded-lg overflow-hidden transition-all duration-300">
            {/* Poster */}
            <div className="movie-poster">
              {m.Poster && m.Poster !== "N/A" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.Poster} alt={m.Title} className="w-full h-64 object-cover" />
              ) : (
                <div className="w-full h-64 bg-gradient-to-br from-purple-900/20 to-blue-900/20 grid place-items-center text-sm text-gray-400">
                  <div className="text-center">
                    <div className="text-4xl mb-2">🎬</div>
                    <div>No Poster</div>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4">
              <h3 className="font-semibold line-clamp-2 text-white mb-1">{m.Title}</h3>
              <p className="text-xs text-gray-400 mb-4">{m.Year}</p>
              <button
                onClick={() => toggleFavorite(m)}
                className={`btn-favorite text-sm px-4 py-2 rounded-lg w-full transition-all ${
                  favIds.has(m.imdbID) 
                    ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white" 
                    : "glass-card text-gray-200 hover:text-white"
                }`}
                disabled={addMut.isPending || delMut.isPending}
              >
                {favIds.has(m.imdbID) ? "⭐ Favorited" : "☆ Add to Favorites"}
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
