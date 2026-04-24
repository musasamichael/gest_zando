import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';

interface Account {
  id: string;
  phone: string;
  password: string;
  storeName: string;
}

interface ResetCodePayload {
  code: string;
  expiresAt: number;
}

interface AuthState {
  accounts: Account[];
  currentUserPhone?: string;
  resetCodes: Record<string, ResetCodePayload>;
  registerAccount: (
    phone: string,
    password: string,
    storeName: string,
  ) => { ok: true } | { ok: false; message: string };
  login: (phone: string, password: string) => { ok: true } | { ok: false; message: string };
  logout: () => void;
  requestPasswordReset: (phone: string) => { ok: true; code: string } | { ok: false; message: string };
  resetPassword: (
    phone: string,
    code: string,
    newPassword: string,
  ) => { ok: true } | { ok: false; message: string };
  getCurrentAccount: () => Account | undefined;
}

const normalizePhone = (phone: string) => phone.replace(/\s+/g, '');

const randomCode = () => Math.floor(100000 + Math.random() * 900000).toString();

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accounts: [],
      currentUserPhone: undefined,
      resetCodes: {},

      registerAccount: (phone, password, storeName) => {
        const normalizedPhone = normalizePhone(phone);
        if (!normalizedPhone || !password || !storeName.trim()) {
          return { ok: false, message: 'Tous les champs sont obligatoires.' };
        }
        if (password.length < 4) {
          return { ok: false, message: 'Le mot de passe doit contenir au moins 4 caractères.' };
        }

        const exists = get().accounts.some((a) => a.phone === normalizedPhone);
        if (exists) {
          return { ok: false, message: 'Ce numéro existe déjà. Utilisez-le pour vous connecter.' };
        }

        const newAccount: Account = {
          id: `acc-${Date.now()}`,
          phone: normalizedPhone,
          password,
          storeName: storeName.trim(),
        };

        set((state) => ({
          accounts: [...state.accounts, newAccount],
          currentUserPhone: normalizedPhone,
        }));
        return { ok: true };
      },

      login: (phone, password) => {
        const normalizedPhone = normalizePhone(phone);
        const account = get().accounts.find((a) => a.phone === normalizedPhone);
        if (!account) return { ok: false, message: 'Aucun compte trouvé avec ce numéro.' };
        if (account.password !== password) return { ok: false, message: 'Mot de passe incorrect.' };

        set({ currentUserPhone: normalizedPhone });
        return { ok: true };
      },

      logout: () => set({ currentUserPhone: undefined }),

      requestPasswordReset: (phone) => {
        const normalizedPhone = normalizePhone(phone);
        const account = get().accounts.find((a) => a.phone === normalizedPhone);
        if (!account) return { ok: false, message: 'Ce numéro n’est associé à aucun compte.' };

        const code = randomCode();
        const expiresAt = Date.now() + 10 * 60 * 1000;
        set((state) => ({
          resetCodes: {
            ...state.resetCodes,
            [normalizedPhone]: { code, expiresAt },
          },
        }));

        return { ok: true, code };
      },

      resetPassword: (phone, code, newPassword) => {
        const normalizedPhone = normalizePhone(phone);
        const request = get().resetCodes[normalizedPhone];
        if (!request) return { ok: false, message: 'Aucun code demandé pour ce numéro.' };
        if (Date.now() > request.expiresAt) {
          return { ok: false, message: 'Le code a expiré. Demandez un nouveau code.' };
        }
        if (request.code !== code.trim()) {
          return { ok: false, message: 'Code invalide.' };
        }
        if (!newPassword || newPassword.length < 4) {
          return { ok: false, message: 'Le nouveau mot de passe est trop court.' };
        }

        set((state) => ({
          accounts: state.accounts.map((a) =>
            a.phone === normalizedPhone ? { ...a, password: newPassword } : a,
          ),
          resetCodes: Object.fromEntries(
            Object.entries(state.resetCodes).filter(([key]) => key !== normalizedPhone),
          ),
        }));
        return { ok: true };
      },

      getCurrentAccount: () => {
        const state = get();
        if (!state.currentUserPhone) return undefined;
        return state.accounts.find((a) => a.phone === state.currentUserPhone);
      },
    }),
    {
      name: 'zandostock-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        accounts: state.accounts,
        currentUserPhone: state.currentUserPhone,
        resetCodes: state.resetCodes,
      }),
    },
  ),
);

