import { describe, expect, it } from 'vitest';
import { getSessionRedirect, parseSessionHint } from './sessionRedirect';

describe('parseSessionHint', () => {
  it('accepts only known values', () => {
    expect(parseSessionHint('onboarded')).toBe('onboarded');
    expect(parseSessionHint('onboarding')).toBe('onboarding');
    expect(parseSessionHint('admin')).toBeNull();
    expect(parseSessionHint(undefined)).toBeNull();
  });
});

describe('getSessionRedirect', () => {
  it('sends a guest from private pages to the landing page', () => {
    expect(getSessionRedirect('/dashboard', null)).toBe('/');
    expect(getSessionRedirect('/profile', null)).toBe('/');
    expect(getSessionRedirect('/onboarding', null)).toBe('/');
  });

  it('lets a guest open public pages', () => {
    expect(getSessionRedirect('/', null)).toBeNull();
    expect(getSessionRedirect('/contact', null)).toBeNull();
    expect(getSessionRedirect('/auth/callback', null)).toBeNull();
  });

  it('sends an onboarded user from the landing and onboarding pages to the dashboard', () => {
    expect(getSessionRedirect('/', 'onboarded')).toBe('/dashboard');
    expect(getSessionRedirect('/onboarding', 'onboarded')).toBe('/dashboard');
    expect(getSessionRedirect('/dashboard', 'onboarded')).toBeNull();
    expect(getSessionRedirect('/profile', 'onboarded')).toBeNull();
    expect(getSessionRedirect('/privacy', 'onboarded')).toBeNull();
  });

  it('keeps a user who has not finished onboarding on the onboarding page', () => {
    expect(getSessionRedirect('/', 'onboarding')).toBe('/onboarding');
    expect(getSessionRedirect('/dashboard', 'onboarding')).toBe('/onboarding');
    expect(getSessionRedirect('/profile', 'onboarding')).toBe('/onboarding');
    expect(getSessionRedirect('/onboarding', 'onboarding')).toBeNull();
    expect(getSessionRedirect('/terms', 'onboarding')).toBeNull();
  });
});
