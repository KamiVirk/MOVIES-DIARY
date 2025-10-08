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
  async search(@Query('q') q: string) {
    const results = await this.moviesService.search(q);
    return { results };
  }

  @Get('favorites')
  getFavorites() {
    return { favorites: this.moviesService.listFavorites() };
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
