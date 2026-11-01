import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDayOffPayout1784800000000 implements MigrationInterface {
    name = 'AddDayOffPayout1784800000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" ADD "dayOffPaidMonth" character varying(7)`);
        await queryRunner.query(`ALTER TABLE "daily_entries" ADD "dayOffPaidAmount" numeric`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" DROP COLUMN "dayOffPaidAmount"`);
        await queryRunner.query(`ALTER TABLE "daily_entries" DROP COLUMN "dayOffPaidMonth"`);
    }
}
