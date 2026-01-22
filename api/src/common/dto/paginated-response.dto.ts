import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationMetaDto {
  @ApiProperty({ example: 20, description: 'Number of items on current page' })
  itemCount: number;

  @ApiPropertyOptional({ example: 100, description: 'Total number of items' })
  totalItems?: number;

  @ApiProperty({ example: 20, description: 'Items per page' })
  itemsPerPage: number;

  @ApiPropertyOptional({ example: 5, description: 'Total number of pages' })
  totalPages?: number;

  @ApiProperty({ example: 1, description: 'Current page number' })
  currentPage: number;
}
