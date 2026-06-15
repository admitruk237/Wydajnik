# Warehouse Productivity API (Server) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the NestJS + TypeORM + PostgreSQL API that powers a warehouse-worker productivity & salary calculator, including auth (JWT + Google + Facebook), settings/thresholds, daily entries, and the daily/monthly earnings calculation engine.

**Architecture:** A modular NestJS app. A pure, dependency-free `CalculationService` holds all business logic (daily earnings, monthly recalculation, dashboard widgets) and is unit-tested in isolation. Modules `Auth`, `Users`, `Settings`, `Entries` expose REST endpoints, all guarded by JWT except auth/OAuth routes. TypeORM entities map to Postgres with cascade delete for GDPR.

**Tech Stack:** NestJS 10, TypeORM 0.3, PostgreSQL, Passport (passport-jwt, passport-google-oauth20, passport-facebook), bcrypt, class-validator/class-transformer, @nestjs/config, Jest.

**Currency/rules (from spec):** PLN, single netto rate per threshold. Monthly total = `rate × Σhours (or Σpackages) + Σ night bonuses + Σ housing bonuses` ("recalculate from scratch"). Onboarding asks per-hour vs per-package. If `paymentType = per_package`, the daily `totalValue` is treated as packages; otherwise as points. Productivity = `totalValue ÷ hoursWorked` in both cases.

---

## File Structure

```
server/
├── src/
│   ├── main.ts                       # bootstrap, global ValidationPipe, CORS
│   ├── app.module.ts                 # root module, TypeORM + Config wiring
│   ├── config/
│   │   └── data-source.options.ts    # shared TypeORM options builder
│   ├── calculation/
│   │   ├── calculation.types.ts      # pure types/interfaces
│   │   ├── calculation.service.ts    # pure business logic (no DI deps)
│   │   ├── calculation.service.spec.ts
│   │   └── calculation.module.ts
│   ├── users/
│   │   ├── user.entity.ts
│   │   ├── users.service.ts
│   │   ├── users.controller.ts
│   │   └── users.module.ts
│   ├── settings/
│   │   ├── user-settings.entity.ts
│   │   ├── threshold.entity.ts
│   │   ├── dto/update-settings.dto.ts
│   │   ├── settings.service.ts
│   │   ├── settings.controller.ts
│   │   └── settings.module.ts
│   ├── entries/
│   │   ├── daily-entry.entity.ts
│   │   ├── dto/upsert-entry.dto.ts
│   │   ├── entries.service.ts
│   │   ├── entries.controller.ts
│   │   └── entries.module.ts
│   ├── auth/
│   │   ├── dto/register.dto.ts
│   │   ├── dto/login.dto.ts
│   │   ├── auth.service.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.module.ts
│   │   └── strategies/
│   │       ├── jwt.strategy.ts
│   │       ├── jwt-refresh.strategy.ts
│   │       ├── google.strategy.ts
│   │       └── facebook.strategy.ts
│   └── common/
│       ├── guards/jwt-auth.guard.ts
│       ├── guards/jwt-refresh.guard.ts
│       └── decorators/current-user.decorator.ts
├── test/ (e2e, optional)
├── .env.example
├── package.json
├── tsconfig.json
└── nest-cli.json
```

---

## Task 0: Scaffold the NestJS project

**Files:**
- Create: `server/package.json`, `server/tsconfig.json`, `server/nest-cli.json`, `server/.env.example`, `server/.gitignore`

- [ ] **Step 1: Create the project folder and package.json**

Create `server/package.json`:

```json
{
  "name": "warehouse-server",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main.js",
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "dependencies": {
    "@nestjs/common": "^10.3.0",
    "@nestjs/config": "^3.2.0",
    "@nestjs/core": "^10.3.0",
    "@nestjs/jwt": "^10.2.0",
    "@nestjs/passport": "^10.0.3",
    "@nestjs/platform-express": "^10.3.0",
    "@nestjs/typeorm": "^10.0.2",
    "bcrypt": "^5.1.1",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "passport": "^0.7.0",
    "passport-facebook": "^3.0.0",
    "passport-google-oauth20": "^2.0.0",
    "passport-jwt": "^4.0.1",
    "pg": "^8.11.3",
    "reflect-metadata": "^0.2.1",
    "rxjs": "^7.8.1",
    "typeorm": "^0.3.20"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.3.0",
    "@nestjs/testing": "^10.3.0",
    "@types/bcrypt": "^5.0.2",
    "@types/jest": "^29.5.11",
    "@types/node": "^20.11.0",
    "@types/passport-facebook": "^3.0.3",
    "@types/passport-google-oauth20": "^2.0.14",
    "@types/passport-jwt": "^4.0.1",
    "jest": "^29.7.0",
    "ts-jest": "^29.1.2",
    "ts-node": "^10.9.2",
    "typescript": "^5.3.3"
  },
  "jest": {
    "moduleFileExtensions": ["js", "json", "ts"],
    "rootDir": "src",
    "testRegex": ".*\\.spec\\.ts$",
    "transform": { "^.+\\.(t|j)s$": "ts-jest" },
    "testEnvironment": "node"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

Create `server/tsconfig.json`:

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2021",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": true,
    "forceConsistentCasingInFileNames": true,
    "esModuleInterop": true
  }
}
```

- [ ] **Step 3: Create nest-cli.json, .gitignore, .env.example**

Create `server/nest-cli.json`:

```json
{ "$schema": "https://json.schemastore.org/nest-cli", "collection": "@nestjs/schematics", "sourceRoot": "src" }
```

Create `server/.gitignore`:

```
node_modules
dist
.env
```

Create `server/.env.example`:

```
# Server
PORT=4000
CLIENT_URL=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=warehouse
DB_PASSWORD=warehouse
DB_NAME=warehouse

# JWT
JWT_ACCESS_SECRET=change-me-access
JWT_ACCESS_TTL=900s
JWT_REFRESH_SECRET=change-me-refresh
JWT_REFRESH_TTL=7d

# Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:4000/auth/google/callback

# Facebook OAuth
FACEBOOK_CLIENT_ID=
FACEBOOK_CLIENT_SECRET=
FACEBOOK_CALLBACK_URL=http://localhost:4000/auth/facebook/callback
```

- [ ] **Step 4: Install dependencies**

Run: `cd server && npm install`
Expected: `node_modules` created, no peer-dependency errors that block install.

- [ ] **Step 5: Commit**

```bash
git add server/package.json server/tsconfig.json server/nest-cli.json server/.gitignore server/.env.example
git commit -m "chore(server): scaffold NestJS project"
```

---

## Task 1: Calculation types

**Files:**
- Create: `server/src/calculation/calculation.types.ts`

- [ ] **Step 1: Create the types file**

Create `server/src/calculation/calculation.types.ts`:

```ts
export type ProductivityMeasure = 'points' | 'packages';
export type PaymentType = 'per_hour' | 'per_package';

export interface ThresholdDef {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export interface CalcSettings {
  paymentType: PaymentType;
  nightBonusEnabled: boolean;
  nightBonusRate: number;
  housingBonusEnabled: boolean;
  housingBonusAmount: number;
  thresholds: ThresholdDef[];
}

export interface DailyInput {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  housingApplies: boolean;
}

export interface DailyResult {
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  total: number;
}

export interface MonthlySummary {
  totalValue: number;
  totalHours: number;
  totalNightHours: number;
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  total: number;
}

export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
  estimatedUnitsToNext: number | null;
}
```

