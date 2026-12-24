import { UnauthorizedException, type ArgumentsHost } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { mockOf } from '../../common/testing/mock-of';
import { GoogleAuthFailureFilter } from './google-auth-failure.filter';

function buildHost(redirect: jest.Mock): ArgumentsHost {
  return mockOf<ArgumentsHost>({ switchToHttp: () => ({ getResponse: () => ({ redirect }) }) });
}

describe('GoogleAuthFailureFilter', () => {
  it('sends the user back to the client callback page with an error flag', () => {
    const config = mockOf<ConfigService>({ get: () => 'https://app.example' });
    const redirect = jest.fn();
    new GoogleAuthFailureFilter(config).catch(new UnauthorizedException(), buildHost(redirect));
    expect(redirect).toHaveBeenCalledWith('https://app.example/auth/callback?error=google');
  });
});
