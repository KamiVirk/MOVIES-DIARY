"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listFavorites, removeFavorite } from "@/lib/api";

export default function FavoritesPage() {
  const queryClient = useQueryClient();
  const { data: favorites = [] } = useQuery({
    queryKey: ["favorites"],
    queryFn: () => listFavorites(),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => removeFavorite(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  return (
    <div className="min-h-screen px-6 py-10 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-12">
        <h1 className="text-4xl font-bold header-title">Your Favorites</h1>
        <nav className="text-sm">
          <Link className="nav-link px-4 py-2 rounded-lg glass-card" href="/">
            🔍 Back to Search
          </Link>
        </nav>
      </header>

      {favorites.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">⭐</div>
          <p className="text-xl text-gray-400">No favorites yet</p>
          <p className="text-sm text-gray-500 mt-2">Start searching for movies to add to your collection!</p>
        </div>
      ) : (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {favorites.map((m) => (
            <article key={m.imdbID} className="glass-card rounded-lg overflow-hidden transition-all duration-300">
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
                  onClick={() => delMut.mutate(m.imdbID)}
                  className="btn-favorite text-sm px-4 py-2 rounded-lg w-full glass-card text-gray-200 hover:text-white hover:bg-red-600/20 transition-all"
                  disabled={delMut.isPending}
                >
                  🔴 Remove
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}



