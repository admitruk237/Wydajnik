import { Module, type Provider } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { MailerModule } from '../common/mailer/mailer.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './controller/auth.controller';
import { AuthCookieService } from './services/auth-cookie.service';
import { AuthService } from './services/auth.service';
import { PasswordResetService } from './services/password-reset.service';
import { TokenService } from './services/token.service';
import { GoogleStrategy } from './strategies/google.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';

const isGoogleAuthConfigured = Boolean(process.env.GOOGLE_CLIENT_ID);
const oauthStrategies: Provider[] = isGoogleAuthConfigured ? [GoogleStrategy] : [];

@Module({
  imports: [PassportModule, JwtModule.register({}), ConfigModule, UsersModule, MailerModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthCookieService,
    PasswordResetService,
    TokenService,
    JwtStrategy,
    JwtRefreshStrategy,
    ...oauthStrategies,
  ],
})
export class AuthModule {}