- [ ] **Step 2: Commit**

```bash
git add server/src/calculation/calculation.types.ts
git commit -m "feat(calculation): add calculation types"
```

---

## Task 2: CalculationService — find threshold + daily calc (TDD)

**Files:**
- Create: `server/src/calculation/calculation.service.ts`
- Test: `server/src/calculation/calculation.service.spec.ts`

- [ ] **Step 1: Write failing tests for findThreshold + calculateDaily**

Create `server/src/calculation/calculation.service.spec.ts`:

```ts
import { CalculationService } from './calculation.service';
import { CalcSettings } from './calculation.types';

const thresholds = [
  { level: 1, minValue: 0, maxValue: 99.99, rate: 25 },
  { level: 2, minValue: 100, maxValue: 145.99, rate: 28 },
  { level: 3, minValue: 146, maxValue: 155.99, rate: 30 },
  { level: 4, minValue: 156, maxValue: 999, rate: 33 },
];

const perHour: CalcSettings = {
  paymentType: 'per_hour',
  nightBonusEnabled: true,
  nightBonusRate: 5,
  housingBonusEnabled: true,
  housingBonusAmount: 20,
  thresholds,
};

describe('CalculationService.findThreshold', () => {
  const svc = new CalculationService();

  it('finds the containing threshold', () => {
    expect(svc.findThreshold(155.55, thresholds)?.level).toBe(3);
  });

  it('clamps to highest when above all', () => {
    expect(svc.findThreshold(5000, thresholds)?.level).toBe(4);
  });

  it('returns null when below the lowest min', () => {
    const high = [{ level: 2, minValue: 100, maxValue: 200, rate: 28 }];
    expect(svc.findThreshold(50, high)).toBeNull();
  });
});

describe('CalculationService.calculateDaily', () => {
  const svc = new CalculationService();

  it('computes productivity, threshold, and per-hour earnings with bonuses', () => {
    const r = svc.calculateDaily(
      { totalValue: 1400, hoursWorked: 9, nightHours: 2, housingApplies: true },
      perHour,
    );
    expect(r.productivity).toBeCloseTo(155.555, 2);
    expect(r.threshold?.level).toBe(3);
    expect(r.basePay).toBeCloseTo(270); // 30 * 9
    expect(r.nightBonus).toBeCloseTo(10); // 5 * 2
    expect(r.housingBonus).toBeCloseTo(20);
    expect(r.total).toBeCloseTo(300);
  });

  it('returns null productivity when hours are zero', () => {
    const r = svc.calculateDaily(
      { totalValue: 100, hoursWorked: 0, nightHours: 0, housingApplies: false },
      perHour,
    );
    expect(r.productivity).toBeNull();
    expect(r.threshold).toBeNull();
    expect(r.total).toBe(0);
  });

  it('pays per package when paymentType is per_package', () => {
    const perPackage: CalcSettings = { ...perHour, paymentType: 'per_package' };
    const r = svc.calculateDaily(
      { totalValue: 1000, hoursWorked: 8, nightHours: 0, housingApplies: false },
      perPackage,
    );
    expect(r.threshold?.level).toBe(4); // 1000/8 = 125 -> wait recompute
  });
});
```

Note: `1000/8 = 125` → level 2. Fix the expectation before running: change the last assertion to `expect(r.threshold?.level).toBe(2);` and `expect(r.basePay).toBeCloseTo(28000);` (rate 28 × 1000 packages).

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd server && npx jest calculation.service`
Expected: FAIL with "Cannot find module './calculation.service'".

- [ ] **Step 3: Implement findThreshold + calculateDaily**

Create `server/src/calculation/calculation.service.ts`:

```ts
import { Injectable } from '@nestjs/common';
import {
  CalcSettings,
  DailyInput,
  DailyResult,
  ThresholdDef,
} from './calculation.types';

@Injectable()
export class CalculationService {
  findThreshold(
    productivity: number,
    thresholds: ThresholdDef[],
  ): ThresholdDef | null {
    if (!thresholds.length) return null;
    const sorted = [...thresholds].sort((a, b) => a.minValue - b.minValue);
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];
    if (productivity < lowest.minValue) return null;
    if (productivity > highest.maxValue) return highest;
    return (
      sorted.find(
        (t) => productivity >= t.minValue && productivity <= t.maxValue,
      ) ?? null
    );
  }

  private round(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  calculateDaily(input: DailyInput, settings: CalcSettings): DailyResult {
    const { totalValue, hoursWorked, nightHours, housingApplies } = input;

    if (!hoursWorked || hoursWorked <= 0) {
      return {
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: 0,
        housingBonus: 0,
        total: 0,
      };
    }

    const productivity = totalValue / hoursWorked;
    const threshold = this.findThreshold(productivity, settings.thresholds);
    const rate = threshold ? threshold.rate : 0;

    const basePay =
      settings.paymentType === 'per_hour'
        ? rate * hoursWorked
        : rate * totalValue;

    const nightBonus = settings.nightBonusEnabled
      ? settings.nightBonusRate * nightHours
      : 0;

    const housingBonus =
      settings.housingBonusEnabled && housingApplies
        ? settings.housingBonusAmount
        : 0;

    return {
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: this.round(housingBonus),
      total: this.round(basePay + nightBonus + housingBonus),
    };
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd server && npx jest calculation.service`
Expected: PASS (all daily + findThreshold tests green).

- [ ] **Step 5: Commit**

```bash
git add server/src/calculation/calculation.service.ts server/src/calculation/calculation.service.spec.ts
git commit -m "feat(calculation): daily earnings + threshold lookup"
```

---

## Task 3: CalculationService — monthly summary + widgets (TDD)

**Files:**
- Modify: `server/src/calculation/calculation.service.ts`
- Modify: `server/src/calculation/calculation.service.spec.ts`

- [ ] **Step 1: Add failing tests for calculateMonthly + calculateWidgets**

Append to `server/src/calculation/calculation.service.spec.ts`:

```ts
describe('CalculationService.calculateMonthly', () => {
  const svc = new CalculationService();

  it('recalculates from scratch using combined totals + summed bonuses', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, nightHours: 2, housingApplies: true },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0, housingApplies: false },
    ];
    const r = svc.calculateMonthly(entries, perHour);
    // totals: value 3000, hours 18 -> productivity 166.67 -> level 4 rate 33
    expect(r.totalValue).toBe(3000);
    expect(r.totalHours).toBe(18);
    expect(r.productivity).toBeCloseTo(166.67, 1);
    expect(r.threshold?.level).toBe(4);
    expect(r.basePay).toBeCloseTo(594); // 33 * 18
    expect(r.nightBonus).toBeCloseTo(10); // 5 * 2
    expect(r.housingBonus).toBeCloseTo(20); // one day
    expect(r.total).toBeCloseTo(624);
  });

  it('handles an empty month', () => {
    const r = svc.calculateMonthly([], perHour);
    expect(r.total).toBe(0);
    expect(r.threshold).toBeNull();
    expect(r.productivity).toBeNull();
  });
});

