import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSchedule1784500000000 implements MigrationInterface {
    name = 'AddSchedule1784500000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "schedule_days" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "date" date NOT NULL, "dayType" character varying NOT NULL, "shiftStart" TIME, "shiftEnd" TIME, "userId" uuid, CONSTRAINT "UQ_2f466f10922508bdec8d1b77896" UNIQUE ("userId", "date"), CONSTRAINT "PK_92e16541f328fb9658feccc082a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "contract_settings" ADD "settlementPeriodMonths" integer NOT NULL DEFAULT '3'`);
        await queryRunner.query(`ALTER TABLE "schedule_days" ADD CONSTRAINT "FK_c89373df5d395bb8a99ee719a9e" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedule_days" DROP CONSTRAINT "FK_c89373df5d395bb8a99ee719a9e"`);
        await queryRunner.query(`ALTER TABLE "contract_settings" DROP COLUMN "settlementPeriodMonths"`);
        await queryRunner.query(`DROP TABLE "schedule_days"`);
    }
}
