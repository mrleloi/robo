import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { BasePaginationQueryDto } from '@shared/dto/base-pagination-query.dto';
import {
  InfinityPaginationResponseDto,
  InfinityPaginationResponse,
} from '@shared/dto/infinity-pagination-response.dto';
import { PaginatedResponseDto } from '@shared/dto/paginated-response.dto';
import {
  FilterUserDto,
  SortUserDto,
  QueryUserDto,
} from '@shared/dto/query-user.dto';
import { RoleDto } from '@shared/dto/role.dto';

describe('Shared DTOs', () => {
  describe('BasePaginationQueryDto', () => {
    it('should have default values', () => {
      const dto = new BasePaginationQueryDto();
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(20);
      expect(dto.sortOrder).toBe('DESC');
    });

    it('should accept valid values', async () => {
      const dto = plainToInstance(BasePaginationQueryDto, {
        page: 2,
        limit: 50,
        sortOrder: 'ASC',
      });
      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should reject page < 1', async () => {
      const dto = plainToInstance(BasePaginationQueryDto, { page: 0 });
      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should reject limit > 100', async () => {
      const dto = plainToInstance(BasePaginationQueryDto, { limit: 200 });
      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should reject invalid sortOrder', async () => {
      const dto = plainToInstance(BasePaginationQueryDto, {
        sortOrder: 'INVALID',
      });
      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('InfinityPaginationResponseDto', () => {
    it('should be instantiable', () => {
      const dto = new InfinityPaginationResponseDto<string>();
      dto.data = ['item1', 'item2'];
      dto.hasNextPage = true;
      expect(dto.data).toHaveLength(2);
      expect(dto.hasNextPage).toBe(true);
    });
  });

  describe('InfinityPaginationResponse factory', () => {
    it('should create a named abstract class', () => {
      class TestDto {
        name: string;
      }
      const PaginationClass = InfinityPaginationResponse(TestDto);
      expect(PaginationClass.name).toBe('InfinityPaginationTestDtoResponseDto');
    });
  });

  describe('PaginatedResponseDto', () => {
    it('should hold pagination data', () => {
      const dto = new PaginatedResponseDto<string>();
      dto.items = ['a', 'b'];
      dto.total = 10;
      dto.page = 1;
      dto.limit = 2;
      dto.totalPages = 5;
      expect(dto.items).toEqual(['a', 'b']);
      expect(dto.total).toBe(10);
      expect(dto.totalPages).toBe(5);
    });
  });

  describe('RoleDto', () => {
    it('should accept numeric id', async () => {
      const dto = plainToInstance(RoleDto, { id: 1 });
      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });
  });

  describe('FilterUserDto', () => {
    it('should accept roles array', () => {
      const dto = plainToInstance(FilterUserDto, {
        roles: [{ id: 1 }, { id: 2 }],
      });
      expect(dto.roles).toHaveLength(2);
    });

    it('should accept null roles', () => {
      const dto = plainToInstance(FilterUserDto, { roles: null });
      expect(dto.roles).toBeNull();
    });

    it('should accept undefined roles', () => {
      const dto = new FilterUserDto();
      expect(dto.roles).toBeUndefined();
    });
  });

  describe('SortUserDto', () => {
    it('should accept valid sort fields', async () => {
      const dto = plainToInstance(SortUserDto, {
        orderBy: 'createdAt',
        order: 'DESC',
      });
      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });
  });

  describe('QueryUserDto', () => {
    it('should transform page and limit from strings', () => {
      const dto = plainToInstance(QueryUserDto, {
        page: '3',
        limit: '25',
      });
      expect(dto.page).toBe(3);
      expect(dto.limit).toBe(25);
    });

    it('should use default page=1 when value is falsy', () => {
      const dto = plainToInstance(QueryUserDto, { page: '' });
      expect(dto.page).toBe(1);
    });

    it('should use default limit=10 when value is falsy', () => {
      const dto = plainToInstance(QueryUserDto, { limit: '' });
      expect(dto.limit).toBe(10);
    });

    it('should transform filters from JSON string', () => {
      const dto = plainToInstance(QueryUserDto, {
        filters: JSON.stringify({ roles: [{ id: 1 }] }),
      });
      expect(dto.filters).toBeDefined();
      expect(dto.filters).toBeInstanceOf(FilterUserDto);
    });

    it('should handle undefined filters', () => {
      const dto = plainToInstance(QueryUserDto, {});
      expect(dto.filters).toBeUndefined();
    });

    it('should transform sort from JSON string', () => {
      const dto = plainToInstance(QueryUserDto, {
        sort: JSON.stringify([{ orderBy: 'createdAt', order: 'ASC' }]),
      });
      expect(dto.sort).toBeDefined();
    });

    it('should handle undefined sort', () => {
      const dto = plainToInstance(QueryUserDto, {});
      expect(dto.sort).toBeUndefined();
    });
  });
});
