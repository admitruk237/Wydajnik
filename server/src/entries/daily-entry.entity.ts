import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { NumericTransformer } from '../common/numeric.transformer';

@Entity('daily_entries')
@Unique(['user', 'date'])
export class DailyEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (u) => u.entries, { onDelete: 'CASCADE' })
  user: User;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  totalValue: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  hoursWorked: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  nightHours: number;

  @Column({ default: false })
  housingApplies: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
