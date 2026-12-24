import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ContractSettings } from './contract-settings.entity';
import { NumericTransformer } from '../../common/transformers/numeric.transformer';

@Entity('akord_thresholds')
export class AkordThreshold {
  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @ManyToOne(() => ContractSettings, (s) => s.akordThresholds, {
    onDelete: 'CASCADE',
  })
  public contractSettings!: ContractSettings;

  @Column({ type: 'int' })
  public level!: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public minValue!: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public maxValue!: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public rate!: number;
}
