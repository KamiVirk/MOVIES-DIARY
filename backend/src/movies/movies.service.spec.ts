import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { MoviesService, type MovieSummary } from './movies.service';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('MoviesService', () => {
  let service: MoviesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MoviesService],
    }).compile();

    service = module.get<MoviesService>(MoviesService);
    jest.clearAllMocks();
  });

  describe('search', () => {
    it('should return empty result for empty query', async () => {
      const result = await service.search('', 1, 10);
      
      expect(result).toEqual({
        data: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      });
      expect(mockedAxios.get).not.toHaveBeenCalled();
    });

    it('should return empty result for whitespace-only query', async () => {
      const result = await service.search('   ', 1, 10);
      
      expect(result).toEqual({
        data: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      });
      expect(mockedAxios.get).not.toHaveBeenCalled();
    });

    it('should return paginated search results from OMDB API', async () => {
      const mockResponse = {
        data: {
          Search: [
            { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Poster: 'poster1.jpg' },
            { imdbID: 'tt0068646', Title: 'The Godfather', Year: '1972', Poster: 'poster2.jpg' },
          ],
          totalResults: '234',
          Response: 'True',
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.search('movie', 1, 10);

      expect(result).toEqual({
        data: [
          { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Poster: 'poster1.jpg' },
          { imdbID: 'tt0068646', Title: 'The Godfather', Year: '1972', Poster: 'poster2.jpg' },
        ],
        page: 1,
        limit: 10,
        total: 234,
        totalPages: 24,
      });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining('movie'),
        { timeout: 10000 }
      );
    });

    it('should deduplicate movies with same imdbID', async () => {
      const mockResponse = {
        data: {
          Search: [
            { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Poster: 'poster1.jpg' },
            { imdbID: 'tt0111161', Title: 'The Shawshank Redemption (Duplicate)', Year: '1994', Poster: 'poster1.jpg' },
            { imdbID: 'tt0068646', Title: 'The Godfather', Year: '1972', Poster: 'poster2.jpg' },
          ],
          totalResults: '234',
          Response: 'True',
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.search('movie', 1, 10);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].Title).toBe('The Shawshank Redemption');
      expect(result.data[1].Title).toBe('The Godfather');
    });

    it('should return empty result when OMDB API returns no results', async () => {
      const mockResponse = {
        data: {
          Response: 'False',
          Error: 'Movie not found!',
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.search('nonexistentmovie123', 1, 10);

      expect(result).toEqual({
        data: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      });
    });

    it('should handle API errors gracefully', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Network error'));

      await expect(service.search('movie', 1, 10)).rejects.toThrow('Network error');
    });
  });

  describe('addFavorite', () => {
    it('should add a movie to favorites', () => {
      const movie: MovieSummary = {
        imdbID: 'tt0111161',
        Title: 'The Shawshank Redemption',
        Year: '1994',
        Poster: 'poster.jpg',
      };

      service.addFavorite(movie);

      const favorites = service.listFavorites(1, 10);
      expect(favorites.data).toHaveLength(1);
      expect(favorites.data[0]).toEqual(movie);
    });

    it('should replace existing favorite with same imdbID', () => {
      const movie1: MovieSummary = {
        imdbID: 'tt0111161',
        Title: 'Original Title',
        Year: '1994',
        Poster: 'poster1.jpg',
      };

      const movie2: MovieSummary = {
        imdbID: 'tt0111161',
        Title: 'Updated Title',
        Year: '1994',
        Poster: 'poster2.jpg',
      };

      service.addFavorite(movie1);
      service.addFavorite(movie2);

      const favorites = service.listFavorites(1, 10);
      expect(favorites.data).toHaveLength(1);
      expect(favorites.data[0].Title).toBe('Updated Title');
    });
  });

  describe('removeFavorite', () => {
    it('should remove a movie from favorites', () => {
      const movie: MovieSummary = {
        imdbID: 'tt0111161',
        Title: 'The Shawshank Redemption',
        Year: '1994',
        Poster: 'poster.jpg',
      };

      service.addFavorite(movie);
      expect(service.listFavorites(1, 10).data).toHaveLength(1);

      service.removeFavorite('tt0111161');
      expect(service.listFavorites(1, 10).data).toHaveLength(0);
    });

    it('should throw NotFoundException when removing non-existent favorite', () => {
      expect(() => service.removeFavorite('tt9999999')).toThrow(NotFoundException);
    });
  });

  describe('listFavorites', () => {
    it('should return empty list when no favorites', () => {
      const result = service.listFavorites(1, 12);

      expect(result).toEqual({
        data: [],
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 0,
      });
    });

    it('should return paginated favorites', () => {
      // Add 15 favorites
      for (let i = 1; i <= 15; i++) {
        service.addFavorite({
          imdbID: `tt000000${i}`,
          Title: `Movie ${i}`,
          Year: '2020',
          Poster: 'poster.jpg',
        });
      }

      const page1 = service.listFavorites(1, 10);
      expect(page1.data).toHaveLength(10);
      expect(page1.total).toBe(15);
      expect(page1.totalPages).toBe(2);
      expect(page1.page).toBe(1);

      const page2 = service.listFavorites(2, 10);
      expect(page2.data).toHaveLength(5);
      expect(page2.total).toBe(15);
      expect(page2.totalPages).toBe(2);
      expect(page2.page).toBe(2);
    });

    it('should handle custom page size', () => {
      for (let i = 1; i <= 25; i++) {
        service.addFavorite({
          imdbID: `tt000000${i}`,
          Title: `Movie ${i}`,
          Year: '2020',
          Poster: 'poster.jpg',
        });
      }

      const result = service.listFavorites(1, 5);
      expect(result.data).toHaveLength(5);
      expect(result.totalPages).toBe(5);
    });

    it('should return empty array for page beyond total pages', () => {
      service.addFavorite({
        imdbID: 'tt0111161',
        Title: 'Movie 1',
        Year: '2020',
        Poster: 'poster.jpg',
      });

      const result = service.listFavorites(5, 10);
      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(1);
    });
  });
});


