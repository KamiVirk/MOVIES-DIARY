import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { MoviesService } from './movies.service';
import type { MovieSummary } from './movies.service';

@Controller('movies')
export class MoviesController {
  constructor(private readonly moviesService: MoviesService) {}

  @Get('search')
  async search(
    @Query('q') q: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return await this.moviesService.search(q, pageNum, limitNum);
  }

  @Get('favorites')
  getFavorites(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 12;
    return this.moviesService.listFavorites(pageNum, limitNum);
  }

  @Post('favorites')
  addFavorite(@Body() movie: MovieSummary) {
    this.moviesService.addFavorite(movie);
    return { ok: true };
  }

  @Delete('favorites/:imdbID')
  removeFavorite(@Param('imdbID') imdbID: string) {
    this.moviesService.removeFavorite(imdbID);
    return { ok: true };
  }
}
