import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { mailConfig } from '../config/mail.config';

export interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

@Injectable()
export class MailerService {
  private readonly transporter: nodemailer.Transporter;
  public readonly senderAddress: string;

  constructor(config: ConfigService) {
    const { user, appPassword } = mailConfig(config);
    this.senderAddress = user;
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass: appPassword },
    });
  }

  public async sendMail(options: SendMailOptions): Promise<void> {
    await this.transporter.sendMail({
      from: this.senderAddress,
      to: options.to,
      replyTo: options.replyTo,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
  }
}
