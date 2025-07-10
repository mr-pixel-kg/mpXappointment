import { applyDecorators } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';

export function ApiPaginationQuery() {
  return applyDecorators(
    ApiQuery({ name: 'page', required: false, type: Number, example: 1 }),
    ApiQuery({ name: 'limit', required: false, type: Number, example: 10 }),
    ApiQuery({
      name: 'search',
      required: false,
      description: 'Search by user name or email',
    }),
    ApiQuery({
      name: 'sortBy',
      required: false,
      example: 'createdAt:DESC',
      description:
        'Sort results by field in the format "field:direction" (e.g., "createdAt:DESC", "name:ASC")',
    }),
  );
}
