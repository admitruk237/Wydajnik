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
