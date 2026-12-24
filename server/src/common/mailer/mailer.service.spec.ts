import type { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { mockOf } from '../testing/mock-of';
import { MailerService } from './mailer.service';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

describe('MailerService', () => {
  const sendMail = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });
  });

  function makeService(): MailerService {
    const config = mockOf<ConfigService>({
      get: jest.fn((key: string) => {
        if (key === 'GMAIL_USER') return 'owner@example.com';
        if (key === 'GMAIL_APP_PASSWORD') return 'app-password';
        return undefined;
      }),
    });
    return new MailerService(config);
  }

  it('sends mail from the configured sender address', async () => {
    const mailer = makeService();
    await mailer.sendMail({
      to: 'user@example.com',
      subject: 'Subject',
      text: 'Text',
      html: '<p>Html</p>',
    });
    expect(sendMail).toHaveBeenCalledWith({
      from: 'owner@example.com',
      to: 'user@example.com',
      replyTo: undefined,
      subject: 'Subject',
      text: 'Text',
      html: '<p>Html</p>',
    });
  });

  it('throws at construction when GMAIL_USER is missing', () => {
    const config = mockOf<ConfigService>({ get: jest.fn().mockReturnValue(undefined) });
    expect(() => new MailerService(config)).toThrow('Missing required env var GMAIL_USER');
  });
});