describe('CalculationService.calculateWidgets', () => {
  const svc = new CalculationService();

  it('computes buffer to current and points needed for next', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, nightHours: 0, housingApplies: false },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0, housingApplies: false },
    ];
    const w = svc.calculateWidgets(entries, perHour);
    // productivity 166.67, current level 4 (min 156), next none -> nulls
    expect(w.currentThreshold?.level).toBe(4);
    expect(w.avgDailyHours).toBeCloseTo(9);
    // buffer = 3000 - 156*18 = 3000 - 2808 = 192
    expect(w.pointsBuffer).toBeCloseTo(192);
    expect(w.pointsBufferPerHour).toBeCloseTo(10.67, 1);
    expect(w.pointsToNext).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd server && npx jest calculation.service`
Expected: FAIL with "svc.calculateMonthly is not a function".

- [ ] **Step 3: Implement calculateMonthly + calculateWidgets**

Add these imports at the top of `calculation.service.ts`:

```ts
import {
  CalcSettings,
  DailyInput,
  DailyResult,
  MonthlySummary,
  ThresholdDef,
  WidgetData,
} from './calculation.types';
```

Add these methods inside the `CalculationService` class:

```ts
  calculateMonthly(
    entries: DailyInput[],
    settings: CalcSettings,
  ): MonthlySummary {
    const totalValue = entries.reduce((s, e) => s + e.totalValue, 0);
    const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0);
    const totalNightHours = entries.reduce((s, e) => s + e.nightHours, 0);

    const nightBonus = settings.nightBonusEnabled
      ? settings.nightBonusRate * totalNightHours
      : 0;
    const housingBonus = settings.housingBonusEnabled
      ? entries.filter((e) => e.housingApplies).length *
        settings.housingBonusAmount
      : 0;

    if (totalHours <= 0) {
      return {
        totalValue,
        totalHours,
        totalNightHours,
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: this.round(nightBonus),
        housingBonus: this.round(housingBonus),
        total: this.round(nightBonus + housingBonus),
      };
    }

    const productivity = totalValue / totalHours;
    const threshold = this.findThreshold(productivity, settings.thresholds);
    const rate = threshold ? threshold.rate : 0;
    const basePay =
      settings.paymentType === 'per_hour'
        ? rate * totalHours
        : rate * totalValue;

    return {
      totalValue,
      totalHours,
      totalNightHours,
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: this.round(housingBonus),
      total: this.round(basePay + nightBonus + housingBonus),
    };
  }

  calculateWidgets(
    entries: DailyInput[],
    settings: CalcSettings,
  ): WidgetData {
    const totalValue = entries.reduce((s, e) => s + e.totalValue, 0);
    const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0);
    const avgDailyHours = entries.length ? totalHours / entries.length : null;

    if (totalHours <= 0) {
      return {
        currentThreshold: null,
        avgDailyHours,
        pointsBuffer: null,
        pointsBufferPerHour: null,
        pointsToNext: null,
        estimatedUnitsToNext: null,
      };
    }

    const productivity = totalValue / totalHours;
    const current = this.findThreshold(productivity, settings.thresholds);

    let pointsBuffer: number | null = null;
    let pointsBufferPerHour: number | null = null;
    if (current) {
      pointsBuffer = this.round(totalValue - current.minValue * totalHours);
      pointsBufferPerHour = this.round(productivity - current.minValue);
    }

    const sorted = [...settings.thresholds].sort(
      (a, b) => a.minValue - b.minValue,
    );
    const next = current
      ? sorted.find((t) => t.minValue > current.maxValue) ?? null
      : sorted[0] ?? null;

    let pointsToNext: number | null = null;
    let estimatedUnitsToNext: number | null = null;
    if (next) {
      pointsToNext = this.round(next.minValue * totalHours - totalValue);
      estimatedUnitsToNext =
        avgDailyHours && avgDailyHours > 0
          ? this.round(pointsToNext / avgDailyHours)
          : null;
    }

    return {
      currentThreshold: current,
      avgDailyHours: avgDailyHours ? this.round(avgDailyHours) : null,
      pointsBuffer,
      pointsBufferPerHour,
      pointsToNext,
      estimatedUnitsToNext,
    };
  }
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd server && npx jest calculation.service`
Expected: PASS (monthly + widgets + earlier tests green).

- [ ] **Step 5: Create the CalculationModule and commit**

Create `server/src/calculation/calculation.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { CalculationService } from './calculation.service';

@Module({
  providers: [CalculationService],
  exports: [CalculationService],
})
export class CalculationModule {}
```

```bash
git add server/src/calculation/
git commit -m "feat(calculation): monthly recalculation + dashboard widgets"
```

---

## Task 4: Entities (User, UserSettings, Threshold, DailyEntry)

**Files:**
- Create: `server/src/users/user.entity.ts`
- Create: `server/src/settings/user-settings.entity.ts`
- Create: `server/src/settings/threshold.entity.ts`
- Create: `server/src/entries/daily-entry.entity.ts`

- [ ] **Step 1: Create the User entity**

Create `server/src/users/user.entity.ts`:

```ts
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserSettings } from '../settings/user-settings.entity';
import { DailyEntry } from '../entries/daily-entry.entity';

export type AuthProvider = 'local' | 'google' | 'facebook';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  displayName: string;

  @Column({ type: 'varchar', default: 'local' })
  provider: AuthProvider;

  @Column({ type: 'varchar', nullable: true })
  passwordHash: string | null;

  @Column({ type: 'varchar', nullable: true })
  googleId: string | null;

  @Column({ type: 'varchar', nullable: true })
  facebookId: string | null;

  @Column({ type: 'varchar', nullable: true })
  refreshTokenHash: string | null;

  @Column({ default: false })
  onboardingCompleted: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @OneToOne(() => UserSettings, (s) => s.user, { cascade: true })
  settings: UserSettings;

  @OneToMany(() => DailyEntry, (e) => e.user, { cascade: true })
  entries: DailyEntry[];
}
```

- [ ] **Step 2: Create the UserSettings and Threshold entities**

Create `server/src/settings/user-settings.entity.ts`:

```ts
import {
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Threshold } from './threshold.entity';

export type ProductivityMeasure = 'points' | 'packages';
export type PaymentType = 'per_hour' | 'per_package';

@Entity('user_settings')
export class UserSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, (u) => u.settings, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  @Column({ type: 'varchar', default: 'points' })
  productivityMeasure: ProductivityMeasure;

  @Column({ type: 'varchar', default: 'per_hour' })
  paymentType: PaymentType;

  @Column({ default: 'PLN' })
  currency: string;

  @Column({ default: false })
  nightBonusEnabled: boolean;

  @Column({ type: 'numeric', default: 0 })
  nightBonusRate: number;

  @Column({ default: false })
  housingBonusEnabled: boolean;

  @Column({ type: 'numeric', default: 0 })
  housingBonusAmount: number;

  @Column({ default: 'uk' })
  language: string;

  @OneToMany(() => Threshold, (t) => t.settings, { cascade: true, eager: true })
  thresholds: Threshold[];
}
```

Create `server/src/settings/threshold.entity.ts`:

```ts
import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserSettings } from './user-settings.entity';

