import axios from 'axios';

const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000';

export const api = axios.create({ baseURL });

export type MovieSummary = {
  imdbID: string;
  Title: string;
  Year: string;
  Poster: string;
};

export async function searchMovies(query: string): Promise<MovieSummary[]> {
  if (!query.trim()) return [];
  const { data } = await api.get('/movies/search', { params: { q: query } });
  return data.results ?? [];
}

export async function listFavorites(): Promise<MovieSummary[]> {
  const { data } = await api.get('/movies/favorites');
  return data.favorites ?? [];
}

export async function addFavorite(movie: MovieSummary): Promise<void> {
  await api.post('/movies/favorites', movie);
}

export async function removeFavorite(imdbID: string): Promise<void> {
  await api.delete(`/movies/favorites/${imdbID}`);
}



