import {
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Threshold } from './threshold.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';

export type ProductivityMeasure = 'points' | 'packages';
export type PaymentType = 'per_hour' | 'per_package';
export type EmploymentType = 'zlecenie' | 'umowa_o_prace';

@Entity('user_settings')
export class UserSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, (u) => u.settings, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  @Column({ type: 'varchar', default: 'points' })
  productivityMeasure: ProductivityMeasure;

  @Column({ type: 'varchar', default: 'per_hour' })
  paymentType: PaymentType;

  @Column({ default: 'PLN' })
  currency: string;

  @Column({ type: 'varchar', default: 'zlecenie' })
  employmentType: EmploymentType;

  @Column({ default: false })
  nightBonusEnabled: boolean;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  nightBonusRate: number;

  @Column({ default: false })
  housingBonusEnabled: boolean;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  housingBonusAmount: number;

  @Column({ default: false })
  agencyPaysVacation: boolean;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  vacationHourlyRate: number;

  @Column({ default: false })
  agencyPaysSickLeave: boolean;

  @Column({ type: 'numeric', default: 80, transformer: NumericTransformer })
  sickLeavePercent: number;

  @Column({ default: 'uk' })
  language: string;

  @OneToMany(() => Threshold, (t) => t.settings, {
    cascade: true,
    eager: true,
    orphanedRowAction: 'delete',
  })
  thresholds: Threshold[];
}
