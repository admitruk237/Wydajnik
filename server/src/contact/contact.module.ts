import { Module } from '@nestjs/common';
import { MailerModule } from '../common/mailer/mailer.module';
import { ContactController } from './controller/contact.controller';
import { ContactService } from './services/contact.service';

@Module({
  imports: [MailerModule],
  controllers: [ContactController],
  providers: [ContactService],
})
export class ContactModule {}
