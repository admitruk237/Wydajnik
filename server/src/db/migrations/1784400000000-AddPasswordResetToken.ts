import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPasswordResetToken1784400000000 implements MigrationInterface {
    name = 'AddPasswordResetToken1784400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "passwordResetTokenHash" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD "passwordResetTokenExpiresAt" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "passwordResetTokenExpiresAt"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "passwordResetTokenHash"`);
    }
}
