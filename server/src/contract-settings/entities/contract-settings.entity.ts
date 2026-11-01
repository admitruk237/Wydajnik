import {
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { AkordThreshold } from './akord-threshold.entity';
import { CustomBonus } from './custom-bonus.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';
import { DEFAULT_SETTLEMENT_PERIOD_MONTHS } from '../constants/settlement-period.constants';

@Entity('contract_settings')
export class ContractSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, (u) => u.contractSettings, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  monthlySalary: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  minimumWage: number;

  @Column({ default: false })
  isUnder26: boolean;

  @Column({ default: false })
  ppkEnabled: boolean;

  @Column({ default: false })
  elevatedTaxCosts: boolean;

  @Column({ type: 'int', default: DEFAULT_SETTLEMENT_PERIOD_MONTHS })
  settlementPeriodMonths: number;

  @OneToMany(() => AkordThreshold, (t) => t.contractSettings, {
    cascade: true,
    eager: true,
    orphanedRowAction: 'delete',
  })
  akordThresholds: AkordThreshold[];

  @OneToMany(() => CustomBonus, (b) => b.contractSettings, {
    cascade: true,
    eager: true,
    orphanedRowAction: 'delete',
  })
  customBonuses: CustomBonus[];
}
