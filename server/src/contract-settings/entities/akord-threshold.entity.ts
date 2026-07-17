import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ContractSettings } from './contract-settings.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';

@Entity('akord_thresholds')
export class AkordThreshold {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ContractSettings, (s) => s.akordThresholds, {
    onDelete: 'CASCADE',
  })
  contractSettings: ContractSettings;

  @Column({ type: 'int' })
  level: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  minValue: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  maxValue: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  rate: number;
}
