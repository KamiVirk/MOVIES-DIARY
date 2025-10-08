import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { MoviesService } from './../src/movies/movies.service';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('MoviesController (e2e)', () => {
  let app: INestApplication<App>;
  let moviesService: MoviesService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    moviesService = moduleFixture.get<MoviesService>(MoviesService);
    jest.clearAllMocks();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('/movies/search (GET)', () => {
    it('should return search results from OMDB API', async () => {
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

      const response = await request(app.getHttpServer())
        .get('/movies/search?q=movie&page=1')
        .expect(200);

      expect(response.body).toEqual({
        data: [
          { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Poster: 'poster1.jpg' },
          { imdbID: 'tt0068646', Title: 'The Godfather', Year: '1972', Poster: 'poster2.jpg' },
        ],
        page: 1,
        limit: 10,
        total: 234,
        totalPages: 24,
      });
    });

    it('should return empty results for empty query', async () => {
      const response = await request(app.getHttpServer())
        .get('/movies/search?q=')
        .expect(200);

      expect(response.body).toEqual({
        data: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      });
    });

    it('should handle pagination parameters', async () => {
      const mockResponse = {
        data: {
          Search: [
            { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Poster: 'poster1.jpg' },
          ],
          totalResults: '234',
          Response: 'True',
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const response = await request(app.getHttpServer())
        .get('/movies/search?q=movie&page=2&limit=20')
        .expect(200);

      expect(response.body.page).toBe(2);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining('page=2'),
        { timeout: 10000 }
      );
    });

    it('should use default pagination when not provided', async () => {
      const mockResponse = {
        data: {
          Search: [
            { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Poster: 'poster1.jpg' },
          ],
          totalResults: '10',
          Response: 'True',
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const response = await request(app.getHttpServer())
        .get('/movies/search?q=movie')
        .expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(10);
    });
  });

  describe('/movies/favorites (GET)', () => {
    it('should return empty list when no favorites', async () => {
      const response = await request(app.getHttpServer())
        .get('/movies/favorites')
        .expect(200);

      expect(response.body).toEqual({
        data: [],
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 0,
      });
    });

    it('should return paginated favorites', async () => {
      // Add some favorites first
      const movie1 = {
        imdbID: 'tt0111161',
        Title: 'The Shawshank Redemption',
        Year: '1994',
        Poster: 'poster1.jpg',
      };

      const movie2 = {
        imdbID: 'tt0068646',
        Title: 'The Godfather',
        Year: '1972',
        Poster: 'poster2.jpg',
      };

      await request(app.getHttpServer())
        .post('/movies/favorites')
        .send(movie1);

      await request(app.getHttpServer())
        .post('/movies/favorites')
        .send(movie2);

      const response = await request(app.getHttpServer())
        .get('/movies/favorites?page=1&limit=10')
        .expect(200);

      expect(response.body.data).toHaveLength(2);
      expect(response.body.total).toBe(2);
      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(10);
    });

    it('should handle pagination correctly with many favorites', async () => {
      // Add 15 favorites
      for (let i = 1; i <= 15; i++) {
        await request(app.getHttpServer())
          .post('/movies/favorites')
          .send({
            imdbID: `tt000000${i}`,
            Title: `Movie ${i}`,
            Year: '2020',
            Poster: 'poster.jpg',
          });
      }

      const page1Response = await request(app.getHttpServer())
        .get('/movies/favorites?page=1&limit=10')
        .expect(200);

      expect(page1Response.body.data).toHaveLength(10);
      expect(page1Response.body.total).toBe(15);
      expect(page1Response.body.totalPages).toBe(2);

      const page2Response = await request(app.getHttpServer())
        .get('/movies/favorites?page=2&limit=10')
        .expect(200);

      expect(page2Response.body.data).toHaveLength(5);
      expect(page2Response.body.total).toBe(15);
    });

    it('should use default limit when not provided', async () => {
      const response = await request(app.getHttpServer())
        .get('/movies/favorites')
        .expect(200);

      expect(response.body.limit).toBe(12);
    });
  });

  describe('/movies/favorites (POST)', () => {
    it('should add a movie to favorites', async () => {
      const movie = {
        imdbID: 'tt0111161',
        Title: 'The Shawshank Redemption',
        Year: '1994',
        Poster: 'poster1.jpg',
      };

      const response = await request(app.getHttpServer())
        .post('/movies/favorites')
        .send(movie)
        .expect(201);

      expect(response.body).toEqual({ ok: true });

      // Verify it was added
      const favoritesResponse = await request(app.getHttpServer())
        .get('/movies/favorites')
        .expect(200);

      expect(favoritesResponse.body.data).toHaveLength(1);
      expect(favoritesResponse.body.data[0]).toEqual(movie);
    });

    it('should replace existing favorite with same imdbID', async () => {
      const movie1 = {
        imdbID: 'tt0111161',
        Title: 'Original Title',
        Year: '1994',
        Poster: 'poster1.jpg',
      };

      const movie2 = {
        imdbID: 'tt0111161',
        Title: 'Updated Title',
        Year: '1994',
        Poster: 'poster2.jpg',
      };

      await request(app.getHttpServer())
        .post('/movies/favorites')
        .send(movie1)
        .expect(201);

      await request(app.getHttpServer())
        .post('/movies/favorites')
        .send(movie2)
        .expect(201);

      const favoritesResponse = await request(app.getHttpServer())
        .get('/movies/favorites')
        .expect(200);

      expect(favoritesResponse.body.data).toHaveLength(1);
      expect(favoritesResponse.body.data[0].Title).toBe('Updated Title');
    });
  });

  describe('/movies/favorites/:imdbID (DELETE)', () => {
    it('should remove a favorite by imdbID', async () => {
      const movie = {
        imdbID: 'tt0111161',
        Title: 'The Shawshank Redemption',
        Year: '1994',
        Poster: 'poster1.jpg',
      };

      // Add the favorite
      await request(app.getHttpServer())
        .post('/movies/favorites')
        .send(movie);

      // Remove it
      const response = await request(app.getHttpServer())
        .delete('/movies/favorites/tt0111161')
        .expect(200);

      expect(response.body).toEqual({ ok: true });

      // Verify it was removed
      const favoritesResponse = await request(app.getHttpServer())
        .get('/movies/favorites')
        .expect(200);

      expect(favoritesResponse.body.data).toHaveLength(0);
    });

    it('should return 404 when removing non-existent favorite', async () => {
      await request(app.getHttpServer())
        .delete('/movies/favorites/tt9999999')
        .expect(404);
    });

    it('should handle deleting multiple favorites', async () => {
      const movie1 = {
        imdbID: 'tt0111161',
        Title: 'Movie 1',
        Year: '1994',
        Poster: 'poster1.jpg',
      };

      const movie2 = {
        imdbID: 'tt0068646',
        Title: 'Movie 2',
        Year: '1972',
        Poster: 'poster2.jpg',
      };

      await request(app.getHttpServer()).post('/movies/favorites').send(movie1);
      await request(app.getHttpServer()).post('/movies/favorites').send(movie2);

      // Delete first movie
      await request(app.getHttpServer())
        .delete('/movies/favorites/tt0111161')
        .expect(200);

      const favoritesResponse = await request(app.getHttpServer())
        .get('/movies/favorites')
        .expect(200);

      expect(favoritesResponse.body.data).toHaveLength(1);
      expect(favoritesResponse.body.data[0].imdbID).toBe('tt0068646');
    });
  });
});


