import axios from 'axios';

const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000';

export const api = axios.create({ baseURL });

export type MovieSummary = {
  imdbID: string;
  Title: string;
  Year: string;
  Poster: string;
};

export type PaginatedResult<T> = {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export async function searchMovies(query: string, page = 1, limit = 10): Promise<PaginatedResult<MovieSummary>> {
  if (!query.trim()) {
    return {
      data: [],
      page,
      limit,
      total: 0,
      totalPages: 0,
    };
  }
  const { data } = await api.get('/movies/search', { params: { q: query, page, limit } });
  return data;
}

export async function listFavorites(page = 1, limit = 12): Promise<PaginatedResult<MovieSummary>> {
  const { data } = await api.get('/movies/favorites', { params: { page, limit } });
  return data;
}

export async function addFavorite(movie: MovieSummary): Promise<void> {
  await api.post('/movies/favorites', movie);
}

export async function removeFavorite(imdbID: string): Promise<void> {
  await api.delete(`/movies/favorites/${imdbID}`);
}