@Entity('thresholds')
export class Threshold {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => UserSettings, (s) => s.thresholds, { onDelete: 'CASCADE' })
  settings: UserSettings;

  @Column({ type: 'int' })
  level: number;

  @Column({ type: 'numeric' })
  minValue: number;

  @Column({ type: 'numeric' })
  maxValue: number;

  @Column({ type: 'numeric' })
  rate: number;
}
```

- [ ] **Step 3: Create the DailyEntry entity**

Create `server/src/entries/daily-entry.entity.ts`:

```ts
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity('daily_entries')
@Unique(['user', 'date'])
export class DailyEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (u) => u.entries, { onDelete: 'CASCADE' })
  user: User;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'numeric' })
  totalValue: number;

  @Column({ type: 'numeric' })
  hoursWorked: number;

  @Column({ type: 'numeric', default: 0 })
  nightHours: number;

  @Column({ default: false })
  housingApplies: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

- [ ] **Step 4: Add a numeric transformer note**

`numeric` columns return strings from `pg`. Add this shared transformer file `server/src/common/numeric.transformer.ts`:

```ts
import { ValueTransformer } from 'typeorm';

export const NumericTransformer: ValueTransformer = {
  to: (value: number | null) => value,
  from: (value: string | null) => (value === null ? null : parseFloat(value)),
};
```

Then add `transformer: NumericTransformer` to every `@Column({ type: 'numeric', ... })` decorator in the three entities above (import it in each file). Example for `Threshold.minValue`:

```ts
@Column({ type: 'numeric', transformer: NumericTransformer })
minValue: number;
```

Apply the same to: `UserSettings.nightBonusRate`, `UserSettings.housingBonusAmount`, `Threshold.minValue/maxValue/rate`, `DailyEntry.totalValue/hoursWorked/nightHours`.

- [ ] **Step 5: Commit**

```bash
git add server/src/users/user.entity.ts server/src/settings/ server/src/entries/daily-entry.entity.ts server/src/common/numeric.transformer.ts
git commit -m "feat(db): add User, UserSettings, Threshold, DailyEntry entities"
```

---

## Task 5: App module + TypeORM config + bootstrap

**Files:**
- Create: `server/src/config/data-source.options.ts`
- Create: `server/src/app.module.ts`
- Create: `server/src/main.ts`

- [ ] **Step 1: Create the TypeORM options builder**

Create `server/src/config/data-source.options.ts`:

```ts
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { UserSettings } from '../settings/user-settings.entity';
import { Threshold } from '../settings/threshold.entity';
import { DailyEntry } from '../entries/daily-entry.entity';

export const buildDataSourceOptions = (
  config: ConfigService,
): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: config.get<string>('DB_HOST', 'localhost'),
  port: parseInt(config.get<string>('DB_PORT', '5432'), 10),
  username: config.get<string>('DB_USERNAME', 'warehouse'),
  password: config.get<string>('DB_PASSWORD', 'warehouse'),
  database: config.get<string>('DB_NAME', 'warehouse'),
  entities: [User, UserSettings, Threshold, DailyEntry],
  synchronize: true, // dev only; replace with migrations for prod
});
```

- [ ] **Step 2: Create the root AppModule**

Create `server/src/app.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDataSourceOptions } from './config/data-source.options';
import { CalculationModule } from './calculation/calculation.module';
import { UsersModule } from './users/users.module';
import { SettingsModule } from './settings/settings.module';
import { EntriesModule } from './entries/entries.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => buildDataSourceOptions(config),
    }),
    CalculationModule,
    UsersModule,
    SettingsModule,
    EntriesModule,
    AuthModule,
  ],
})
export class AppModule {}
```

Note: `UsersModule`, `SettingsModule`, `EntriesModule`, `AuthModule` are created in later tasks. This step will not compile until those exist; build verification happens in Task 11, Step "build".

- [ ] **Step 3: Create main.ts**

Create `server/src/main.ts`:

```ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );
  app.enableCors({
    origin: config.get<string>('CLIENT_URL', 'http://localhost:3000'),
    credentials: true,
  });
  await app.listen(parseInt(config.get<string>('PORT', '4000'), 10));
}
bootstrap();
```

- [ ] **Step 4: Commit**

```bash
git add server/src/config/data-source.options.ts server/src/app.module.ts server/src/main.ts
git commit -m "feat(server): app module, TypeORM config, bootstrap"
```

---

## Task 6: Common guards + current-user decorator

**Files:**
- Create: `server/src/common/decorators/current-user.decorator.ts`
- Create: `server/src/common/guards/jwt-auth.guard.ts`
- Create: `server/src/common/guards/jwt-refresh.guard.ts`

- [ ] **Step 1: Create the CurrentUser decorator**

Create `server/src/common/decorators/current-user.decorator.ts`:

```ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface JwtUser {
  userId: string;
  email: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
```

- [ ] **Step 2: Create the guards**

Create `server/src/common/guards/jwt-auth.guard.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

Create `server/src/common/guards/jwt-refresh.guard.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
```

- [ ] **Step 3: Commit**

```bash
git add server/src/common/decorators/ server/src/common/guards/
git commit -m "feat(common): JWT guards and CurrentUser decorator"
```

---

## Task 7: UsersService + default settings factory

**Files:**
- Create: `server/src/users/users.service.ts`
- Create: `server/src/settings/default-settings.ts`
- Test: `server/src/settings/default-settings.spec.ts`

- [ ] **Step 1: Write a failing test for the default settings factory**

Create `server/src/settings/default-settings.spec.ts`:

```ts
import { buildDefaultSettings } from './default-settings';

