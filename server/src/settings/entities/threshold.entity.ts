import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserSettings } from './user-settings.entity';
import { NumericTransformer } from '../../common/transformers/numeric.transformer';

@Entity('thresholds')
export class Threshold {
  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @ManyToOne(() => UserSettings, (s) => s.thresholds, { onDelete: 'CASCADE' })
  public settings!: UserSettings;

  @Column({ type: 'int' })
  public level!: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public minValue!: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public maxValue!: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public rate!: number;
}
