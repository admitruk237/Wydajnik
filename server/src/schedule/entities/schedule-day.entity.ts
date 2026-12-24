import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { NumericTransformer } from '../../common/transformers/numeric.transformer';
import { User } from '../../users/entities/user.entity';
import { LEAVE_HOURS_MAX_DECIMAL_PLACES, LEAVE_HOURS_PRECISION } from '../constants/schedule.constants';
import type { PartialLeaveType, ScheduleDayType } from '../types/schedule.types';

@Entity('schedule_days')
@Unique(['user', 'date'])
export class ScheduleDayEntity {
  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  public user!: User;

  @Column({ type: 'date' })
  public date!: string;

  @Column({ type: 'varchar' })
  public dayType!: ScheduleDayType;

  @Column({ type: 'time', nullable: true })
  public shiftStart!: string | null;

  @Column({ type: 'time', nullable: true })
  public shiftEnd!: string | null;

  @Column({
    type: 'numeric',
    precision: LEAVE_HOURS_PRECISION,
    scale: LEAVE_HOURS_MAX_DECIMAL_PLACES,
    nullable: true,
    transformer: NumericTransformer,
  })
  public leaveHours!: number | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  public partialLeaveType!: PartialLeaveType | null;

  @Column({ type: 'time', nullable: true })
  public partialLeaveStart!: string | null;

  @Column({ type: 'time', nullable: true })
  public partialLeaveEnd!: string | null;
}
