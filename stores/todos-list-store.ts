import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const STORAGE_KEY = 'todos_selected_list_id';

export type TodosSelectedListId = 'inbox' | string;

interface TodosListState {
  selectedListId: TodosSelectedListId | null;
  hydrated: boolean;
  setSelectedListId: (id: TodosSelectedListId) => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useTodosListStore = create<TodosListState>((set, get) => ({
  selectedListId: null,
  hydrated: false,

  setSelectedListId: async (id: TodosSelectedListId) => {
    set({ selectedListId: id });
    try {
      await AsyncStorage.setItem(STORAGE_KEY, id);
    } catch (e) {
      if (__DEV__) console.warn('Failed to persist todos selected list:', e);
    }
  },

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      const id: TodosSelectedListId =
        stored === 'inbox' || (typeof stored === 'string' && stored.length > 0)
          ? stored
          : 'inbox';
      set({ selectedListId: id, hydrated: true });
    } catch (e) {
      if (__DEV__) console.warn('Failed to hydrate todos list store:', e);
      set({ selectedListId: 'inbox', hydrated: true });
    }
  },
}));

/** Resolved list id for the current selection: null = inbox, string = list id. */
export function getResolvedListId(selected: TodosSelectedListId | null): 'inbox' | string {
  if (selected === null || selected === 'inbox') return 'inbox';
  return selected;
}
