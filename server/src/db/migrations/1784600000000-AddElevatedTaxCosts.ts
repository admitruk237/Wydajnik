import { MigrationInterface, QueryRunner } from "typeorm";

export class AddElevatedTaxCosts1784600000000 implements MigrationInterface {
    name = 'AddElevatedTaxCosts1784600000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "contract_settings" ADD "elevatedTaxCosts" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "contract_settings" DROP COLUMN "elevatedTaxCosts"`);
    }
}
