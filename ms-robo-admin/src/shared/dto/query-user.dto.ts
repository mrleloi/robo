import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Transform, Type, plainToInstance } from 'class-transformer';
import { RoleDto } from './role.dto';

/**
 * Valid sort fields for user queries
 */
type UserSortField =
  | 'id'
  | 'username'
  | 'role'
  | 'firstName'
  | 'lastName'
  | 'companyId'
  | 'contactId'
  | 'createdAt'
  | 'updatedAt';

/**
 * Filter options for querying users.
 *
 * Migration note: New code should use QueryUsersDto from @presentation/http/identity/dto instead.
 * This DTO exists for backward compatibility with legacy repository implementations.
 */
export class FilterUserDto {
  @ApiPropertyOptional({ type: () => [RoleDto] })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => RoleDto)
  roles?: RoleDto[] | null;
}

/**
 * Sort options for querying users.
 *
 * Migration note: New code should use QueryUsersDto from @presentation/http/identity/dto instead.
 * This DTO exists for backward compatibility with legacy repository implementations.
 */
export class SortUserDto {
  @ApiProperty({
    example: 'createdAt',
    description: 'Field to sort by',
    enum: [
      'id',
      'username',
      'role',
      'firstName',
      'lastName',
      'companyId',
      'contactId',
      'createdAt',
      'updatedAt',
    ],
  })
  @Type(() => String)
  @IsString()
  orderBy: UserSortField;

  @ApiProperty()
  @IsString()
  order: string;
}

/**
 * Query DTO for listing users with pagination, filtering, and sorting.
 *
 * Migration note: New code should use QueryUsersDto from @presentation/http/identity/dto instead.
 * This DTO exists for backward compatibility with legacy repository implementations.
 */
export class QueryUserDto {
  @ApiPropertyOptional()
  @Transform(({ value }) => (value ? Number(value) : 1))
  @IsNumber()
  @IsOptional()
  page?: number;

  @ApiPropertyOptional()
  @Transform(({ value }) => (value ? Number(value) : 10))
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @Transform(({ value }) =>
    value ? plainToInstance(FilterUserDto, JSON.parse(value)) : undefined,
  )
  @ValidateNested()
  @Type(() => FilterUserDto)
  filters?: FilterUserDto | null;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @Transform(({ value }) => {
    return value ? plainToInstance(SortUserDto, JSON.parse(value)) : undefined;
  })
  @ValidateNested({ each: true })
  @Type(() => SortUserDto)
  sort?: SortUserDto[] | null;
}
