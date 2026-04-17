import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateUserDto {
  @ApiProperty({ example: 'johndoe' })
  @Transform(({ value }) => value?.toLowerCase().trim())
  @IsNotEmpty()
  @IsString()
  @MinLength(3)
  username: string;

  @ApiPropertyOptional({ example: 'password123' })
  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @ApiPropertyOptional({
    example: 'ROLE-00000001',
    description: 'Role ID (e.g., ROLE-00000001 for User)',
  })
  @IsOptional()
  @IsString()
  roleId?: string;

  @ApiPropertyOptional({ example: 'John' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe' })
  @IsOptional()
  @IsString()
  lastName?: string;

  // Organization info
  @ApiProperty({
    example: 'COM001',
    description: 'Company ID (required)',
  })
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @ApiPropertyOptional({
    example: 'CNT001',
    description: 'Contact ID',
  })
  @IsOptional()
  @IsString()
  contactId?: string;
}
