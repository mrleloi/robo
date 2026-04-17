import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateInvestmentRedemptionDto } from '@presentation/http/withdraw-request/dto/create-investment-redemption.dto';
import { RedemptionType } from '@persistence/entities/enums';

describe('CreateInvestmentRedemptionDto', () => {
  const validPartialDto = {
    accountId: 'ACC-00000001',
    holdingId: 'HLD-00000001',
    instrumentId: 'INS-00000001',
    instrumentCode: 'AAPL',
    instrumentName: 'Apple Inc.',
    quantity: 100,
    redemptionType: RedemptionType.PARTIAL,
    settlementCurrency: 'USD',
    estimatedValue: 15000.5,
  };

  const validFullDto = {
    accountId: 'ACC-00000001',
    redemptionType: RedemptionType.FULL,
    settlementCurrency: 'USD',
  };

  it('should pass validation with valid partial redemption data', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, validPartialDto);
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should pass validation with valid full redemption data (no holding fields)', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, validFullDto);
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail validation when accountId is empty', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      accountId: '',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'accountId')).toBe(true);
  });

  it('should fail validation when redemptionType is invalid', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      redemptionType: 'invalid',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'redemptionType')).toBe(true);
  });

  it('should fail validation when settlementCurrency is too short', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      settlementCurrency: 'US',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'settlementCurrency')).toBe(true);
  });

  it('should fail validation when settlementCurrency is too long', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      settlementCurrency: 'USDD',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'settlementCurrency')).toBe(true);
  });

  it('should fail validation for partial redemption when holdingId is missing', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      holdingId: undefined,
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'holdingId')).toBe(true);
  });

  it('should fail validation for partial redemption when instrumentId is missing', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      instrumentId: undefined,
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'instrumentId')).toBe(true);
  });

  it('should fail validation for partial redemption when quantity is missing', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      quantity: undefined,
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'quantity')).toBe(true);
  });

  it('should fail validation when quantity is negative', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      quantity: -10,
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'quantity')).toBe(true);
  });

  it('should fail validation when estimatedValue is negative', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      estimatedValue: -100,
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'estimatedValue')).toBe(true);
  });

  it('should pass validation when estimatedValue is omitted', async () => {
    const { estimatedValue: _estimatedValue, ...dtoWithoutEstimated } =
      validPartialDto;
    const dto = plainToInstance(
      CreateInvestmentRedemptionDto,
      dtoWithoutEstimated,
    );
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail validation when instrumentCode exceeds max length', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      instrumentCode: 'A'.repeat(21),
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'instrumentCode')).toBe(true);
  });

  it('should fail validation when instrumentName exceeds max length', async () => {
    const dto = plainToInstance(CreateInvestmentRedemptionDto, {
      ...validPartialDto,
      instrumentName: 'A'.repeat(101),
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'instrumentName')).toBe(true);
  });
});
