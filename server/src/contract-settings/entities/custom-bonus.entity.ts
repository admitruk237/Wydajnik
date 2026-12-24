import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ContractSettings } from './contract-settings.entity';
import { NumericTransformer } from '../../common/transformers/numeric.transformer';

@Entity('custom_bonuses')
export class CustomBonus {
  @PrimaryGeneratedColumn('uuid')
  public id!: string;

  @ManyToOne(() => ContractSettings, (s) => s.customBonuses, {
    onDelete: 'CASCADE',
  })
  public contractSettings!: ContractSettings;

  @Column()
  public name!: string;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  public amount!: number;

  @CreateDateColumn()
  public createdAt!: Date;
}
