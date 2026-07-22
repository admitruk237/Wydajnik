import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { MailerService } from '../common/mailer/mailer.service';
import { SendContactDto } from './dto/send-contact.dto';
import { buildContactEmailHtml, buildContactEmailText } from './contact-mail.template';

@Injectable()
export class ContactService {
  constructor(private readonly mailer: MailerService) {}

  async send(dto: SendContactDto): Promise<void> {
    try {
      await this.mailer.sendMail({
        to: this.mailer.senderAddress,
        replyTo: dto.email,
        subject: `Wydajnik contact form — ${dto.name}`,
        text: buildContactEmailText(dto),
        html: buildContactEmailHtml(dto),
      });
    } catch {
      throw new InternalServerErrorException('Failed to send message');
    }
  }
}
