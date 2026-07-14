import { HttpStatus } from '@nestjs/common';

interface DatabaseError {
  code: string;
  message: string;
  status: HttpStatus;
}

export const DATABASE_ERRORS: Record<string, DatabaseError> = {
  UNIQUE_VIOLATION: {
    code: '23505',
    message: 'Entity with this value already exists',
    // Matches ConflictException (409) used elsewhere for the same condition
    // (e.g. auth.service.ts's duplicate-email check) — this filter only
    // fires for the same violation reached via a race instead of that
    // explicit pre-check, and both paths should report the same status.
    status: HttpStatus.CONFLICT,
  },
  FOREIGN_KEY_VIOLATION: {
    code: '23503',
    status: HttpStatus.BAD_REQUEST,
    message: 'Invalid reference: related entity does not exist',
  },
};