describe('buildDefaultSettings', () => {
  it('creates PLN per-hour defaults with a starter threshold table', () => {
    const s = buildDefaultSettings();
    expect(s.currency).toBe('PLN');
    expect(s.paymentType).toBe('per_hour');
    expect(s.productivityMeasure).toBe('points');
    expect(s.thresholds.length).toBeGreaterThanOrEqual(1);
    expect(s.thresholds[0].level).toBe(1);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd server && npx jest default-settings`
Expected: FAIL with "Cannot find module './default-settings'".

- [ ] **Step 3: Implement the factory**

Create `server/src/settings/default-settings.ts`:

```ts
import { UserSettings } from './user-settings.entity';
import { Threshold } from './threshold.entity';

export function buildDefaultSettings(): UserSettings {
  const settings = new UserSettings();
  settings.productivityMeasure = 'points';
  settings.paymentType = 'per_hour';
  settings.currency = 'PLN';
  settings.nightBonusEnabled = false;
  settings.nightBonusRate = 0;
  settings.housingBonusEnabled = false;
  settings.housingBonusAmount = 0;
  settings.language = 'uk';
  settings.thresholds = [
    { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
    { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
    { level: 3, minValue: 156, maxValue: 999, rate: 33 },
  ].map((t) => Object.assign(new Threshold(), t));
  return settings;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `cd server && npx jest default-settings`
Expected: PASS.

- [ ] **Step 5: Implement UsersService**

Create `server/src/users/users.service.ts`:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, AuthProvider } from './user.entity';
import { buildDefaultSettings } from '../settings/default-settings';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id }, relations: ['settings'] });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email }, relations: ['settings'] });
  }

  async createWithDefaults(data: {
    email: string;
    displayName?: string;
    provider: AuthProvider;
    passwordHash?: string | null;
    googleId?: string | null;
    facebookId?: string | null;
  }): Promise<User> {
    const user = this.users.create({
      email: data.email,
      displayName: data.displayName ?? '',
      provider: data.provider,
      passwordHash: data.passwordHash ?? null,
      googleId: data.googleId ?? null,
      facebookId: data.facebookId ?? null,
      onboardingCompleted: false,
      settings: buildDefaultSettings(),
    });
    return this.users.save(user);
  }

  async setRefreshTokenHash(id: string, hash: string | null): Promise<void> {
    await this.users.update({ id }, { refreshTokenHash: hash });
  }

  async markOnboarded(id: string): Promise<void> {
    await this.users.update({ id }, { onboardingCompleted: true });
  }

  async deleteAccount(id: string): Promise<void> {
    const result = await this.users.delete({ id });
    if (!result.affected) throw new NotFoundException('User not found');
  }
}
```

- [ ] **Step 6: Commit**

```bash
git add server/src/users/users.service.ts server/src/settings/default-settings.ts server/src/settings/default-settings.spec.ts
git commit -m "feat(users): UsersService + default settings factory"
```

---

## Task 8: AuthService + local register/login (TDD)

**Files:**
- Create: `server/src/auth/auth.service.ts`
- Create: `server/src/auth/dto/register.dto.ts`
- Create: `server/src/auth/dto/login.dto.ts`
- Test: `server/src/auth/auth.service.spec.ts`

- [ ] **Step 1: Create the DTOs**

Create `server/src/auth/dto/register.dto.ts`:

```ts
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @MinLength(8)
  password: string;

  @IsOptional()
  @IsString()
  displayName?: string;
}
```

Create `server/src/auth/dto/login.dto.ts`:

```ts
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
```

- [ ] **Step 2: Write failing tests for register/login token issuance**

Create `server/src/auth/auth.service.spec.ts`:

```ts
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const user = {
    id: 'u1',
    email: 'a@b.com',
    passwordHash: null as string | null,
    provider: 'local',
  };

  const usersService = {
    findByEmail: jest.fn(),
    createWithDefaults: jest.fn(),
    setRefreshTokenHash: jest.fn(),
    findById: jest.fn(),
  } as any;

  const jwtService = {
    signAsync: jest.fn().mockResolvedValue('signed-token'),
  } as any;

  const config = { get: jest.fn().mockReturnValue('secret') } as any;

  let svc: AuthService;
  beforeEach(() => {
    jest.clearAllMocks();
    svc = new AuthService(usersService, jwtService, config);
  });

  it('registers a new user and returns tokens', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.createWithDefaults.mockImplementation(async (d: any) => ({
      ...user,
      ...d,
    }));
    const result = await svc.register({
      email: 'a@b.com',
      password: 'password123',
    });
    expect(result.accessToken).toBe('signed-token');
    expect(result.refreshToken).toBe('signed-token');
    expect(usersService.setRefreshTokenHash).toHaveBeenCalled();
  });

  it('rejects login with a wrong password', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...user,
      passwordHash: '$2b$10$invalidhashvalue................',
    });
    await expect(
      svc.login({ email: 'a@b.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `cd server && npx jest auth.service`
Expected: FAIL with "Cannot find module './auth.service'".

- [ ] **Step 4: Implement AuthService**

Create `server/src/auth/auth.service.ts`:

```ts
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { AuthProvider, User } from '../users/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private async signTokens(user: {
    id: string;
    email: string;
  }): Promise<TokenPair> {
    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get<string>('JWT_ACCESS_TTL', '900s'),
    });
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get<string>('JWT_REFRESH_TTL', '7d'),
    });
    return { accessToken, refreshToken };
  }

  private async persistRefresh(userId: string, refreshToken: string) {
    const hash = await bcrypt.hash(refreshToken, 10);
    await this.users.setRefreshTokenHash(userId, hash);
  }

  async issueFor(user: { id: string; email: string }): Promise<TokenPair> {
    const tokens = await this.signTokens(user);
    await this.persistRefresh(user.id, tokens.refreshToken);
    return tokens;
  }

  async register(dto: RegisterDto): Promise<TokenPair> {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) throw new ConflictException('Email already registered');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.createWithDefaults({
      email: dto.email,
      displayName: dto.displayName,
      provider: 'local',
      passwordHash,
    });
    return this.issueFor(user);
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const user = await this.users.findByEmail(dto.email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return this.issueFor(user);
  }

  async validateOAuthUser(data: {
    email: string;
    displayName: string;
    provider: AuthProvider;
    googleId?: string;
    facebookId?: string;
  }): Promise<User> {
    const existing = await this.users.findByEmail(data.email);
    if (existing) return existing;
    return this.users.createWithDefaults({
      email: data.email,
      displayName: data.displayName,
      provider: data.provider,
      googleId: data.googleId ?? null,
      facebookId: data.facebookId ?? null,
    });
  }

  async refresh(userId: string, refreshToken: string): Promise<TokenPair> {
    const user = await this.users.findById(userId);
    if (!user || !user.refreshTokenHash) {
      throw new UnauthorizedException('Access denied');
    }
    const ok = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!ok) throw new UnauthorizedException('Access denied');
    return this.issueFor(user);
  }

  async logout(userId: string): Promise<void> {
    await this.users.setRefreshTokenHash(userId, null);
  }
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd server && npx jest auth.service`
Expected: PASS (register returns tokens; wrong password throws Unauthorized).

- [ ] **Step 6: Commit**

```bash
git add server/src/auth/auth.service.ts server/src/auth/dto/
git commit -m "feat(auth): AuthService with local register/login + refresh"
```

---

## Task 9: Passport strategies (JWT, refresh, Google, Facebook)

**Files:**
- Create: `server/src/auth/strategies/jwt.strategy.ts`
- Create: `server/src/auth/strategies/jwt-refresh.strategy.ts`
- Create: `server/src/auth/strategies/google.strategy.ts`
- Create: `server/src/auth/strategies/facebook.strategy.ts`

- [ ] **Step 1: Create the JWT access strategy**

Create `server/src/auth/strategies/jwt.strategy.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: { sub: string; email: string }) {
    return { userId: payload.sub, email: payload.email };
  }
}
```

- [ ] **Step 2: Create the refresh strategy**

Create `server/src/auth/strategies/jwt-refresh.strategy.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: { sub: string; email: string }) {
    const refreshToken = (req.headers.authorization ?? '')
      .replace('Bearer', '')
      .trim();
    return { userId: payload.sub, email: payload.email, refreshToken };
  }
}
```

- [ ] **Step 3: Create the Google strategy**

Create `server/src/auth/strategies/google.strategy.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { Profile, Strategy, VerifyCallback } from 'passport-google-oauth20';
import { AuthService } from '../auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    config: ConfigService,
    private readonly auth: AuthService,
  ) {
    super({
      clientID: config.get<string>('GOOGLE_CLIENT_ID') ?? '',
      clientSecret: config.get<string>('GOOGLE_CLIENT_SECRET') ?? '',
      callbackURL: config.get<string>('GOOGLE_CALLBACK_URL') ?? '',
      scope: ['email', 'profile'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<void> {
    const email = profile.emails?.[0]?.value ?? '';
    const user = await this.auth.validateOAuthUser({
      email,
      displayName: profile.displayName ?? '',
      provider: 'google',
      googleId: profile.id,
    });
    done(null, { userId: user.id, email: user.email });
  }
}
```

- [ ] **Step 4: Create the Facebook strategy**

Create `server/src/auth/strategies/facebook.strategy.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { Profile, Strategy } from 'passport-facebook';
import { AuthService } from '../auth.service';

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor(
    config: ConfigService,
    private readonly auth: AuthService,
  ) {
    super({
      clientID: config.get<string>('FACEBOOK_CLIENT_ID') ?? '',
      clientSecret: config.get<string>('FACEBOOK_CLIENT_SECRET') ?? '',
      callbackURL: config.get<string>('FACEBOOK_CALLBACK_URL') ?? '',
      profileFields: ['id', 'emails', 'name', 'displayName'],
      scope: ['email'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: (err: unknown, user?: unknown) => void,
  ): Promise<void> {
    const email = profile.emails?.[0]?.value ?? `${profile.id}@facebook.local`;
    const user = await this.auth.validateOAuthUser({
      email,
      displayName: profile.displayName ?? '',
      provider: 'facebook',
      facebookId: profile.id,
    });
    done(null, { userId: user.id, email: user.email });
  }
}
```

- [ ] **Step 5: Commit**

```bash
git add server/src/auth/strategies/
git commit -m "feat(auth): JWT, refresh, Google, Facebook Passport strategies"
```

---

## Task 10: AuthController + AuthModule

**Files:**
- Create: `server/src/auth/auth.controller.ts`
- Create: `server/src/auth/auth.module.ts`

- [ ] **Step 1: Create the AuthController**

Create `server/src/auth/auth.controller.ts`:

```ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { JwtRefreshGuard } from '../common/guards/jwt-refresh.guard';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @HttpCode(200)
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  refresh(@CurrentUser() user: JwtUser & { refreshToken: string }) {
    return this.auth.refresh(user.userId, user.refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @Post('logout')
  logout(@CurrentUser() user: JwtUser) {
    return this.auth.logout(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: JwtUser) {
    return user;
  }

  // --- OAuth ---
  @UseGuards(JwtAuthGuard)
  @Get('google')
  @UseGuards(/* replaced below */ JwtAuthGuard)
  googlePlaceholder() {
    return;
  }

  private redirectWithTokens(res: Response, tokens: { accessToken: string; refreshToken: string }) {
    const clientUrl = this.config.get<string>('CLIENT_URL', 'http://localhost:3000');
    const url = `${clientUrl}/auth/callback?access=${tokens.accessToken}&refresh=${tokens.refreshToken}`;
    res.redirect(url);
  }
}
```

Note: the two `@UseGuards` lines on `googlePlaceholder` are a deliberate placeholder removed in the next step — replace the entire OAuth section as shown.

- [ ] **Step 2: Replace the OAuth section with real routes**

Replace everything from `// --- OAuth ---` to the end of the class with:

```ts
  // --- Google OAuth ---
  @UseGuards(AuthGuard('google'))
  @Get('google')
  googleAuth() {
    // Passport redirects to Google
  }

  @UseGuards(AuthGuard('google'))
  @Get('google/callback')
  async googleCallback(@Req() req: any, @Res() res: Response) {
    const tokens = await this.auth.issueFor(req.user);
    this.redirectWithTokens(res, tokens);
  }

  // --- Facebook OAuth ---
  @UseGuards(AuthGuard('facebook'))
  @Get('facebook')
  facebookAuth() {
    // Passport redirects to Facebook
  }

  @UseGuards(AuthGuard('facebook'))
  @Get('facebook/callback')
  async facebookCallback(@Req() req: any, @Res() res: Response) {
    const tokens = await this.auth.issueFor(req.user);
    this.redirectWithTokens(res, tokens);
  }

  private redirectWithTokens(
    res: Response,
    tokens: { accessToken: string; refreshToken: string },
  ) {
    const clientUrl = this.config.get<string>(
      'CLIENT_URL',
      'http://localhost:3000',
    );
    res.redirect(
      `${clientUrl}/auth/callback?access=${tokens.accessToken}&refresh=${tokens.refreshToken}`,
    );
  }
}
```

Add `import { AuthGuard } from '@nestjs/passport';` at the top, and remove the earlier `googlePlaceholder` method and the duplicate `redirectWithTokens`.

- [ ] **Step 3: Create the AuthModule**

Create `server/src/auth/auth.module.ts`:

```ts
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

@Module({
  imports: [PassportModule, JwtModule.register({}), ConfigModule, UsersModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    JwtRefreshStrategy,
    GoogleStrategy,
    FacebookStrategy,
  ],
  exports: [AuthService],
})
export class AuthModule {}
```

- [ ] **Step 4: Commit**

```bash
git add server/src/auth/auth.controller.ts server/src/auth/auth.module.ts
git commit -m "feat(auth): auth controller + module with OAuth callbacks"
```

---

## Task 11: UsersModule + UsersController (me, delete account)

**Files:**
- Create: `server/src/users/users.controller.ts`
- Create: `server/src/users/users.module.ts`

- [ ] **Step 1: Create the UsersController**

Create `server/src/users/users.controller.ts`:

```ts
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
```

- [ ] **Step 2: Create the UsersModule**

Create `server/src/users/users.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
```

- [ ] **Step 3: Commit**

```bash
git add server/src/users/users.controller.ts server/src/users/users.module.ts
git commit -m "feat(users): users controller + module (me, GDPR delete)"
```

---

## Task 12: SettingsModule (get/update settings + thresholds)

**Files:**
- Create: `server/src/settings/dto/update-settings.dto.ts`
- Create: `server/src/settings/settings.service.ts`
- Create: `server/src/settings/settings.controller.ts`
- Create: `server/src/settings/settings.module.ts`

- [ ] **Step 1: Create the DTO**

Create `server/src/settings/dto/update-settings.dto.ts`:

```ts
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ThresholdDto {
  @IsNumber()
  level: number;

  @IsNumber()
  minValue: number;

  @IsNumber()
  maxValue: number;

  @IsNumber()
  rate: number;
}

export class UpdateSettingsDto {
  @IsOptional()
  @IsIn(['points', 'packages'])
  productivityMeasure?: 'points' | 'packages';

  @IsOptional()
  @IsIn(['per_hour', 'per_package'])
  paymentType?: 'per_hour' | 'per_package';

  @IsOptional()
  @IsBoolean()
  nightBonusEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  nightBonusRate?: number;

  @IsOptional()
  @IsBoolean()
  housingBonusEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  housingBonusAmount?: number;

  @IsOptional()
  @IsIn(['uk', 'pl', 'en', 'ro'])
  language?: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => ThresholdDto)
  thresholds?: ThresholdDto[];
}
```

- [ ] **Step 2: Create the SettingsService**

Create `server/src/settings/settings.service.ts`:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSettings } from './user-settings.entity';
import { Threshold } from './threshold.entity';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(UserSettings)
    private readonly settings: Repository<UserSettings>,
  ) {}

  async getForUser(userId: string): Promise<UserSettings> {
    const found = await this.settings.findOne({
      where: { user: { id: userId } },
      relations: ['thresholds'],
    });
    if (!found) throw new NotFoundException('Settings not found');
    return found;
  }

  async update(
    userId: string,
    dto: UpdateSettingsDto,
  ): Promise<UserSettings> {
    const settings = await this.getForUser(userId);

    if (dto.productivityMeasure !== undefined)
      settings.productivityMeasure = dto.productivityMeasure;
    if (dto.paymentType !== undefined) settings.paymentType = dto.paymentType;
    if (dto.nightBonusEnabled !== undefined)
      settings.nightBonusEnabled = dto.nightBonusEnabled;
    if (dto.nightBonusRate !== undefined)
      settings.nightBonusRate = dto.nightBonusRate;
    if (dto.housingBonusEnabled !== undefined)
      settings.housingBonusEnabled = dto.housingBonusEnabled;
    if (dto.housingBonusAmount !== undefined)
      settings.housingBonusAmount = dto.housingBonusAmount;
    if (dto.language !== undefined) settings.language = dto.language;
    if (dto.currency !== undefined) settings.currency = dto.currency;

    if (dto.thresholds !== undefined) {
      settings.thresholds = dto.thresholds.map((t) =>
        Object.assign(new Threshold(), t),
      );
    }

    return this.settings.save(settings);
  }
}
```

- [ ] **Step 3: Create the SettingsController**

Create `server/src/settings/settings.controller.ts`:

```ts
import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  get(@CurrentUser() user: JwtUser) {
    return this.settings.getForUser(user.userId);
  }

  @Put()
  update(@CurrentUser() user: JwtUser, @Body() dto: UpdateSettingsDto) {
    return this.settings.update(user.userId, dto);
  }
}
```

- [ ] **Step 4: Create the SettingsModule**

Create `server/src/settings/settings.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSettings } from './user-settings.entity';
import { Threshold } from './threshold.entity';
import { SettingsService } from './settings.service';
import { SettingsController } from './settings.controller';

