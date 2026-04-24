import { ProductCategory } from '../models/Product';

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

export const generateProductImageUrl = (productName: string, category: ProductCategory) => {
  const cleanName = productName.trim().toLowerCase();
  const prompt = `studio product photo of ${cleanName}, ${category} clothing item, plain white background, ecommerce catalog`;
  const seed = hashString(`${cleanName}-${category}`);
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=512&height=512&seed=${seed}&nologo=true&enhance=true`;
};

