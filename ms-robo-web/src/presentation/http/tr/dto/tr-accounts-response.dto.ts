import { ApiProperty } from '@nestjs/swagger';

export class TrAccountDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ nullable: true })
  name: string | null;

  @ApiProperty({ nullable: true })
  userId: string | null;

  @ApiProperty()
  clientName: string;

  @ApiProperty({ nullable: true })
  username: string | null;

  @ApiProperty()
  status: string;
}

export class TrAccountsResponseDto {
  @ApiProperty({ type: () => [TrAccountDto] })
  data: TrAccountDto[];
}
