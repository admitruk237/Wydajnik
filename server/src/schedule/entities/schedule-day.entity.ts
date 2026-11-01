import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { NumericTransformer } from '../../common/types/numeric.transformer';
import { User } from '../../users/entities/user.entity';
import {
  LEAVE_HOURS_MAX_DECIMAL_PLACES,
  LEAVE_HOURS_PRECISION,
} from '../constants/schedule.constants';
import type { PartialLeaveType, ScheduleDayType } from '../schedule.types';

@Entity('schedule_days')
@Unique(['user', 'date'])
export class ScheduleDayEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar' })
  dayType: ScheduleDayType;

  @Column({ type: 'time', nullable: true })
  shiftStart: string | null;

  @Column({ type: 'time', nullable: true })
  shiftEnd: string | null;

  @Column({
    type: 'numeric',
    precision: LEAVE_HOURS_PRECISION,
    scale: LEAVE_HOURS_MAX_DECIMAL_PLACES,
    nullable: true,
    transformer: NumericTransformer,
  })
  leaveHours: number | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  partialLeaveType: PartialLeaveType | null;

  @Column({ type: 'time', nullable: true })
  partialLeaveStart: string | null;

  @Column({ type: 'time', nullable: true })
  partialLeaveEnd: string | null;
}
