import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Product, ProductSize, ProductVariant } from '../models/Product';
import { Sale } from '../models/Sale';

type AvailabilityResult =
  | { status: 'ok'; available: number; variantId: string }
  | { status: 'rupture'; available: 0; message: string };

type EnregistrerVentePayload = Omit<Sale, 'id' | 'date'> & {
  id?: string;
  date?: string;
};

interface ZandoState {
  produits: Product[];
  ventes: Sale[];
  ajouterProduit: (produit: Product) => void;
  modifierProduit: (produit: Product) => void;
  supprimerProduit: (id: string) => void;
  enregistrerVente: (
    vente: EnregistrerVentePayload,
  ) => { ok: true } | { ok: false; message: string };
  checkAvailability: (productId: string, taille: ProductSize, couleur: string) => AvailabilityResult;
}

const normalizeProduct = (raw: any): Product => {
  const legacyVariant: ProductVariant | null =
    raw?.taille && typeof raw?.quantite === 'number'
      ? {
          id: `var-legacy-${raw.id}`,
          taille: raw.taille,
          couleur: 'Standard',
          quantite: raw.quantite,
        }
      : null;

  const variantes =
    Array.isArray(raw?.variantes) && raw.variantes.length > 0
      ? raw.variantes
          .map((v: any, index: number) => ({
            id: v?.id ?? `var-${raw.id}-${index}`,
            taille: v?.taille,
            couleur: String(v?.couleur ?? '').trim(),
            quantite: Number(v?.quantite ?? 0),
          }))
          .filter(
            (v: ProductVariant) =>
              ['S', 'M', 'L', 'XL', '2XL'].includes(v.taille) &&
              v.couleur &&
              !Number.isNaN(v.quantite),
          )
      : legacyVariant
      ? [legacyVariant]
      : [];

  return {
    id: String(raw?.id),
    nom: String(raw?.nom ?? ''),
    categorie: raw?.categorie === 'Femme' ? 'Femme' : 'Homme',
    variantes,
    barcode: raw?.barcode ? String(raw.barcode) : undefined,
    imageUrls: Array.isArray(raw?.imageUrls)
      ? raw.imageUrls.map((uri: unknown) => String(uri)).filter(Boolean)
      : raw?.imageUrl
      ? [String(raw.imageUrl)]
      : [],
    imageUrl: raw?.imageUrl,
  };
};

const normalizeSale = (raw: any): Sale | null => {
  if (!raw) return null;
  if (raw.productId && raw.variantId && typeof raw.quantiteVendue === 'number') {
    return {
      id: String(raw.id),
      productId: String(raw.productId),
      variantId: String(raw.variantId),
      quantiteVendue: raw.quantiteVendue,
      prix: Number(raw.prix ?? 0),
      date: String(raw.date ?? new Date().toISOString()),
    };
  }
  return null;
};

export const useZandoStore = create<ZandoState>()(
  persist(
    (set, get) => ({
      produits: [],
      ventes: [],
      ajouterProduit: (produit) =>
        set((state) => ({
          produits: [...state.produits, produit],
        })),
      modifierProduit: (produit) =>
        set((state) => ({
          produits: state.produits.map((p) => (p.id === produit.id ? produit : p)),
        })),
      supprimerProduit: (id) =>
        set((state) => ({
          produits: state.produits.filter((p) => p.id !== id),
          ventes: state.ventes.filter((v) => v.productId !== id),
        })),
      checkAvailability: (productId, taille, couleur) => {
        const produit = get().produits.find((p) => p.id === productId);
        if (!produit) {
          return { status: 'rupture', available: 0, message: 'Produit introuvable.' };
        }

        const variant = produit.variantes.find(
          (v) =>
            v.taille === taille && v.couleur.trim().toLowerCase() === couleur.trim().toLowerCase(),
        );
        if (!variant) {
          return { status: 'rupture', available: 0, message: 'Variante introuvable.' };
        }
        if (variant.quantite <= 0) {
          return { status: 'rupture', available: 0, message: 'Rupture de stock.' };
        }

        return { status: 'ok', available: variant.quantite, variantId: variant.id };
      },
      enregistrerVente: ({ id, date, ...vente }) => {
        const produit = get().produits.find((p) => p.id === vente.productId);
        if (!produit) return { ok: false, message: 'Produit introuvable.' };

        const variante = produit.variantes.find((v) => v.id === vente.variantId);
        if (!variante) return { ok: false, message: 'Variante introuvable.' };

        if (vente.quantiteVendue <= 0) {
          return { ok: false, message: 'La quantité vendue doit être supérieure à 0.' };
        }
        if (variante.quantite < vente.quantiteVendue) {
          return { ok: false, message: 'Stock insuffisant pour cette variante.' };
        }

        set((state) => {
          const venteId = id ?? `vente-${Date.now()}`;
          const venteDate = date ?? new Date().toISOString();
          const nouvelleVente: Sale = { id: venteId, date: venteDate, ...vente };

          const produitsMaj = state.produits.map((p) =>
            p.id === vente.productId
              ? {
                  ...p,
                  variantes: p.variantes.map((v) =>
                    v.id === vente.variantId
                      ? { ...v, quantite: Math.max(0, v.quantite - vente.quantiteVendue) }
                      : v,
                  ),
                }
              : p,
          );

          return {
            produits: produitsMaj,
            ventes: [...state.ventes, nouvelleVente],
          };
        });

        return { ok: true };
      },
    }),
    {
      name: 'zandostock',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        produits: state.produits,
        ventes: state.ventes,
      }),
      merge: (persistedState, currentState) => {
        const typedPersisted = persistedState as Partial<ZandoState> | undefined;
        const produits = Array.isArray(typedPersisted?.produits)
          ? typedPersisted.produits.map(normalizeProduct)
          : currentState.produits;
        const ventes = Array.isArray(typedPersisted?.ventes)
          ? typedPersisted.ventes
              .map(normalizeSale)
              .filter((sale): sale is Sale => Boolean(sale))
          : currentState.ventes;

        return {
          ...currentState,
          ...typedPersisted,
          produits,
          ventes,
        };
      },
    },
  ),
);

