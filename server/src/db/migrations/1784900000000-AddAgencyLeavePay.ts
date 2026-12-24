import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAgencyLeavePay1784900000000 implements MigrationInterface {
    name = 'AddAgencyLeavePay1784900000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_settings" ADD "agencyPaysVacation" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user_settings" ADD "vacationHourlyRate" numeric NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "user_settings" ADD "agencyPaysSickLeave" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user_settings" ADD "sickLeavePercent" numeric NOT NULL DEFAULT '80'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_settings" DROP COLUMN "sickLeavePercent"`);
        await queryRunner.query(`ALTER TABLE "user_settings" DROP COLUMN "agencyPaysSickLeave"`);
        await queryRunner.query(`ALTER TABLE "user_settings" DROP COLUMN "vacationHourlyRate"`);
        await queryRunner.query(`ALTER TABLE "user_settings" DROP COLUMN "agencyPaysVacation"`);
    }
}
