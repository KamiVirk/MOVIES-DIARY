import { Injectable, NotFoundException } from '@nestjs/common';
import axios from 'axios';

export type MovieSummary = {
  imdbID: string;
  Title: string;
  Year: string;
  Poster: string;
};

@Injectable()
export class MoviesService {
  private readonly favorites = new Map<string, MovieSummary>();

  async search(query: string): Promise<MovieSummary[]> {
    if (!query || !query.trim()) return [];
    const apiKey = process.env.OMDB_API_KEY;
    const url = `https://www.omdbapi.com/?apikey=${apiKey}&s=${encodeURIComponent(
      query,
    )}`;
    const { data } = await axios.get(url, { timeout: 10000 });
    if (!data || data.Response === 'False' || !Array.isArray(data.Search)) {
      return [];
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
    
    return Array.from(uniqueMovies.values());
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

  listFavorites(): MovieSummary[] {
    return Array.from(this.favorites.values());
  }
}


