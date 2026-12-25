export type AuthProps = { done: () => Promise<unknown> };

export type LoginFields = { code: string; name?: string };
