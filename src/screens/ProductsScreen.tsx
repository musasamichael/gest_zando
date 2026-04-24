import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useZandoStore } from '../store/useStore';
import { colors, spacing, radii } from '../styles/theme';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ScreenHeader } from '../components/ScreenHeader';
import { ProductImage } from '../components/ProductImage';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const categories = ['Tous', 'Homme', 'Femme'] as const;

type CategoryFilter = (typeof categories)[number];
type SortOption = 'A-Z' | 'Stock faible' | 'Plus vendu';

const getTotalStock = (variants: Array<{ quantite: number }>) =>
  variants.reduce((sum, v) => sum + v.quantite, 0);

const getLowVariantsCount = (variants: Array<{ quantite: number }>) =>
  variants.filter((v) => v.quantite < 5).length;

const buildStockStatus = (variants: Array<{ quantite: number }>) => {
  const total = getTotalStock(variants);
  if (total === 0) return { label: 'Rupture', color: colors.danger };
  const low = getLowVariantsCount(variants);
  if (low > 0) return { label: 'Stock faible', color: '#F59E0B' };
  return { label: 'Disponible', color: colors.success };
};

export const ProductsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const produits = useZandoStore((s) => s.produits);
  const ventes = useZandoStore((s) => s.ventes);
  const [query, setQuery] = useState('');
  const [filtreCategorie, setFiltreCategorie] = useState<CategoryFilter>('Tous');
  const [filtreCouleur, setFiltreCouleur] = useState<string>('Toutes');
  const [tri, setTri] = useState<SortOption>('A-Z');
  const [isScannerVisible, setScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!isScannerVisible) return;

    (async () => {
      const result = await requestPermission();
      setHasPermission(Boolean(result.granted));
    })();
    setScanned(false);
  }, [isScannerVisible, requestPermission]);

  const ventesParProduit = useMemo(() => {
    const map: Record<string, number> = {};
    ventes.forEach((v) => {
      map[v.productId] = (map[v.productId] || 0) + v.quantiteVendue;
    });
    return map;
  }, [ventes]);

  const couleurs = useMemo(() => {
    const set = new Set<string>();
    produits.forEach((p) => p.variantes.forEach((v) => set.add(v.couleur)));
    return ['Toutes', ...Array.from(set).sort()];
  }, [produits]);

  const dataFiltre = useMemo(
    () => {
      const filtered = produits.filter((p) => {
        const matchQuery = p.nom.toLowerCase().includes(query.toLowerCase());
        const matchCat = filtreCategorie === 'Tous' ? true : p.categorie === filtreCategorie;
        const matchColor =
          filtreCouleur === 'Toutes'
            ? true
            : p.variantes.some((v) => v.couleur.toLowerCase() === filtreCouleur.toLowerCase());
        return matchQuery && matchCat && matchColor;
      });

      if (tri === 'Stock faible') {
        return filtered.sort((a, b) => {
          const lowA = a.variantes.filter((v) => v.quantite < 5).length;
          const lowB = b.variantes.filter((v) => v.quantite < 5).length;
          return lowB - lowA;
        });
      }
      if (tri === 'Plus vendu') {
        return filtered.sort((a, b) => (ventesParProduit[b.id] || 0) - (ventesParProduit[a.id] || 0));
      }
      return filtered.sort((a, b) => a.nom.localeCompare(b.nom));
    },
    [produits, query, filtreCategorie, filtreCouleur, tri, ventesParProduit],
  );

  if (isScannerVisible) {
    if (hasPermission === null) {
      return (
        <View style={styles.scannerContainer}>
          <Text style={styles.scannerTitle}>Activation de la caméra...</Text>
          <ActivityIndicator size="large" color="white" />
        </View>
      );
    }

    if (hasPermission === false) {
      return (
        <View style={styles.scannerContainer}>
          <Text style={styles.scannerTitle}>Permission caméra refusée</Text>
          <Text style={styles.scannerSubtitle}>
            Autorisez l’accès à la caméra dans les paramètres de l’appareil.
          </Text>
          <TouchableOpacity style={styles.scanButton} onPress={() => setScannerVisible(false)}>
            <Text style={styles.scanButtonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.scannerContainer}>
        <Text style={styles.scannerTitle}>Scanner un produit</Text>
        <CameraView
          style={styles.scanner}
          onBarcodeScanned={({ data }) => {
            if (scanned) return;
            setScanned(true);
            const found = produits.find((p) => p.barcode === data);
            setScannerVisible(false);
            if (!found) {
              Alert.alert('Produit non trouvé', `Aucun produit associé au code: ${data}`);
              return;
            }
            navigation.navigate('ProductDetails', { productId: found.id });
          }}
        />
        <TouchableOpacity style={styles.scanButton} onPress={() => setScannerVisible(false)}>
          <Text style={styles.scanButtonText}>Fermer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Produits"
        subtitle={`${produits.length} article${produits.length > 1 ? 's' : ''} • ${
          dataFiltre.length
        } affiché${dataFiltre.length > 1 ? 's' : ''}`}
        right={
          <TouchableOpacity style={styles.iconButton} onPress={() => setScannerVisible(true)}>
            <Ionicons name="scan-outline" size={18} color={colors.primary} />
          </TouchableOpacity>
        }
      />

      <View style={styles.searchCard}>
        <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un produit..."
          placeholderTextColor={colors.textSecondary}
          value={query}
          onChangeText={setQuery}
        />
        {query.trim().length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')} style={styles.clearButton}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.filtersContainer} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Catégorie</Text>
            {categories.map((cat) => {
              const active = filtreCategorie === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setFiltreCategorie(cat)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Couleur</Text>
            {couleurs.map((colorLabel) => {
              const active = filtreCouleur === colorLabel;
              return (
                <TouchableOpacity
                  key={colorLabel}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setFiltreCouleur(colorLabel)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {colorLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Tri</Text>
            {(['A-Z', 'Stock faible', 'Plus vendu'] as const).map((option) => {
              const active = tri === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.chip, active && styles.sortChip]}
                  onPress={() => setTri(option)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{option}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </ScrollView>

      <FlatList
        data={dataFiltre}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: spacing(10), paddingTop: spacing(1) }}
        renderItem={({ item }) => {
          const totalStock = getTotalStock(item.variantes);
          const status = buildStockStatus(item.variantes);
          const lowVariants = getLowVariantsCount(item.variantes);
          return (
            <TouchableOpacity
              style={styles.itemCard}
              onPress={() => navigation.navigate('ProductDetails', { productId: item.id })}
            >
              <ProductImage
                uri={item.imageUrls?.[0] || item.imageUrl}
                style={styles.productImage}
                containerStyle={styles.productImage}
                iconSize={20}
              />
              <View style={styles.itemInfo}>
                <View style={styles.itemTopRow}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.nom}
                  </Text>
                  <View style={[styles.badge, { backgroundColor: '#EAF0F9' }]}>
                    <Text style={[styles.badgeText, { color: colors.primary }]}>{item.categorie}</Text>
                  </View>
                </View>

                <View style={styles.itemMetaRow}>
                  <View style={[styles.badge, { backgroundColor: 'rgba(0,0,0,0.06)' }]}>
                    <Text style={styles.badgeText}>{item.variantes.length} variantes</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: 'rgba(0,0,0,0.06)' }]}>
                    <Text style={styles.badgeText}>
                      {lowVariants > 0 ? `${lowVariants} faible` : 'OK'}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: 'rgba(0,0,0,0.06)' }]}>
                    <Text style={styles.badgeText}>{ventesParProduit[item.id] || 0} vendus</Text>
                  </View>
                </View>

                <View style={styles.itemBottomRow}>
                  <Text style={styles.stockValue}>
                    {totalStock} <Text style={styles.stockUnit}>en stock</Text>
                  </Text>
                  <View style={[styles.statusPill, { borderColor: status.color }]}>
                    <View style={[styles.statusDot, { backgroundColor: status.color }]} />
                    <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                  </View>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="cube-outline" size={28} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>Aucun produit</Text>
            <Text style={styles.emptyText}>Ajoutez votre premier article pour commencer.</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddEditProduct')}
        activeOpacity={0.9}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing(2),
    paddingTop: spacing(3),
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EAF0F9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: radii.card,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(1.2),
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing(2),
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing(1),
    paddingVertical: spacing(0.8),
    color: colors.textPrimary,
  },
  clearButton: {
    padding: spacing(0.5),
  },
  filtersContainer: {
    maxHeight: 140,
    marginBottom: spacing(1),
  },
  filterScroll: {
    marginBottom: spacing(1),
  },
  filterRow: {
    flexDirection: 'row',
    columnGap: spacing(0.8),
    alignItems: 'center',
    paddingBottom: spacing(1),
  },
  filterLabel: {
    marginRight: spacing(0.5),
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  chip: {
    paddingHorizontal: spacing(2),
    paddingVertical: spacing(0.9),
    borderRadius: radii.pill,
    backgroundColor: '#EEF0F3',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  sortChip: {
    backgroundColor: '#1D4ED8',
  },
  chipText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  itemCard: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    padding: spacing(1.5),
    marginBottom: spacing(1.5),
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    borderWidth: 1,
    borderColor: '#EEF0F3',
  },
  productImage: {
    width: 72,
    height: 72,
    borderRadius: 14,
    marginRight: spacing(1.25),
    backgroundColor: '#E5E7EB',
  },
  itemInfo: {
    flex: 1,
    marginRight: spacing(2),
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing(1),
    marginBottom: spacing(0.6),
  },
  itemName: {
    flex: 1,
    fontWeight: '700',
    fontSize: 15,
    color: colors.textPrimary,
  },
  itemMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing(0.6),
    marginBottom: spacing(0.9),
  },
  badge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing(1),
    paddingVertical: spacing(0.4),
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  itemBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockValue: {
    fontWeight: '700',
    color: colors.primary,
    fontSize: 14,
  },
  stockUnit: {
    fontWeight: '600',
    color: colors.textSecondary,
    fontSize: 12,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(0.6),
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: spacing(1),
    paddingVertical: spacing(0.45),
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing(3),
    marginTop: spacing(1),
    backgroundColor: 'white',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: '#EEF0F3',
  },
  emptyTitle: {
    marginTop: spacing(1),
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyText: {
    marginTop: spacing(0.6),
    textAlign: 'center',
    color: colors.textSecondary,
    lineHeight: 18,
  },
  fab: {
    position: 'absolute',
    right: spacing(3),
    bottom: spacing(10),
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  fabText: {
    color: 'white',
    fontSize: 28,
    marginTop: -2,
  },
  scannerContainer: {
    flex: 1,
    padding: spacing(2),
    backgroundColor: '#111827',
  },
  scannerTitle: {
    color: 'white',
    fontWeight: '700',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: spacing(1.5),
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
  },
  scanButton: {
    marginTop: spacing(1.5),
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: spacing(1.2),
    alignItems: 'center',
  },
  scanButtonText: {
    color: 'white',
    fontWeight: '600',
  },
});

