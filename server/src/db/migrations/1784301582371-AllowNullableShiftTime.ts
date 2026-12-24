import { MigrationInterface, QueryRunner } from "typeorm";

export class AllowNullableShiftTime1784301582371 implements MigrationInterface {
    name = 'AllowNullableShiftTime1784301582371'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" ALTER COLUMN "startTime" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "daily_entries" ALTER COLUMN "endTime" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" ALTER COLUMN "endTime" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "daily_entries" ALTER COLUMN "startTime" SET NOT NULL`);
    }
}
