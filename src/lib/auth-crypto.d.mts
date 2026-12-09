export function generatePasswordSalt(): string;
export function hashPassword(password: string, salt: string): string;
export function verifyPassword(password: string, storedHashHex: string, salt: string): boolean;
export function generateSessionToken(): string;
export function hashSessionToken(token: string): string;
