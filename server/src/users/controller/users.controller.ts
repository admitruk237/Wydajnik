import { Controller, Delete, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { CurrentUser, type JwtUser } from '../../common/decorators/current-user.decorator';
import { USERS_ROUTES } from '../constants/users.routes';
import type { CurrentUserResponse } from '../dto';
import { UsersService } from '../services/users.service';

@Controller(USERS_ROUTES.ROOT)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(USERS_ROUTES.ME)
  public getMe(@CurrentUser() { userId }: JwtUser): Promise<CurrentUserResponse> {
    return this.usersService.getCurrentUser(userId);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(USERS_ROUTES.ME)
  public async deleteMe(@CurrentUser() { userId }: JwtUser): Promise<void> {
    await this.usersService.deleteAccount(userId);
  }
}
