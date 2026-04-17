import { IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SsoCallbackRequestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  codeVerifier: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  redirectUri: string;
}

export class SsoLogoutRequestDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  idTokenHint?: string;
}
