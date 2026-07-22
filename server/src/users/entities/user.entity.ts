import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserSettings } from '../../settings/entities/user-settings.entity';
import { DailyEntry } from '../../entries/entities/daily-entry.entity';
import { ContractSettings } from '../../contract-settings/entities/contract-settings.entity';

export type AuthProvider = 'local' | 'google';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  displayName: string;

  @Column({ type: 'varchar', default: 'local' })
  provider: AuthProvider;

  @Column({ type: 'varchar', nullable: true })
  passwordHash: string | null;

  @Column({ type: 'varchar', nullable: true })
  googleId: string | null;

  @Column({ type: 'varchar', nullable: true })
  refreshTokenHash: string | null;

  @Column({ type: 'varchar', nullable: true })
  passwordResetTokenHash: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  passwordResetTokenExpiresAt: Date | null;

  @Column({ default: false })
  onboardingCompleted: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @OneToOne(() => UserSettings, (s) => s.user, { cascade: true })
  settings: UserSettings;

  @OneToOne(() => ContractSettings, (c) => c.user, { cascade: true })
  contractSettings: ContractSettings;

  @OneToMany(() => DailyEntry, (e) => e.user, { cascade: true })
  entries: DailyEntry[];
}
