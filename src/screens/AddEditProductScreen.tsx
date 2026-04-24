import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useZandoStore } from '../store/useStore';
import { colors, radii, spacing } from '../styles/theme';
import { Product, ProductCategory, ProductSize, ProductVariant } from '../models/Product';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { persistImageUriAsync } from '../utils/persistImage';

type Props = NativeStackScreenProps<RootStackParamList, 'AddEditProduct'>;

const categories: ProductCategory[] = ['Homme', 'Femme'];
const sizes: ProductSize[] = ['S', 'M', 'L', 'XL', '2XL'];
const initQuantities = () =>
  sizes.reduce(
    (acc, size) => {
      acc[size] = '';
      return acc;
    },
    {} as Record<ProductSize, string>,
  );

type ColorVariantBlock = {
  id: string;
  couleur: string;
  quantites: Record<ProductSize, string>;
};

export const AddEditProductScreen: React.FC<Props> = ({ route, navigation }) => {
  const { productId } = route.params || {};
  const produits = useZandoStore((s) => s.produits);
  const ajouterProduit = useZandoStore((s) => s.ajouterProduit);
  const modifierProduit = useZandoStore((s) => s.modifierProduit);

  const existing = useMemo(
    () => produits.find((p) => p.id === productId),
    [produits, productId],
  );

  const [nom, setNom] = useState(existing?.nom ?? '');
  const [categorie, setCategorie] = useState<ProductCategory>(existing?.categorie ?? 'Homme');
  const [imageUrls, setImageUrls] = useState<string[]>(
    existing?.imageUrls?.length ? existing.imageUrls : existing?.imageUrl ? [existing.imageUrl] : [],
  );
  const [barcode, setBarcode] = useState(existing?.barcode ?? '');
  const [isScannerVisible, setScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [isPickingImage, setPickingImage] = useState(false);
  const [isSaving, setSaving] = useState(false);

  useEffect(() => {
    if (!isScannerVisible) return;

    (async () => {
      const result = await requestPermission();
      setHasPermission(Boolean(result.granted));
    })();
    setScanned(false);
  }, [isScannerVisible, requestPermission]);
  const existingVariantByKey = useMemo(() => {
    const map = new Map<string, string>();
    (existing?.variantes ?? []).forEach((variant) => {
      map.set(`${variant.couleur.toLowerCase()}|${variant.taille}`, variant.id);
    });
    return map;
  }, [existing?.variantes]);

  const [colorBlocks, setColorBlocks] = useState<ColorVariantBlock[]>(() => {
    if (!existing?.variantes?.length) {
      return [{ id: `color-${Date.now()}`, couleur: '', quantites: initQuantities() }];
    }

    const grouped = new Map<string, ColorVariantBlock>();
    existing.variantes.forEach((variant) => {
      const key = variant.couleur.trim().toLowerCase();
      if (!grouped.has(key)) {
        grouped.set(key, {
          id: `color-${variant.id}`,
          couleur: variant.couleur,
          quantites: initQuantities(),
        });
      }
      const block = grouped.get(key)!;
      block.quantites[variant.taille] = String(variant.quantite);
    });

    return Array.from(grouped.values());
  });

  const addColorBlock = () => {
    setColorBlocks((prev) => [
      ...prev,
      { id: `color-${Date.now()}-${prev.length}`, couleur: '', quantites: initQuantities() },
    ]);
  };

  const removeColorBlock = (blockId: string) => {
    setColorBlocks((prev) => (prev.length === 1 ? prev : prev.filter((b) => b.id !== blockId)));
  };

  const updateColor = (blockId: string, couleur: string) => {
    setColorBlocks((prev) => prev.map((b) => (b.id === blockId ? { ...b, couleur } : b)));
  };

  const updateSizeQuantity = (blockId: string, size: ProductSize, value: string) => {
    setColorBlocks((prev) =>
      prev.map((b) =>
        b.id === blockId
          ? { ...b, quantites: { ...b.quantites, [size]: value.replace(',', '.') } }
          : b,
      ),
    );
  };

  const pickFromGallery = async () => {
    setPickingImage(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission refusée', 'Autorisez l’accès galerie pour sélectionner des images.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsMultipleSelection: true,
        quality: 0.8,
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
      });
      if (result.canceled) return;
      const newUris = result.assets.map((a) => a.uri);
      setImageUrls((prev) => [...prev, ...newUris]);
    } finally {
      setPickingImage(false);
    }
  };

  const takePhoto = async () => {
    setPickingImage(true);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission refusée', 'Autorisez la caméra pour prendre des photos.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
      });
      if (result.canceled) return;
      setImageUrls((prev) => [...prev, result.assets[0].uri]);
    } finally {
      setPickingImage(false);
    }
  };

  const onSave = async () => {
    if (!nom.trim()) {
      Alert.alert('Champs manquants', 'Le nom du produit est obligatoire.');
      return;
    }

    if (imageUrls.length === 0) {
      Alert.alert('Image manquante', 'Ajoutez une photo (caméra ou galerie) pour ce produit.');
      return;
    }

    if (colorBlocks.some((b) => !b.couleur.trim())) {
      Alert.alert('Valeurs invalides', 'Chaque bloc doit avoir une couleur.');
      return;
    }

    const colorSet = new Set<string>();
    for (const block of colorBlocks) {
      const colorKey = block.couleur.trim().toLowerCase();
      if (colorSet.has(colorKey)) {
        Alert.alert('Doublon détecté', 'Une couleur ne peut apparaître qu’une seule fois.');
        return;
      }
      colorSet.add(colorKey);
    }

    const parsedVariants: ProductVariant[] = [];
    for (const block of colorBlocks) {
      for (const size of sizes) {
        const raw = block.quantites[size];
        const qty = raw === '' ? 0 : Number(raw);
        if (Number.isNaN(qty) || qty < 0) {
          Alert.alert('Valeurs invalides', 'Toutes les quantités doivent être des nombres >= 0.');
          return;
        }
        const key = `${block.couleur.trim().toLowerCase()}|${size}`;
        parsedVariants.push({
          id: existingVariantByKey.get(key) ?? `var-${Date.now()}-${block.id}-${size}`,
          taille: size,
          couleur: block.couleur.trim(),
          quantite: qty,
        });
      }
    }

    if (parsedVariants.every((v) => v.quantite === 0)) {
      Alert.alert('Valeurs invalides', 'Au moins une taille doit avoir une quantité supérieure à 0.');
      return;
    }

    setSaving(true);
    try {
      const persisted = await Promise.all(imageUrls.map((uri) => persistImageUriAsync(uri)));

      const produit: Product = {
        id: existing?.id ?? `prod-${Date.now()}`,
        nom: nom.trim(),
        categorie,
        variantes: parsedVariants,
        barcode: barcode.trim() || undefined,
        imageUrls: persisted,
        imageUrl: persisted[0],
      };

      if (existing) {
        modifierProduit(produit);
      } else {
        ajouterProduit(produit);
      }

      Alert.alert('Succès', `Produit ${existing ? 'mis à jour' : 'ajouté'} avec succès.`);
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Erreur', String(e?.message ?? e ?? 'Impossible de sauvegarder l’image.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {isScannerVisible ? (
        hasPermission === null ? (
          <View style={styles.scannerContainer}>
            <Text style={styles.scannerTitle}>Activation de la caméra...</Text>
            <ActivityIndicator size="large" color="white" />
          </View>
        ) : hasPermission === false ? (
          <View style={styles.scannerContainer}>
            <Text style={styles.scannerTitle}>Permission caméra refusée</Text>
            <Text style={styles.scannerSubtitle}>
              Autorisez l’accès à la caméra dans les paramètres de l’appareil.
            </Text>
            <TouchableOpacity style={styles.outlineAction} onPress={() => setScannerVisible(false)}>
              <Text style={styles.outlineActionText}>Retour</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.scannerContainer}>
            <Text style={styles.scannerTitle}>Scanner un code-barres / QR</Text>
            <CameraView
              onBarcodeScanned={({ data }) => {
                if (scanned) return;
                setScanned(true);
                setBarcode(data);
                setScannerVisible(false);
                Alert.alert('Code capturé', `Code: ${data}`);
              }}
              style={styles.scanner}
            />
            <TouchableOpacity style={styles.outlineAction} onPress={() => setScannerVisible(false)}>
              <Text style={styles.outlineActionText}>Fermer le scan</Text>
            </TouchableOpacity>
          </View>
        )
      ) : (
        <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{existing ? 'Modifier le produit' : 'Nouveau produit'}</Text>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Nom</Text>
          <TextInput
            value={nom}
            onChangeText={setNom}
            placeholder="Ex: Chemise homme coton"
            placeholderTextColor={colors.textSecondary}
            style={styles.input}
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Catégorie</Text>
          <View style={styles.chipsRow}>
            {categories.map((c) => {
              const active = c === categorie;
              return (
                <TouchableOpacity
                  key={c}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategorie(c)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Code produit (QR / code-barres)</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={barcode}
              onChangeText={setBarcode}
              placeholder="Code unique du produit"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { flex: 1 }]}
            />
            <TouchableOpacity style={styles.scanMiniButton} onPress={() => setScannerVisible(true)}>
              <Ionicons name="scan-outline" size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.imageActions}>
          <TouchableOpacity style={styles.mediaButton} onPress={takePhoto}>
            <Ionicons name="camera-outline" size={16} color="white" />
            <Text style={styles.mediaButtonText}>Caméra</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.mediaButton} onPress={pickFromGallery}>
            <Ionicons name="images-outline" size={16} color="white" />
            <Text style={styles.mediaButtonText}>Galerie</Text>
          </TouchableOpacity>
        </View>
        {(isPickingImage || isSaving) && (
          <ActivityIndicator color={colors.primary} style={{ marginBottom: spacing(1) }} />
        )}
        {imageUrls.length > 0 && (
          <FlatList
            horizontal
            data={imageUrls}
            keyExtractor={(item, idx) => `${item}-${idx}`}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.imageList}
            renderItem={({ item, index }) => (
              <View style={styles.imageItem}>
                <Image source={{ uri: item }} style={styles.previewImage} />
                <TouchableOpacity
                  style={styles.removeImageBtn}
                  onPress={() => setImageUrls((prev) => prev.filter((_, i) => i !== index))}
                >
                  <Ionicons name="close" size={14} color="white" />
                </TouchableOpacity>
              </View>
            )}
          />
        )}
        <Text style={styles.sectionTitle}>Stock par couleur et tailles</Text>
        {colorBlocks.map((block, idx) => (
          <View key={block.id} style={styles.variantCard}>
            <View style={styles.variantHeader}>
              <Text style={styles.variantTitle}>Bloc couleur {idx + 1}</Text>
              <TouchableOpacity onPress={() => removeColorBlock(block.id)}>
                <Text style={styles.removeText}>Supprimer</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Couleur</Text>
              <TextInput
                value={block.couleur}
                onChangeText={(value) => updateColor(block.id, value)}
                placeholder="Ex: Rouge"
                placeholderTextColor={colors.textSecondary}
                style={styles.input}
              />
            </View>
            <Text style={styles.label}>Quantités par taille</Text>
            <View style={styles.sizeGrid}>
              {sizes.map((size) => (
                <View key={`${block.id}-${size}`} style={styles.sizeCell}>
                  <Text style={styles.sizeCellLabel}>{size}</Text>
                  <TextInput
                    value={block.quantites[size]}
                    onChangeText={(value) => updateSizeQuantity(block.id, size, value)}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.textSecondary}
                    style={styles.sizeInput}
                  />
                </View>
              ))}
            </View>
          </View>
        ))}
        <TouchableOpacity style={styles.outlineAction} onPress={addColorBlock}>
          <Text style={styles.outlineActionText}>Ajouter une autre couleur</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Résumé du stock</Text>
        <FlatList
          data={colorBlocks}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <View style={styles.summaryRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryText}>{item.couleur || 'Couleur...'}</Text>
                <Text style={styles.summarySizes}>
                  {sizes.map((size) => `${size}:${item.quantites[size] || 0}`).join('  ')}
                </Text>
              </View>
              <Text style={styles.summaryQty}>
                {sizes.reduce((sum, size) => sum + Number(item.quantites[size] || 0), 0)}
              </Text>
            </View>
          )}
        />

        <TouchableOpacity style={styles.saveButton} onPress={onSave} disabled={isSaving}>
          <Text style={styles.saveText}>Enregistrer</Text>
        </TouchableOpacity>
      </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing(2),
    paddingTop: spacing(3),
    paddingBottom: spacing(5),
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: spacing(3),
  },
  formGroup: {
    marginBottom: spacing(2),
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing(1.5),
  },
  variantCard: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing(1.5),
    marginBottom: spacing(1.5),
  },
  variantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing(1),
  },
  variantTitle: {
    fontWeight: '600',
    color: colors.textPrimary,
  },
  removeText: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 12,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing(1),
  },
  input: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    paddingHorizontal: spacing(2),
    paddingVertical: spacing(1.5),
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 15,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1),
  },
  scanMiniButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageActions: {
    flexDirection: 'row',
    gap: spacing(1),
    marginBottom: spacing(1.5),
  },
  mediaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(0.5),
    backgroundColor: colors.primary,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(1),
    borderRadius: 10,
  },
  mediaButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
  imageList: {
    paddingBottom: spacing(1.5),
  },
  imageItem: {
    marginRight: spacing(1),
    position: 'relative',
  },
  previewImage: {
    width: 86,
    height: 86,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
  },
  removeImageBtn: {
    position: 'absolute',
    right: 4,
    top: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(1) },
  chip: {
    paddingHorizontal: spacing(2),
    paddingVertical: spacing(0.75),
    borderRadius: radii.pill,
    backgroundColor: '#E4E6EB',
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textSecondary },
  chipTextActive: { color: 'white', fontWeight: '600' },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.card,
    paddingVertical: spacing(1.75),
    alignItems: 'center',
    marginTop: spacing(2),
  },
  saveText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  outlineAction: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: spacing(1.5),
    alignItems: 'center',
    marginBottom: spacing(2),
    backgroundColor: '#EEF5FF',
  },
  outlineActionText: {
    color: colors.primary,
    fontWeight: '600',
  },
  sizeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing(0.5),
    gap: spacing(1),
  },
  sizeCell: {
    width: '31%',
    minWidth: 96,
  },
  sizeCellLabel: {
    fontSize: 12,
    marginBottom: spacing(0.5),
    color: colors.textSecondary,
    fontWeight: '600',
  },
  sizeInput: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(1),
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 14,
  },
  summaryRow: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(1),
    marginBottom: spacing(1),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryText: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  summarySizes: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing(0.5),
  },
  summaryQty: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  scannerContainer: {
    flex: 1,
    padding: spacing(2),
    backgroundColor: '#111827',
  },
  scannerTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing(1.5),
    textAlign: 'center',
  },
  scannerSubtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing(1.5),
    lineHeight: 20,
  },
  scanner: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: spacing(1.5),
  },
});

