import { Module } from '@nestjs/common';
import { CalculationService } from './services/calculation.service';
import { ContractCalculationService } from './services/contract-calculation.service';

@Module({
  providers: [CalculationService, ContractCalculationService],
  exports: [CalculationService, ContractCalculationService],
})
export class CalculationModule {}
