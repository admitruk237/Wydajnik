import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ContractSettings } from './contract-settings.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';

@Entity('custom_bonuses')
export class CustomBonus {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ContractSettings, (s) => s.customBonuses, {
    onDelete: 'CASCADE',
  })
  contractSettings: ContractSettings;

  @Column()
  name: string;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  amount: number;

  @CreateDateColumn()
  createdAt: Date;
}
