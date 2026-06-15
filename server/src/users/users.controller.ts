import {
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { UsersService } from './users.service';

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  async me(@CurrentUser() current: JwtUser) {
    const user = await this.users.findById(current.userId);
    if (!user) throw new NotFoundException();
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      provider: user.provider,
      onboardingCompleted: user.onboardingCompleted,
    };
  }

  @HttpCode(204)
  @Delete('me')
  async deleteMe(@CurrentUser() current: JwtUser) {
    await this.users.deleteAccount(current.userId);
  }
}
