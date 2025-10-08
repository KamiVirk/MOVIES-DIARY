import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import FavoritesPage from '../page';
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

describe('Favorites Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the page header and navigation', () => {
    mockedApi.listFavorites.mockResolvedValue({
      data: [],
      page: 1,
      limit: 12,
      total: 0,
      totalPages: 0,
    });

    renderWithClient(<FavoritesPage />);

    expect(screen.getByText('Your Favorites')).toBeInTheDocument();
    expect(screen.getByText('🔍 Back to Search')).toBeInTheDocument();
  });

  it('should display empty state when no favorites', async () => {
    mockedApi.listFavorites.mockResolvedValue({
      data: [],
      page: 1,
      limit: 12,
      total: 0,
      totalPages: 0,
    });

    renderWithClient(<FavoritesPage />);

    await waitFor(() => {
      expect(screen.getByText('No favorites yet')).toBeInTheDocument();
      expect(screen.getByText('Start searching for movies to add to your collection!')).toBeInTheDocument();
    });
  });

  it('should display favorites when they exist', async () => {
    const mockFavorites = {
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
      limit: 12,
      total: 2,
      totalPages: 1,
    };

    mockedApi.listFavorites.mockResolvedValue(mockFavorites);

    renderWithClient(<FavoritesPage />);

    await waitFor(() => {
      expect(screen.getByText('The Shawshank Redemption')).toBeInTheDocument();
      expect(screen.getByText('The Godfather')).toBeInTheDocument();
      expect(screen.getByText('2 favorites')).toBeInTheDocument();
    });
  });

  it('should display singular "favorite" when only one favorite exists', async () => {
    mockedApi.listFavorites.mockResolvedValue({
      data: [
        {
          imdbID: 'tt0111161',
          Title: 'The Shawshank Redemption',
          Year: '1994',
          Poster: 'poster1.jpg',
        },
      ],
      page: 1,
      limit: 12,
      total: 1,
      totalPages: 1,
    });

    renderWithClient(<FavoritesPage />);

    await waitFor(() => {
      expect(screen.getByText('1 favorite')).toBeInTheDocument();
    });
  });

  it('should remove favorite when clicking remove button', async () => {
    const mockFavorites = {
      data: [
        {
          imdbID: 'tt0111161',
          Title: 'The Shawshank Redemption',
          Year: '1994',
          Poster: 'poster1.jpg',
        },
      ],
      page: 1,
      limit: 12,
      total: 1,
      totalPages: 1,
    };

    mockedApi.listFavorites.mockResolvedValue(mockFavorites);
    mockedApi.removeFavorite.mockResolvedValue();

    renderWithClient(<FavoritesPage />);

    await waitFor(() => {
      expect(screen.getByText('The Shawshank Redemption')).toBeInTheDocument();
    });

    const removeButton = screen.getByText('🔴 Remove');
    fireEvent.click(removeButton);

    await waitFor(() => {
      expect(mockedApi.removeFavorite).toHaveBeenCalledWith('tt0111161');
    });
  });

  it('should display pagination when there are multiple pages', async () => {
    const mockFavorites = {
      data: Array.from({ length: 12 }, (_, i) => ({
        imdbID: `tt${i}`,
        Title: `Movie ${i + 1}`,
        Year: '2020',
        Poster: 'poster.jpg',
      })),
      page: 1,
      limit: 12,
      total: 25,
      totalPages: 3,
    };

    mockedApi.listFavorites.mockResolvedValue(mockFavorites);

    renderWithClient(<FavoritesPage />);

    await waitFor(() => {
      expect(screen.getByText('25 favorites • Page 1 of 3')).toBeInTheDocument();
      expect(screen.getByText('← Previous')).toBeInTheDocument();
      expect(screen.getByText('Next →')).toBeInTheDocument();
    });
  });

  it('should change page when clicking pagination buttons', async () => {
    const page1Data = {
      data: Array.from({ length: 12 }, (_, i) => ({
        imdbID: `tt${i}`,
        Title: `Movie ${i + 1}`,
        Year: '2020',
        Poster: 'poster.jpg',
      })),
      page: 1,
      limit: 12,
      total: 25,
      totalPages: 3,
    };

    const page2Data = {
      data: Array.from({ length: 12 }, (_, i) => ({
        imdbID: `tt${i + 12}`,
        Title: `Movie ${i + 13}`,
        Year: '2020',
        Poster: 'poster.jpg',
      })),
      page: 2,
      limit: 12,
      total: 25,
      totalPages: 3,
    };

    mockedApi.listFavorites
      .mockResolvedValueOnce(page1Data)
      .mockResolvedValueOnce(page2Data);

    renderWithClient(<FavoritesPage />);

    await waitFor(() => {
      expect(screen.getByText('Movie 1')).toBeInTheDocument();
    });

    const nextButton = screen.getByText('Next →');
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByText('Movie 13')).toBeInTheDocument();
    });
  });

  it('should display "No Poster" placeholder for movies without posters', async () => {
    mockedApi.listFavorites.mockResolvedValue({
      data: [
        {
          imdbID: 'tt0111161',
          Title: 'Movie Without Poster',
          Year: '1994',
          Poster: 'N/A',
        },
      ],
      page: 1,
      limit: 12,
      total: 1,
      totalPages: 1,
    });

    renderWithClient(<FavoritesPage />);

    await waitFor(() => {
      expect(screen.getByText('No Poster')).toBeInTheDocument();
    });
  });

  it('should scroll to top when changing pages', async () => {
    const mockScrollTo = jest.fn();
    window.scrollTo = mockScrollTo;

    mockedApi.listFavorites.mockResolvedValue({
      data: Array.from({ length: 12 }, (_, i) => ({
        imdbID: `tt${i}`,
        Title: `Movie ${i + 1}`,
        Year: '2020',
        Poster: 'poster.jpg',
      })),
      page: 1,
      limit: 12,
      total: 25,
      totalPages: 3,
    });

    renderWithClient(<FavoritesPage />);

    await waitFor(() => {
      expect(screen.getByText('Movie 1')).toBeInTheDocument();
    });

    const nextButton = screen.getByText('Next →');
    fireEvent.click(nextButton);

    expect(mockScrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});


