import { Injectable, NotFoundException } from '@nestjs/common';
import axios from 'axios';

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

@Injectable()
export class MoviesService {
  private readonly favorites = new Map<string, MovieSummary>();

  async search(query: string, page = 1, limit = 10): Promise<PaginatedResult<MovieSummary>> {
    if (!query || !query.trim()) {
      return {
        data: [],
        page,
        limit,
        total: 0,
        totalPages: 0,
      };
    }

    const apiKey = process.env.OMDB_API_KEY;
    const url = `https://www.omdbapi.com/?apikey=${apiKey}&s=${encodeURIComponent(
      query,
    )}&page=${page}`;
    const { data } = await axios.get(url, { timeout: 10000 });
    
    if (!data || data.Response === 'False' || !Array.isArray(data.Search)) {
      return {
        data: [],
        page,
        limit,
        total: 0,
        totalPages: 0,
      };
    }
    
    // Deduplicate results using a Map to ensure unique imdbIDs
    const uniqueMovies = new Map<string, MovieSummary>();
    data.Search.forEach((m: any) => {
      if (!uniqueMovies.has(m.imdbID)) {
        uniqueMovies.set(m.imdbID, {
          imdbID: m.imdbID,
          Title: m.Title,
          Year: m.Year,
          Poster: m.Poster,
        });
      }
    });
    
    const movies = Array.from(uniqueMovies.values());
    const total = parseInt(data.totalResults) || movies.length;
    const totalPages = Math.ceil(total / 10); // OMDB uses 10 results per page
    
    return {
      data: movies,
      page,
      limit: 10, // OMDB always returns 10 results per page
      total,
      totalPages,
    };
  }

  addFavorite(movie: MovieSummary): void {
    this.favorites.set(movie.imdbID, movie);
  }

  removeFavorite(imdbID: string): void {
    if (!this.favorites.has(imdbID)) {
      throw new NotFoundException('Favorite not found');
    }
    this.favorites.delete(imdbID);
  }

  listFavorites(page = 1, limit = 12): PaginatedResult<MovieSummary> {
    const allFavorites = Array.from(this.favorites.values());
    const total = allFavorites.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const data = allFavorites.slice(startIndex, endIndex);
    
    return {
      data,
      page,
      limit,
      total,
      totalPages,
    };
  }
}


