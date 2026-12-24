import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPartialLeave1785000000000 implements MigrationInterface {
    name = 'AddPartialLeave1785000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedule_days" ADD "partialLeaveType" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "schedule_days" ADD "partialLeaveStart" TIME`);
        await queryRunner.query(`ALTER TABLE "schedule_days" ADD "partialLeaveEnd" TIME`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedule_days" DROP COLUMN "partialLeaveEnd"`);
        await queryRunner.query(`ALTER TABLE "schedule_days" DROP COLUMN "partialLeaveStart"`);
        await queryRunner.query(`ALTER TABLE "schedule_days" DROP COLUMN "partialLeaveType"`);
    }
}
