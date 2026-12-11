export function normalizeEmail(value: string): string;
export function validateEmail(value: string): string;
export function validateRequiredText(value: unknown, label?: string, maxLength?: number): string;
export function validatePassword(value: string): string;
export function validatePasswordConfirmation(password: string, confirmation: string): string;
export function validateHttpUrl(value: string): string;
export function validatePort(value: string | number): string;
export function validateTcpHost(value: string): string;
export function validateWebhookUrl(value: string): string;
