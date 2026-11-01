import { Controller, Delete, Get, HttpCode, NotFoundException } from '@nestjs/common';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { USERS_ROUTES } from './constants/users.routes';

// Protected by the global JwtAuthGuard (see app.module.ts) — no @UseGuards needed here.
@Controller(USERS_ROUTES.ROOT)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get(USERS_ROUTES.ME)
  async me(@CurrentUser() current: JwtUser) {
    const user = await this.users.findById(current.userId);
    if (!user) throw new NotFoundException();
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      provider: user.provider,
      onboardingCompleted: user.onboardingCompleted,
      hasEntries: await this.users.hasEntries(user.id),
    };
  }

  @HttpCode(204)
  @Delete(USERS_ROUTES.ME)
  async deleteMe(@CurrentUser() current: JwtUser) {
    await this.users.deleteAccount(current.userId);
  }
}
