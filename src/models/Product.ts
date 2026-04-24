export type ProductCategory = 'Homme' | 'Femme';

export type ProductSize = 'S' | 'M' | 'L' | 'XL' | '2XL';

export interface ProductVariant {
  id: string;
  taille: ProductSize;
  couleur: string;
  quantite: number;
}

export interface Product {
  id: string;
  nom: string;
  categorie: ProductCategory;
  variantes: ProductVariant[];
  barcode?: string;
  imageUrls?: string[];
  imageUrl?: string;
}

