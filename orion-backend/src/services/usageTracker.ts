import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { UsageEntry, UsageSummary } from '../types/index.js';

interface UsageLedger {
  entries: UsageEntry[];
}

export class BudgetExceededError extends Error {
  statusCode = 429;
  code = 'BUDGET_EXCEEDED';
  constructor(message: string) {
    super(message);
    this.name = 'BudgetExceededError';
  }
}

export class UsageTracker {
  private entries: UsageEntry[] = [];
  private readonly filePath: string;
  private readonly dailyMaxRequests: number;
  private readonly dailyMaxUsd: number;

  constructor(options: { filePath: string; dailyMaxRequests: number; dailyMaxUsd: number }) {
    this.filePath = options.filePath;
    this.dailyMaxRequests = options.dailyMaxRequests;
    this.dailyMaxUsd = options.dailyMaxUsd;
    this.load();
  }

  private todayKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private load(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as UsageLedger;
        if (Array.isArray(parsed.entries)) {
          this.entries = parsed.entries.slice(-2000);
        }
      }
    } catch {
      this.entries = [];
    }
  }

  private save(): void {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify({ entries: this.entries.slice(-2000) }, null, 2));
    } catch {
      // Non-fatal persistence error; keep in-memory ledger accurate.
    }
  }

  public assertWithinBudget(): void {
    const today = this.todayKey();
    const todays = this.entries.filter((e) => e.timestamp.startsWith(today) && e.ok);
    const usdToday = todays.reduce((sum, e) => sum + e.estimatedUsd, 0);

    if (todays.length >= this.dailyMaxRequests) {
      throw new BudgetExceededError(
        `Daily request limit reached (${todays.length}/${this.dailyMaxRequests}). Adjust DAILY_MAX_REQUESTS to continue.`,
      );
    }
    if (usdToday >= this.dailyMaxUsd) {
      throw new BudgetExceededError(
        `Daily budget limit reached ($${usdToday.toFixed(4)}/$${this.dailyMaxUsd.toFixed(2)}). Adjust DAILY_MAX_USD to continue.`,
      );
    }
  }

  public record(entry: Omit<UsageEntry, 'id' | 'timestamp'>): UsageEntry {
    const full: UsageEntry = {
      ...entry,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
    this.entries.push(full);
    if (this.entries.length > 2000) {
      this.entries = this.entries.slice(-2000);
    }
    this.save();
    return full;
  }

  public getSummary(falKeyConfigured: boolean): UsageSummary {
    const today = this.todayKey();
    const todays = this.entries.filter((e) => e.timestamp.startsWith(today));
    const okToday = todays.filter((e) => e.ok);

    return {
      date: today,
      requestsToday: okToday.length,
      dailyMaxRequests: this.dailyMaxRequests,
      estimatedUsdToday: Number(okToday.reduce((s, e) => s + e.estimatedUsd, 0).toFixed(6)),
      dailyMaxUsd: this.dailyMaxUsd,
      totalRequests: this.entries.length,
      totalErrors: this.entries.filter((e) => !e.ok).length,
      totalLlmTokens: this.entries.reduce((s, e) => s + (e.inputTokens || 0) + (e.outputTokens || 0), 0),
      totalTtsCharacters: this.entries.reduce((s, e) => s + (e.characters || 0), 0),
      falKeyConfigured,
      recent: this.entries.slice(-20).reverse(),
    };
  }
}

export function estimateTtsUsd(endpoint: string, charCount: number): number {
  const per1k = endpoint.includes('eleven-v3')
    ? 0.1
    : endpoint.includes('turbo-v2.5')
      ? 0.05
      : endpoint.includes('chatterboxhd')
        ? 0.04
        : endpoint.includes('chatterbox')
          ? 0.025
          : 0.05;
  return Number(((Math.max(0, charCount) / 1000) * per1k).toFixed(6));
}
