import { IsUUID } from 'class-validator';

export class UuidIdParam {
  @IsUUID()
  public readonly id!: string;
}
