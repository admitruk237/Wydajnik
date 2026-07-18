import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';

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

  @Column({ type: 'time', nullable: true })
  startTime: string | null;

  @Column({ type: 'time', nullable: true })
  endTime: string | null;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  hoursWorked: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  nightHours: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  overtimeDayHours: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  overtimeNightHours: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
