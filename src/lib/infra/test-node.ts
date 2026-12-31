import { db } from "./db";

export async function isTestModeEnabled(): Promise<boolean> {
  const row = await db.appSetting.findUnique({ where: { key: "TEST_MODE_ENABLED" } });
  return row?.value === "true";
}

export async function getTestPrefix(): Promise<string> {
  const row = await db.appSetting.findUnique({ where: { key: "TEST_ACCOUNT_PREFIX" } });
  return row?.value ?? "TEST";
}

export async function isTestUser(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { isTestAccount: true } });
  return user?.isTestAccount ?? false;
}

export async function isTestFranchise(franchiseId: string): Promise<boolean> {
  const fr = await db.franchise.findUnique({ where: { id: franchiseId }, select: { isTestAccount: true } });
  return fr?.isTestAccount ?? false;
}

export function excludeTestFilter<T extends { isTestAccount?: boolean }>(items: T[]): T[] {
  return items.filter((item) => !item.isTestAccount);
}

export const NOT_TEST = { isTestAccount: false } as const;

export function testMeta(isTest: boolean) {
  return isTest ? { test: true, testMode: true } : undefined;
}

export async function generateTestCode(baseCode: string): Promise<string> {
  const prefix = await getTestPrefix();
  return `${prefix}/${baseCode}`;
}

export async function shouldSkipRealPayment(): Promise<boolean> {
  return await isTestModeEnabled();
}

export function logTestAction(action: string, details: Record<string, unknown>) {
  if (process.env.NODE_ENV !== "production") {
    console.log(`[TEST-MODE] ${action}:`, details);
  }
}