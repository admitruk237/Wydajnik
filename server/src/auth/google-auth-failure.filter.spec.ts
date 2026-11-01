import { UnauthorizedException, type ArgumentsHost } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { GoogleAuthFailureFilter } from './google-auth-failure.filter';

function buildHost(redirect: jest.Mock): ArgumentsHost {
  return {
    switchToHttp: () => ({ getResponse: () => ({ redirect }) }),
  } as unknown as ArgumentsHost;
}

describe('GoogleAuthFailureFilter', () => {
  it('sends the user back to the client callback page with an error flag', () => {
    const config = { get: () => 'https://app.example' } as unknown as ConfigService;
    const redirect = jest.fn();
    new GoogleAuthFailureFilter(config).catch(new UnauthorizedException(), buildHost(redirect));
    expect(redirect).toHaveBeenCalledWith('https://app.example/auth/callback?error=google');
  });
});