@Module({
  imports: [TypeOrmModule.forFeature([UserSettings, Threshold])],
  providers: [SettingsService],
  controllers: [SettingsController],
  exports: [SettingsService],
})
export class SettingsModule {}
```

- [ ] **Step 5: Commit**

```bash
git add server/src/settings/dto/ server/src/settings/settings.service.ts server/src/settings/settings.controller.ts server/src/settings/settings.module.ts
git commit -m "feat(settings): settings + thresholds CRUD"
```

---

## Task 13: EntriesModule (CRUD + monthly view with calculations)

**Files:**
- Create: `server/src/entries/dto/upsert-entry.dto.ts`
- Create: `server/src/entries/entries.service.ts`
- Create: `server/src/entries/entries.controller.ts`
- Create: `server/src/entries/entries.module.ts`
- Test: `server/src/entries/entries.service.spec.ts`

- [ ] **Step 1: Create the DTO**

Create `server/src/entries/dto/upsert-entry.dto.ts`:

```ts
import {
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';

export class UpsertEntryDto {
  @IsDateString()
  date: string;

  @IsNumber()
  @Min(0)
  totalValue: number;

  @IsNumber()
  @Min(0)
  hoursWorked: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  nightHours?: number;

  @IsOptional()
  @IsBoolean()
  housingApplies?: boolean;
}
```

- [ ] **Step 2: Write a failing test for the monthly assembly**

Create `server/src/entries/entries.service.spec.ts`:

```ts
import { EntriesService } from './entries.service';
import { CalculationService } from '../calculation/calculation.service';

describe('EntriesService.getMonth', () => {
  const calc = new CalculationService();

  const settings = {
    paymentType: 'per_hour',
    nightBonusEnabled: true,
    nightBonusRate: 5,
    housingBonusEnabled: true,
    housingBonusAmount: 20,
    thresholds: [
      { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
      { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
      { level: 3, minValue: 156, maxValue: 999, rate: 33 },
    ],
  };

  const repo = {
    find: jest.fn().mockResolvedValue([
      { id: 'e1', date: '2026-06-01', totalValue: 1400, hoursWorked: 9, nightHours: 2, housingApplies: true },
      { id: 'e2', date: '2026-06-02', totalValue: 1600, hoursWorked: 9, nightHours: 0, housingApplies: false },
    ]),
  } as any;

  const settingsService = { getForUser: jest.fn().mockResolvedValue(settings) } as any;

  it('returns per-day results + monthly summary + widgets', async () => {
    const svc = new EntriesService(repo, calc, settingsService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days).toHaveLength(2);
    expect(result.days[0].result.threshold?.level).toBe(2);
    expect(result.monthly.threshold?.level).toBe(3);
    expect(result.widgets.currentThreshold?.level).toBe(3);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `cd server && npx jest entries.service`
Expected: FAIL with "Cannot find module './entries.service'".

- [ ] **Step 4: Implement the EntriesService**

Create `server/src/entries/entries.service.ts`:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { DailyEntry } from './daily-entry.entity';
import { CalculationService } from '../calculation/calculation.service';
import { SettingsService } from '../settings/settings.service';
import { UpsertEntryDto } from './dto/upsert-entry.dto';
import { CalcSettings, DailyInput } from '../calculation/calculation.types';

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(DailyEntry)
    private readonly entries: Repository<DailyEntry>,
    private readonly calc: CalculationService,
    private readonly settings: SettingsService,
  ) {}

  private toCalcSettings(s: any): CalcSettings {
    return {
      paymentType: s.paymentType,
      nightBonusEnabled: s.nightBonusEnabled,
      nightBonusRate: Number(s.nightBonusRate),
      housingBonusEnabled: s.housingBonusEnabled,
      housingBonusAmount: Number(s.housingBonusAmount),
      thresholds: (s.thresholds ?? []).map((t: any) => ({
        level: t.level,
        minValue: Number(t.minValue),
        maxValue: Number(t.maxValue),
        rate: Number(t.rate),
      })),
    };
  }

  private toInput(e: DailyEntry): DailyInput {
    return {
      totalValue: Number(e.totalValue),
      hoursWorked: Number(e.hoursWorked),
      nightHours: Number(e.nightHours),
      housingApplies: e.housingApplies,
    };
  }

  async getMonth(userId: string, month: string) {
    const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
    const start = `${year}-${String(mon).padStart(2, '0')}-01`;
    const endDate = new Date(year, mon, 0).getDate();
    const end = `${year}-${String(mon).padStart(2, '0')}-${String(endDate).padStart(2, '0')}`;

    const rows = await this.entries.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });

    const settings = this.toCalcSettings(
      await this.settings.getForUser(userId),
    );
    const inputs = rows.map((r) => this.toInput(r));

    return {
      days: rows.map((row) => ({
        id: row.id,
        date: row.date,
        totalValue: Number(row.totalValue),
        hoursWorked: Number(row.hoursWorked),
        nightHours: Number(row.nightHours),
        housingApplies: row.housingApplies,
        result: this.calc.calculateDaily(this.toInput(row), settings),
      })),
      monthly: this.calc.calculateMonthly(inputs, settings),
      widgets: this.calc.calculateWidgets(inputs, settings),
    };
  }

  async upsert(userId: string, dto: UpsertEntryDto) {
    const existing = await this.entries.findOne({
      where: { user: { id: userId }, date: dto.date },
    });
    const entity =
      existing ??
      this.entries.create({ user: { id: userId } as any, date: dto.date });
    entity.totalValue = dto.totalValue;
    entity.hoursWorked = dto.hoursWorked;
    entity.nightHours = dto.nightHours ?? 0;
    entity.housingApplies = dto.housingApplies ?? false;
    return this.entries.save(entity);
  }

  async remove(userId: string, id: string) {
    const entry = await this.entries.findOne({
      where: { id, user: { id: userId } },
    });
    if (!entry) throw new NotFoundException('Entry not found');
    await this.entries.remove(entry);
  }
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `cd server && npx jest entries.service`
Expected: PASS (days length 2, daily level 2, monthly level 3, widgets level 3).

- [ ] **Step 6: Create the EntriesController + EntriesModule**

Create `server/src/entries/entries.controller.ts`:

```ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { EntriesService } from './entries.service';
import { UpsertEntryDto } from './dto/upsert-entry.dto';

@UseGuards(JwtAuthGuard)
@Controller('entries')
export class EntriesController {
  constructor(private readonly entries: EntriesService) {}

  @Get()
  getMonth(@CurrentUser() user: JwtUser, @Query('month') month: string) {
    const target = month ?? new Date().toISOString().slice(0, 7);
    return this.entries.getMonth(user.userId, target);
  }

  @Post()
  upsert(@CurrentUser() user: JwtUser, @Body() dto: UpsertEntryDto) {
    return this.entries.upsert(user.userId, dto);
  }

  @HttpCode(204)
  @Delete(':id')
  remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.entries.remove(user.userId, id);
  }
}
```

Create `server/src/entries/entries.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DailyEntry } from './daily-entry.entity';
import { EntriesService } from './entries.service';
import { EntriesController } from './entries.controller';
import { CalculationModule } from '../calculation/calculation.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([DailyEntry]),
    CalculationModule,
    SettingsModule,
  ],
  providers: [EntriesService],
  controllers: [EntriesController],
})
export class EntriesModule {}
```

- [ ] **Step 7: Add the onboarding-complete endpoint to SettingsController**

The client marks onboarding complete after saving initial settings. Add to `settings.controller.ts` (inject `UsersService` via `SettingsModule` import of `UsersModule`):

In `settings.module.ts`, add `UsersModule` to `imports`. Then in `settings.controller.ts` add:

```ts
import { UsersService } from '../users/users.service';
// constructor: private readonly users: UsersService,

@Post('complete-onboarding')
@HttpCode(200)
async completeOnboarding(@CurrentUser() user: JwtUser) {
  await this.users.markOnboarded(user.userId);
  return { onboardingCompleted: true };
}
```

Add the needed imports (`Post`, `HttpCode`) to the `@nestjs/common` import line in the controller.

- [ ] **Step 8: Build the whole server and commit**

Run: `cd server && npm run build`
Expected: build succeeds with no TypeScript errors (this verifies AppModule wiring from Task 5).

Run: `cd server && npx jest`
Expected: all suites PASS.

```bash
git add server/src/entries/ server/src/settings/settings.controller.ts server/src/settings/settings.module.ts
git commit -m "feat(entries): daily entries CRUD + monthly view + onboarding complete"
```

---

## Task 14: Docker Compose + server Dockerfile + README

**Files:**
- Create: `docker-compose.yml` (repo root)
- Create: `.env.example` (repo root)
- Create: `server/Dockerfile`
- Create: `README.md` (repo root)

- [ ] **Step 1: Create the server Dockerfile**

Create `server/Dockerfile`:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 4000
CMD ["node", "dist/main.js"]
```

- [ ] **Step 2: Create root docker-compose.yml**

Create `docker-compose.yml`:

```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${DB_USERNAME:-warehouse}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-warehouse}
      POSTGRES_DB: ${DB_NAME:-warehouse}
    ports:
      - '5432:5432'
    volumes:
      - pgdata:/var/lib/postgresql/data

  server:
    build: ./server
    env_file: ./server/.env
    environment:
      DB_HOST: db
    depends_on:
      - db
    ports:
      - '4000:4000'

  client:
    build: ./client
    env_file: ./client/.env
    depends_on:
      - server
    ports:
      - '3000:3000'

volumes:
  pgdata:
```

Note: the `client` service is built by the client plan; until then run `docker compose up db server`.

- [ ] **Step 3: Create root .env.example and README**

Create `.env.example` (root):

```
DB_USERNAME=warehouse
DB_PASSWORD=warehouse
DB_NAME=warehouse
```

Create `README.md` (root):

```markdown
# Warehouse Productivity & Salary Calculator

Full-stack app for warehouse workers to track daily productivity and estimate
pay based on configurable productivity thresholds.

- `server/` — NestJS + TypeORM + PostgreSQL API (JWT + Google/Facebook OAuth)
- `client/` — Next.js app (see client plan)

## Quick start (Docker)

1. `cp server/.env.example server/.env` and fill in secrets (JWT, OAuth keys).
2. `cp client/.env.example client/.env` (after client is built).
3. `docker compose up --build`
4. API: http://localhost:4000 — Client: http://localhost:3000

## Local dev (server only)

```bash
cd server
cp .env.example .env
npm install
npm run start:dev   # needs a local Postgres matching .env
npm test            # unit tests
```

## Environment variables

See `server/.env.example` for the full list (DB, JWT secrets, Google/Facebook
OAuth credentials). Never commit real `.env` files.
```

- [ ] **Step 4: Commit**

```bash
git add docker-compose.yml .env.example README.md server/Dockerfile
git commit -m "chore: docker compose, server Dockerfile, README"
```

---

## Self-Review Notes (addressed)

- **Spec coverage:** Auth (local + Google + Facebook + JWT refresh) → Tasks 8–10. Users/GDPR delete → Tasks 7, 11. Settings + up to 12 thresholds → Task 12. Daily entries + monthly recalculation + widgets → Tasks 2, 3, 13. Onboarding flag → Tasks 7, 13. Env/secrets + README + Docker → Tasks 0, 14.
- **Calc rules:** per-hour vs per-package and "recalculate from scratch" verified by tests in Tasks 2–3 and the integration test in Task 13.
- **Type consistency:** `CalcSettings`, `DailyInput`, `DailyResult`, `MonthlySummary`, `WidgetData` defined once in Task 1 and reused unchanged.
- **Known follow-ups for client plan:** the `client` Docker service, `/auth/callback` token-capture page, and i18n.
```
