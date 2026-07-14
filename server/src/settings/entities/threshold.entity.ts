import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserSettings } from './user-settings.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';

@Entity('thresholds')
export class Threshold {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => UserSettings, (s) => s.thresholds, { onDelete: 'CASCADE' })
  settings: UserSettings;

  @Column({ type: 'int' })
  level: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  minValue: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  maxValue: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  rate: number;
}
