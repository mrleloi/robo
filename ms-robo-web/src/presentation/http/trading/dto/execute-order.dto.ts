import { IsOptional, IsNumber, IsInt, Min } from 'class-validator';

export class ExecuteOrderDto {
  @IsOptional()
  @IsNumber()
  executionPrice?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  executedQuantity?: number;
}
