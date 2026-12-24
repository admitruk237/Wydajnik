import { Column, Entity, JoinColumn, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { DEFAULT_SICK_LEAVE_PERCENT } from '../constants/settings.constants';
import type { EmploymentType, Language, PaymentType, ProductivityMeasure } from '../types/settings.types';
import { Threshold } from './threshold.entity';
import { NumericTransformer } from '../../common/transformers/numeric.transformer';

@Entity('user_settings')
export class UserSettings {
  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @OneToOne(() => User, (u) => u.settings, { onDelete: 'CASCADE' })
  @JoinColumn()
  public user!: User;

  @Column({ type: 'varchar', default: 'points' })
  public productivityMeasure!: ProductivityMeasure;

  @Column({ type: 'varchar', default: 'per_hour' })
  public paymentType!: PaymentType;

  @Column({ default: 'PLN' })
  public currency!: string;

  @Column({ type: 'varchar', default: 'zlecenie' })
  public employmentType!: EmploymentType;

  @Column({ default: false })
  public nightBonusEnabled!: boolean;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public nightBonusRate!: number;

  @Column({ default: false })
  public housingBonusEnabled!: boolean;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public housingBonusAmount!: number;

  @Column({ default: false })
  public agencyPaysVacation!: boolean;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public vacationHourlyRate!: number;

  @Column({ default: false })
  public agencyPaysSickLeave!: boolean;

  @Column({ type: 'numeric', default: DEFAULT_SICK_LEAVE_PERCENT, transformer: NumericTransformer })
  public sickLeavePercent!: number;

  @Column({ type: 'varchar', default: 'uk' })
  public language!: Language;

  @OneToMany(() => Threshold, (t) => t.settings, {
    cascade: true,
    eager: true,
    orphanedRowAction: 'delete',
  })
  public thresholds!: Threshold[];
}
