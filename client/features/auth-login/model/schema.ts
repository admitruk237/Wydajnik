import { z } from 'zod';
import type { Translator } from '@/shared/i18n/translator';

const MIN_PASSWORD_LENGTH = 8;

export function createLoginSchema(tv: Translator) {
  return z.object({
    email: z.string().email(tv('email')),
    password: z.string().min(1, tv('required')),
  });
}

type LoginSchema = ReturnType<typeof createLoginSchema>;
export type LoginFormInput = z.input<LoginSchema>;
export type LoginFormOutput = z.output<LoginSchema>;

export function createRegisterSchema(tv: Translator) {
  return z.object({
    email: z.string().email(tv('email')),
    password: z.string().min(MIN_PASSWORD_LENGTH, tv('passwordMin')),
    displayName: z.string().optional(),
  });
}

type RegisterSchema = ReturnType<typeof createRegisterSchema>;
export type RegisterFormInput = z.input<RegisterSchema>;
export type RegisterFormOutput = z.output<RegisterSchema>;

export function createForgotPasswordSchema(tv: Translator) {
  return z.object({
    email: z.string().email(tv('email')),
  });
}

type ForgotPasswordSchema = ReturnType<typeof createForgotPasswordSchema>;
export type ForgotPasswordFormInput = z.input<ForgotPasswordSchema>;
export type ForgotPasswordFormOutput = z.output<ForgotPasswordSchema>;

export function createResetPasswordSchema(tv: Translator) {
  return z
    .object({
      password: z.string().min(MIN_PASSWORD_LENGTH, tv('passwordMin')),
      confirmPassword: z.string(),
    })
    .refine((d) => d.password === d.confirmPassword, {
      message: tv('passwordMismatch'),
      path: ['confirmPassword'],
    });
}

type ResetPasswordSchema = ReturnType<typeof createResetPasswordSchema>;
export type ResetPasswordFormInput = z.input<ResetPasswordSchema>;
export type ResetPasswordFormOutput = z.output<ResetPasswordSchema>;
