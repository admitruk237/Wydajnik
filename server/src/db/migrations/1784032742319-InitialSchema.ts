import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1784032742319 implements MigrationInterface {
    name = 'InitialSchema1784032742319'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
        await queryRunner.query(`CREATE TABLE "thresholds" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "level" integer NOT NULL, "minValue" numeric NOT NULL, "maxValue" numeric NOT NULL, "rate" numeric NOT NULL, "settingsId" uuid, CONSTRAINT "PK_99586c2ba61a0e7056915851d8c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "user_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "productivityMeasure" character varying NOT NULL DEFAULT 'points', "paymentType" character varying NOT NULL DEFAULT 'per_hour', "currency" character varying NOT NULL DEFAULT 'PLN', "nightBonusEnabled" boolean NOT NULL DEFAULT false, "nightBonusRate" numeric NOT NULL DEFAULT '0', "housingBonusEnabled" boolean NOT NULL DEFAULT false, "housingBonusAmount" numeric NOT NULL DEFAULT '0', "language" character varying NOT NULL DEFAULT 'uk', "userId" uuid, CONSTRAINT "REL_986a2b6d3c05eb4091bb8066f7" UNIQUE ("userId"), CONSTRAINT "PK_00f004f5922a0744d174530d639" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "daily_entries" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "date" date NOT NULL, "totalValue" numeric NOT NULL, "startTime" TIME NOT NULL, "endTime" TIME NOT NULL, "hoursWorked" numeric NOT NULL, "nightHours" numeric NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" uuid, CONSTRAINT "UQ_1234604c6b14072893ad5c175cf" UNIQUE ("userId", "date"), CONSTRAINT "PK_028b8ddda254a474018429f3c81" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "displayName" character varying, "provider" character varying NOT NULL DEFAULT 'local', "passwordHash" character varying, "googleId" character varying, "facebookId" character varying, "refreshTokenHash" character varying, "onboardingCompleted" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "thresholds" ADD CONSTRAINT "FK_d9dae116e2c729fa09374f6f3b5" FOREIGN KEY ("settingsId") REFERENCES "user_settings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_settings" ADD CONSTRAINT "FK_986a2b6d3c05eb4091bb8066f78" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "daily_entries" ADD CONSTRAINT "FK_90508ffc9d8eb09fa7afea424fa" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" DROP CONSTRAINT "FK_90508ffc9d8eb09fa7afea424fa"`);
        await queryRunner.query(`ALTER TABLE "user_settings" DROP CONSTRAINT "FK_986a2b6d3c05eb4091bb8066f78"`);
        await queryRunner.query(`ALTER TABLE "thresholds" DROP CONSTRAINT "FK_d9dae116e2c729fa09374f6f3b5"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TABLE "daily_entries"`);
        await queryRunner.query(`DROP TABLE "user_settings"`);
        await queryRunner.query(`DROP TABLE "thresholds"`);
    }

}
