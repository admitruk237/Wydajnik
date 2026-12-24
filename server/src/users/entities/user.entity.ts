import { Column, CreateDateColumn, Entity, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserSettings } from '../../settings/entities/user-settings.entity';
import { DailyEntry } from '../../entries/entities/daily-entry.entity';
import { ContractSettings } from '../../contract-settings/entities/contract-settings.entity';
import type { AuthProvider } from '../types/users.types';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @Column({ unique: true })
  public email!: string;

  @Column({ nullable: true })
  public displayName!: string;

  @Column({ type: 'varchar', default: 'local' })
  public provider!: AuthProvider;

  @Column({ type: 'varchar', nullable: true })
  public passwordHash!: string | null;

  @Column({ type: 'varchar', nullable: true })
  public googleId!: string | null;

  @Column({ type: 'varchar', nullable: true })
  public refreshTokenHash!: string | null;

  @Column({ type: 'varchar', nullable: true })
  public passwordResetTokenHash!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  public passwordResetTokenExpiresAt!: Date | null;

  @Column({ default: false })
  public onboardingCompleted!: boolean;

  @CreateDateColumn()
  public createdAt!: Date;

  @OneToOne(() => UserSettings, (s) => s.user, { cascade: true })
  public settings!: UserSettings;

  @OneToOne(() => ContractSettings, (c) => c.user, { cascade: true })
  public contractSettings!: ContractSettings;

  @OneToMany(() => DailyEntry, (e) => e.user, { cascade: true })
  public entries!: DailyEntry[];
}
