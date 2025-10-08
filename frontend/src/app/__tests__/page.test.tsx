import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Home from '../page';
import * as api from '@/lib/api';

jest.mock('@/lib/api');
jest.mock('next/link', () => {
  return ({ children, href }: { children: React.ReactNode; href: string }) => {
    return <a href={href}>{children}</a>;
  };
});

const mockedApi = api as jest.Mocked<typeof api>;

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

const renderWithClient = (component: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>{component}</QueryClientProvider>
  );
};

describe('Home Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the search input and header', () => {
    mockedApi.searchMovies.mockResolvedValue({
      data: [],
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });

    mockedApi.listFavorites.mockResolvedValue({
      data: [],
      page: 1,
      limit: 1000,
      total: 0,
      totalPages: 0,
    });

    renderWithClient(<Home />);

    expect(screen.getByText('Movies Diary')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search for your favorite movies...')).toBeInTheDocument();
    expect(screen.getByText('⭐ My Favorites')).toBeInTheDocument();
  });

  it('should display search results when user types', async () => {
    const mockSearchResults = {
      data: [
        {
          imdbID: 'tt0111161',
          Title: 'The Shawshank Redemption',
          Year: '1994',
          Poster: 'poster1.jpg',
        },
        {
          imdbID: 'tt0068646',
          Title: 'The Godfather',
          Year: '1972',
          Poster: 'poster2.jpg',
        },
      ],
      page: 1,
      limit: 10,
      total: 2,
      totalPages: 1,
    };

    mockedApi.searchMovies.mockResolvedValue(mockSearchResults);
    mockedApi.listFavorites.mockResolvedValue({
      data: [],
      page: 1,
      limit: 1000,
      total: 0,
      totalPages: 0,
    });

    renderWithClient(<Home />);

    const searchInput = screen.getByPlaceholderText('Search for your favorite movies...');
    fireEvent.change(searchInput, { target: { value: 'movie' } });

    await waitFor(() => {
      expect(screen.getByText('The Shawshank Redemption')).toBeInTheDocument();
      expect(screen.getByText('The Godfather')).toBeInTheDocument();
    });
  });

  it('should display loading state when searching', async () => {
    mockedApi.searchMovies.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({
        data: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      }), 100))
    );

    mockedApi.listFavorites.mockResolvedValue({
      data: [],
      page: 1,
      limit: 1000,
      total: 0,
      totalPages: 0,
    });

    renderWithClient(<Home />);

    const searchInput = screen.getByPlaceholderText('Search for your favorite movies...');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    await waitFor(() => {
      expect(screen.getByText('Discovering movies in the cosmos...')).toBeInTheDocument();
    });
  });

  it('should toggle favorite status when clicking favorite button', async () => {
    const mockMovie = {
      imdbID: 'tt0111161',
      Title: 'The Shawshank Redemption',
      Year: '1994',
      Poster: 'poster1.jpg',
    };

    mockedApi.searchMovies.mockResolvedValue({
      data: [mockMovie],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });

    mockedApi.listFavorites.mockResolvedValue({
      data: [],
      page: 1,
      limit: 1000,
      total: 0,
      totalPages: 0,
    });

    mockedApi.addFavorite.mockResolvedValue();

    renderWithClient(<Home />);

    const searchInput = screen.getByPlaceholderText('Search for your favorite movies...');
    fireEvent.change(searchInput, { target: { value: 'shawshank' } });

    await waitFor(() => {
      expect(screen.getByText('The Shawshank Redemption')).toBeInTheDocument();
    });

    const favoriteButton = screen.getByText('☆ Add to Favorites');
    fireEvent.click(favoriteButton);

    await waitFor(() => {
      expect(mockedApi.addFavorite).toHaveBeenCalledWith(mockMovie);
    });
  });

  it('should display pagination when there are multiple pages', async () => {
    mockedApi.searchMovies.mockResolvedValue({
      data: [
        { imdbID: 'tt0111161', Title: 'Movie 1', Year: '1994', Poster: 'poster1.jpg' },
      ],
      page: 1,
      limit: 10,
      total: 50,
      totalPages: 5,
    });

    mockedApi.listFavorites.mockResolvedValue({
      data: [],
      page: 1,
      limit: 1000,
      total: 0,
      totalPages: 0,
    });

    renderWithClient(<Home />);

    const searchInput = screen.getByPlaceholderText('Search for your favorite movies...');
    fireEvent.change(searchInput, { target: { value: 'movie' } });

    await waitFor(() => {
      expect(screen.getByText('Found 50 results • Page 1 of 5')).toBeInTheDocument();
      expect(screen.getByText('← Previous')).toBeInTheDocument();
      expect(screen.getByText('Next →')).toBeInTheDocument();
    });
  });

  it('should display "No Poster" placeholder for movies without posters', async () => {
    mockedApi.searchMovies.mockResolvedValue({
      data: [
        { imdbID: 'tt0111161', Title: 'Movie Without Poster', Year: '1994', Poster: 'N/A' },
      ],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });

    mockedApi.listFavorites.mockResolvedValue({
      data: [],
      page: 1,
      limit: 1000,
      total: 0,
      totalPages: 0,
    });

    renderWithClient(<Home />);

    const searchInput = screen.getByPlaceholderText('Search for your favorite movies...');
    fireEvent.change(searchInput, { target: { value: 'movie' } });

    await waitFor(() => {
      expect(screen.getByText('No Poster')).toBeInTheDocument();
    });
  });
});


