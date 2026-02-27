import type { QueryKey } from '@tanstack/react-query';

type Id = string | undefined;
type NullableId = string | null | undefined;

interface QueryKeyFactory<TArgs extends unknown[]> {
  (...args: TArgs): QueryKey;
}

interface UserScopedKeyFactory<TArgs extends unknown[]> extends QueryKeyFactory<TArgs> {}

const createUserScopedKey =
  <TParams extends unknown[]>(
    scope: string
  ): UserScopedKeyFactory<[Id, ...TParams]> =>
  (userId, ...rest) =>
    [scope, userId, ...rest] as const;

const createSimpleKey =
  (scope: string): QueryKeyFactory<Id[]> =>
  (...parts) =>
    [scope, ...parts] as const;

export const taskKeys = {
  all: (userId: Id) => ['tasks', userId] as const,
  byList: (userId: Id, listId?: NullableId) =>
    ['tasks', userId, listId ?? 'all'] as const,
  infiniteByList: (userId: Id, listId?: NullableId) =>
    ['tasks', userId, listId ?? 'all', 'infinite'] as const,
} as const;

export const pendingPenaltyKeys = {
  all: (userId: Id) => ['pendingPenalties', userId] as const,
} as const;

export const habitKeys = {
  all: (userId: Id) => ['habits', userId] as const,
} as const;

export const habitCompletionKeys = {
  all: (userId: Id) => ['habitCompletions', userId] as const,
} as const;

export const listKeys = {
  all: (userId: Id) => ['lists', userId] as const,
} as const;

export const labelKeys = {
  all: (userId: Id) => ['labels', userId] as const,
  byTask: (taskId: Id) => ['taskLabels', taskId] as const,
} as const;

export const userPenaltyKeys = {
  all: (userId: Id) => ['userPenalties', userId] as const,
} as const;

export const profileKeys = {
  all: (userId: Id) => ['profile', userId] as const,
} as const;

