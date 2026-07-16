import { MigrationInterface, QueryRunner } from "typeorm";

export class AddContractSettings1784197352065 implements MigrationInterface {
    name = 'AddContractSettings1784197352065'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "akord_thresholds" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "level" integer NOT NULL, "minValue" numeric NOT NULL, "maxValue" numeric NOT NULL, "rate" numeric NOT NULL, "contractSettingsId" uuid, CONSTRAINT "PK_685b658f7803f1ac892515cb230" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "custom_bonuses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "amount" numeric NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "contractSettingsId" uuid, CONSTRAINT "PK_43a929e1243f43fe08c4d508903" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "contract_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "grossRate" numeric NOT NULL DEFAULT '0', "nightBonusRate" numeric NOT NULL DEFAULT '0', "overtimeDayRate" numeric NOT NULL DEFAULT '0', "overtimeNightRate" numeric NOT NULL DEFAULT '0', "userId" uuid, CONSTRAINT "REL_b36db2220748642a3897d0fbf1" UNIQUE ("userId"), CONSTRAINT "PK_6b5baa4d2b4984b0a4e4ef48b9b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "user_settings" ADD "employmentType" character varying NOT NULL DEFAULT 'zlecenie'`);
        await queryRunner.query(`ALTER TABLE "daily_entries" ADD "overtimeDayHours" numeric NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "daily_entries" ADD "overtimeNightHours" numeric NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "akord_thresholds" ADD CONSTRAINT "FK_de82d602400224cce73de11f77d" FOREIGN KEY ("contractSettingsId") REFERENCES "contract_settings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "custom_bonuses" ADD CONSTRAINT "FK_c813a0af6bb84106ee420e43fa4" FOREIGN KEY ("contractSettingsId") REFERENCES "contract_settings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "contract_settings" ADD CONSTRAINT "FK_b36db2220748642a3897d0fbf12" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "contract_settings" DROP CONSTRAINT "FK_b36db2220748642a3897d0fbf12"`);
        await queryRunner.query(`ALTER TABLE "custom_bonuses" DROP CONSTRAINT "FK_c813a0af6bb84106ee420e43fa4"`);
        await queryRunner.query(`ALTER TABLE "akord_thresholds" DROP CONSTRAINT "FK_de82d602400224cce73de11f77d"`);
        await queryRunner.query(`ALTER TABLE "daily_entries" DROP COLUMN "overtimeNightHours"`);
        await queryRunner.query(`ALTER TABLE "daily_entries" DROP COLUMN "overtimeDayHours"`);
        await queryRunner.query(`ALTER TABLE "user_settings" DROP COLUMN "employmentType"`);
        await queryRunner.query(`DROP TABLE "contract_settings"`);
        await queryRunner.query(`DROP TABLE "custom_bonuses"`);
        await queryRunner.query(`DROP TABLE "akord_thresholds"`);
    }

}
