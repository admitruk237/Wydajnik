import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { MailerService } from '../../common/mailer/mailer.service';
import { CONTACT_ERRORS } from '../constants/contact.constants';
import type { SendContactBody } from '../dto';
import { buildContactEmailHtml, buildContactEmailText } from '../templates/contact-mail.template';

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);

  constructor(private readonly mailer: MailerService) {}

  public async send(body: SendContactBody): Promise<void> {
    try {
      await this.mailer.sendMail({
        to: this.mailer.senderAddress,
        replyTo: body.email,
        subject: `Wydajnik contact form — ${body.name}`,
        text: buildContactEmailText(body),
        html: buildContactEmailHtml(body),
      });
    } catch (error: unknown) {
      this.logger.error(CONTACT_ERRORS.SEND_FAILED, error instanceof Error ? error.stack : String(error));
      throw new InternalServerErrorException(CONTACT_ERRORS.SEND_FAILED);
    }
  }
}
