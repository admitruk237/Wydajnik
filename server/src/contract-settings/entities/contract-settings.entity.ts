import { Column, Entity, JoinColumn, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { AkordThreshold } from './akord-threshold.entity';
import { CustomBonus } from './custom-bonus.entity';
import { NumericTransformer } from '../../common/transformers/numeric.transformer';
import { DEFAULT_SETTLEMENT_PERIOD_MONTHS } from '../constants/contract-settings.constants';

@Entity('contract_settings')
export class ContractSettings {
  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @OneToOne(() => User, (u) => u.contractSettings, { onDelete: 'CASCADE' })
  @JoinColumn()
  public user!: User;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public monthlySalary!: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public minimumWage!: number;

  @Column({ default: false })
  public isUnder26!: boolean;

  @Column({ default: false })
  public ppkEnabled!: boolean;

  @Column({ default: false })
  public elevatedTaxCosts!: boolean;

  @Column({ type: 'int', default: DEFAULT_SETTLEMENT_PERIOD_MONTHS })
  public settlementPeriodMonths!: number;

  @OneToMany(() => AkordThreshold, (t) => t.contractSettings, {
    cascade: true,
    eager: true,
    orphanedRowAction: 'delete',
  })
  public akordThresholds!: AkordThreshold[];

  @OneToMany(() => CustomBonus, (b) => b.contractSettings, {
    cascade: true,
    eager: true,
    orphanedRowAction: 'delete',
  })
  public customBonuses!: CustomBonus[];
}
