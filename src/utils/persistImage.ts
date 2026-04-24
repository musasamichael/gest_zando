import * as FileSystem from 'expo-file-system';

const getBaseDir = () => FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? null;

const ensureImagesDir = async () => {
  const baseDir = getBaseDir();
  if (!baseDir) return null;
  const imagesDir = `${baseDir}product-images/`;
  const info = await FileSystem.getInfoAsync(imagesDir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(imagesDir, { intermediates: true });
  }
  return imagesDir;
};

const extFromUri = (uri: string) => {
  const clean = uri.split('?')[0];
  const match = clean.match(/\.([a-zA-Z0-9]+)$/);
  return match?.[1]?.toLowerCase() ?? 'jpg';
};

export async function persistImageUriAsync(sourceUri: string) {
  const imagesDir = await ensureImagesDir();
  // Si aucun dossier interne n’est disponible (cas rare), on garde l’URI d’origine.
  // Objectif: ne jamais bloquer l’enregistrement du produit.
  if (!imagesDir) {
    // Sur certains appareils (ou environnements), documentDirectory/cacheDirectory peuvent être null.
    // Pour les photos prises (souvent temporaires), on les sauvegarde alors dans la galerie afin
    // d’avoir une URI persistante et lisible partout dans l’app.
    try {
      // Import optionnel: si expo-media-library n’est pas installé, on ne casse pas le build.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const MediaLibrary = require('expo-media-library') as typeof import('expo-media-library');
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (!perm.granted) return sourceUri;
      const asset = await MediaLibrary.createAssetAsync(sourceUri);
      return asset?.uri || sourceUri;
    } catch {
      return sourceUri;
    }
  }

  const ext = extFromUri(sourceUri);
  const filename = `img-${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
  const destUri = `${imagesDir}${filename}`;

  try {
    await FileSystem.copyAsync({ from: sourceUri, to: destUri });
    return destUri;
  } catch {
    // Fallback: certains content:// Android peuvent échouer sur copyAsync
    try {
      const base64 = await FileSystem.readAsStringAsync(sourceUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await FileSystem.writeAsStringAsync(destUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return destUri;
    } catch {
      // En dernier recours, conserver l’URI source.
      return sourceUri;
    }
  }
}

