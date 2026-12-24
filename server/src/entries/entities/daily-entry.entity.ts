import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { NumericTransformer } from '../../common/transformers/numeric.transformer';

@Entity('daily_entries')
@Unique(['user', 'date'])
export class DailyEntry {
  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @ManyToOne(() => User, (u) => u.entries, { onDelete: 'CASCADE' })
  public user!: User;

  @Column({ type: 'date' })
  public date!: string;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public totalValue!: number;

  @Column({ type: 'time', nullable: true })
  public startTime!: string | null;

  @Column({ type: 'time', nullable: true })
  public endTime!: string | null;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public hoursWorked!: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public managerialHours!: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public nightHours!: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public overtimeDayHours!: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  public overtimeNightHours!: number;

  @Column({ type: 'varchar', length: 7, nullable: true })
  public dayOffPaidMonth!: string | null;

  @Column({ type: 'numeric', nullable: true, transformer: NumericTransformer })
  public dayOffPaidAmount!: number | null;

  @CreateDateColumn()
  public createdAt!: Date;

  @UpdateDateColumn()
  public updatedAt!: Date;
}
