import { Test, TestingModule } from '@nestjs/testing';
import { TaxRulesService } from './tax-rules.service';

describe('TaxRulesService', () => {
  let service: TaxRulesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TaxRulesService],
    }).compile();

    service = module.get<TaxRulesService>(TaxRulesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
