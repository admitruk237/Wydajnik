import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropFacebookAuth1784127124028 implements MigrationInterface {
  name = 'DropFacebookAuth1784127124028';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "facebookId"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "facebookId" character varying`,
    );
  }
}
