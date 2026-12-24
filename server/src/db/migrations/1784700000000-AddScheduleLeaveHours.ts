import { MigrationInterface, QueryRunner } from "typeorm";

export class AddScheduleLeaveHours1784700000000 implements MigrationInterface {
    name = 'AddScheduleLeaveHours1784700000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedule_days" ADD "leaveHours" numeric(4,2)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedule_days" DROP COLUMN "leaveHours"`);
    }
}
