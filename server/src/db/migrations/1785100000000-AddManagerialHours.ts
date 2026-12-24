import { MigrationInterface, QueryRunner } from "typeorm";

export class AddManagerialHours1785100000000 implements MigrationInterface {
    name = 'AddManagerialHours1785100000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" ADD "managerialHours" numeric NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" DROP COLUMN "managerialHours"`);
    }
}
