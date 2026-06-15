import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { FacebookStrategy } from './strategies/facebook.strategy';

// Register OAuth strategies only when their credentials are configured.
// passport-oauth2 throws at construction if clientID is missing, so without
// this guard an empty GOOGLE_/FACEBOOK_ env would crash the whole server.
const oauthProviders = [
  ...(process.env.GOOGLE_CLIENT_ID ? [GoogleStrategy] : []),
  ...(process.env.FACEBOOK_CLIENT_ID ? [FacebookStrategy] : []),
];

@Module({
  imports: [PassportModule, JwtModule.register({}), ConfigModule, UsersModule],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtRefreshStrategy, ...oauthProviders],
  exports: [AuthService],
})
export class AuthModule {}
