import axios from 'axios';
import { searchMovies, listFavorites, addFavorite, removeFavorite, type MovieSummary } from '../api';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('API Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedAxios.create.mockReturnValue(mockedAxios);
  });

  describe('searchMovies', () => {
    it('should return empty result for empty query', async () => {
      const result = await searchMovies('');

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
      const result = await searchMovies('   ');

      expect(result).toEqual({
        data: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      });
      expect(mockedAxios.get).not.toHaveBeenCalled();
    });

    it('should fetch search results from API', async () => {
      const mockResponse = {
        data: {
          data: [
            { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Poster: 'poster1.jpg' },
            { imdbID: 'tt0068646', Title: 'The Godfather', Year: '1972', Poster: 'poster2.jpg' },
          ],
          page: 1,
          limit: 10,
          total: 234,
          totalPages: 24,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await searchMovies('movie', 1, 10);

      expect(result).toEqual(mockResponse.data);
      expect(mockedAxios.get).toHaveBeenCalledWith('/movies/search', {
        params: { q: 'movie', page: 1, limit: 10 },
      });
    });

    it('should use default pagination parameters', async () => {
      const mockResponse = {
        data: {
          data: [],
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await searchMovies('test');

      expect(mockedAxios.get).toHaveBeenCalledWith('/movies/search', {
        params: { q: 'test', page: 1, limit: 10 },
      });
    });

    it('should handle API errors', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Network error'));

      await expect(searchMovies('movie')).rejects.toThrow('Network error');
    });
  });

  describe('listFavorites', () => {
    it('should fetch favorites from API', async () => {
      const mockResponse = {
        data: {
          data: [
            { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Poster: 'poster1.jpg' },
          ],
          page: 1,
          limit: 12,
          total: 1,
          totalPages: 1,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await listFavorites(1, 12);

      expect(result).toEqual(mockResponse.data);
      expect(mockedAxios.get).toHaveBeenCalledWith('/movies/favorites', {
        params: { page: 1, limit: 12 },
      });
    });

    it('should use default pagination parameters', async () => {
      const mockResponse = {
        data: {
          data: [],
          page: 1,
          limit: 12,
          total: 0,
          totalPages: 0,
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await listFavorites();

      expect(mockedAxios.get).toHaveBeenCalledWith('/movies/favorites', {
        params: { page: 1, limit: 12 },
      });
    });

    it('should handle API errors', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Server error'));

      await expect(listFavorites()).rejects.toThrow('Server error');
    });
  });

  describe('addFavorite', () => {
    it('should add a favorite via API', async () => {
      const movie: MovieSummary = {
        imdbID: 'tt0111161',
        Title: 'The Shawshank Redemption',
        Year: '1994',
        Poster: 'poster1.jpg',
      };

      mockedAxios.post.mockResolvedValue({ data: { ok: true } });

      await addFavorite(movie);

      expect(mockedAxios.post).toHaveBeenCalledWith('/movies/favorites', movie);
    });

    it('should handle API errors', async () => {
      const movie: MovieSummary = {
        imdbID: 'tt0111161',
        Title: 'The Shawshank Redemption',
        Year: '1994',
        Poster: 'poster1.jpg',
      };

      mockedAxios.post.mockRejectedValue(new Error('Failed to add'));

      await expect(addFavorite(movie)).rejects.toThrow('Failed to add');
    });
  });

  describe('removeFavorite', () => {
    it('should remove a favorite via API', async () => {
      mockedAxios.delete.mockResolvedValue({ data: { ok: true } });

      await removeFavorite('tt0111161');

      expect(mockedAxios.delete).toHaveBeenCalledWith('/movies/favorites/tt0111161');
    });

    it('should handle API errors', async () => {
      mockedAxios.delete.mockRejectedValue(new Error('Not found'));

      await expect(removeFavorite('tt9999999')).rejects.toThrow('Not found');
    });
  });
});


