import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useZandoStore } from '../store/useStore';
import { colors, radii, spacing } from '../styles/theme';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useAuthStore } from '../store/useAuthStore';
import { ProductImage } from '../components/ProductImage';

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const produits = useZandoStore((s) => s.produits);
  const ventes = useZandoStore((s) => s.ventes);
  const logout = useAuthStore((s) => s.logout);
  const currentAccount = useAuthStore((s) => s.getCurrentAccount());

  const totalProduits = produits.length;
  const totalSalesAmount = ventes.reduce((sum, vente) => sum + vente.prix * vente.quantiteVendue, 0);
  const lowStockVariants = produits.flatMap((p) =>
    p.variantes
      .filter((v) => v.quantite < 5)
      .map((v) => ({
        productId: p.id,
        productName: p.nom,
        productCategory: p.categorie,
        productImageUrl: p.imageUrl,
        variantId: v.id,
        taille: v.taille,
        couleur: v.couleur,
        quantite: v.quantite,
      })),
  );

  const ventesParProduit: Record<string, number> = {};
  const totalMontantParProduit: Record<string, number> = {};
  ventes.forEach((v) => {
    ventesParProduit[v.productId] = (ventesParProduit[v.productId] || 0) + v.quantiteVendue;
    totalMontantParProduit[v.productId] =
      (totalMontantParProduit[v.productId] || 0) + v.prix * v.quantiteVendue;
  });
  const produitsTries = [...produits].sort(
    (a, b) => (ventesParProduit[b.id] || 0) - (ventesParProduit[a.id] || 0),
  );
  const plusVendus = produitsTries.slice(0, 8);

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Se déconnecter',
        style: 'destructive',
        onPress: () => {
          logout();
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            }),
          );
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>{currentAccount?.storeName || 'ZandoStock'}</Text>
        <TouchableOpacity style={styles.notificationButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <View style={[styles.kpiIconWrap, { backgroundColor: '#E8F1FF' }]}>
            <Ionicons name="cube-outline" size={18} color={colors.primary} />
          </View>
          <Text style={styles.kpiValue}>{totalProduits.toLocaleString()}</Text>
          <Text style={styles.kpiLabel}>Total Produits</Text>
        </View>
        <View style={styles.kpiCard}>
          <View style={[styles.kpiIconWrap, { backgroundColor: '#E9F8EF' }]}>
            <Ionicons name="trending-up-outline" size={18} color={colors.success} />
          </View>
          <Text style={styles.kpiValue}>${Math.round(totalSalesAmount).toLocaleString()}</Text>
          <Text style={styles.kpiLabel}>Total Ventes</Text>
        </View>
      </View>

      <View style={styles.alertSummaryCard}>
        <View>
          <Text style={styles.alertSummaryValue}>{lowStockVariants.length} articles</Text>
          <Text style={styles.alertSummaryLabel}>Alerte stock faible</Text>
        </View>
        <View style={styles.warningBadge}>
          <Ionicons name="warning-outline" size={20} color={colors.danger} />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
          <Text style={styles.sectionTitle}>Produits les plus vendus</Text>
        </View>
        <TouchableOpacity>
          <Text style={styles.sectionAction}>Voir tout</Text>
        </TouchableOpacity>
      </View>

      {plusVendus.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>Aucun produit pour le moment.</Text>
        </View>
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={plusVendus}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            return (
              <View style={styles.productCard}>
                <View style={styles.rankBadge}>
                  <Text style={styles.rankBadgeText}>Populaire</Text>
                </View>
                <ProductImage
                  uri={item.imageUrls?.[0] || item.imageUrl}
                  style={styles.productImage}
                  containerStyle={styles.productImage}
                  iconSize={20}
                />
              <View style={styles.productBody}>
                <Text numberOfLines={1} style={styles.productName}>
                  {item.nom}
                </Text>
                <Text style={styles.productPrice}>
                  {totalMontantParProduit[item.id]
                    ? `$${totalMontantParProduit[item.id].toFixed(2)}`
                    : `${item.variantes.reduce((sum, v) => sum + v.quantite, 0)} en stock`}
                </Text>
                <View style={styles.soldRow}>
                  <Ionicons name="receipt-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.soldText}>{ventesParProduit[item.id] || 0} vendus</Text>
                </View>
              </View>
            </View>
            );
          }}
        />
      )}

      <View style={[styles.sectionTitleRow, styles.stockSectionTitle]}>
        <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
        <Text style={styles.sectionTitle}>Alertes stock faible</Text>
      </View>
      <View style={styles.stockList}>
        {lowStockVariants.length === 0 ? (
          <Text style={styles.emptyText}>Aucune alerte de stock faible.</Text>
        ) : (
          lowStockVariants.slice(0, 6).map((item, index) => (
            <View
              key={item.variantId}
              style={[styles.stockItem, index > 0 && styles.stockItemSpacer]}
            >
              <View style={styles.stockAccent} />
              <ProductImage
                uri={item.productImageUrl}
                style={styles.stockImage}
                containerStyle={styles.stockImage}
                iconSize={18}
              />
              <View style={styles.stockInfo}>
                <Text numberOfLines={1} style={styles.stockName}>
                  {item.productName}
                </Text>
                <Text
                  style={[
                    styles.stockWarning,
                    { color: item.quantite === 0 ? colors.danger : '#F59E0B' },
                  ]}
                >
                  Taille {item.taille} • {item.couleur} : reste {item.quantite}
                </Text>
              </View>
              <TouchableOpacity style={styles.addButton}>
                <Text style={styles.addButtonText}>+ Ajouter</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  content: {
    paddingHorizontal: spacing(2),
    paddingTop: spacing(2.5),
    paddingBottom: spacing(12),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing(2),
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: colors.primary,
  },
  notificationButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EAF0F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing(1.5),
    marginBottom: spacing(2),
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.card,
    padding: spacing(2),
    borderWidth: 1,
    borderColor: '#EEF0F3',
  },
  kpiIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing(1.5),
  },
  kpiValue: {
    fontSize: 30,
    fontWeight: '700',
    color: '#111827',
  },
  kpiLabel: {
    fontSize: 18,
    color: '#6B7280',
  },
  alertSummaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: '#EEF0F3',
    padding: spacing(2),
    marginBottom: spacing(2),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertSummaryValue: {
    fontSize: 40,
    fontWeight: '700',
    color: '#111827',
  },
  alertSummaryLabel: {
    fontSize: 16,
    color: '#6B7280',
  },
  warningBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FDECF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing(1.5),
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(0.75),
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  productCard: {
    width: 190,
    borderRadius: radii.card,
    overflow: 'hidden',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#EEF0F3',
    marginRight: spacing(1.5),
    position: 'relative',
  },
  rankBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 2,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 999,
    paddingHorizontal: spacing(0.8),
    paddingVertical: spacing(0.35),
  },
  rankBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },
  productImage: {
    width: '100%',
    height: 160,
    backgroundColor: '#E5E7EB',
  },
  productBody: {
    padding: spacing(1.5),
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: spacing(0.75),
  },
  productPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing(0.75),
  },
  soldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(0.5),
  },
  soldText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  stockSectionTitle: {
    marginTop: spacing(3),
    marginBottom: spacing(1.5),
  },
  stockList: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.card,
    padding: spacing(1.5),
    borderWidth: 1,
    borderColor: '#EEF0F3',
  },
  stockItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    paddingVertical: spacing(1),
    paddingRight: spacing(1.25),
    overflow: 'hidden',
  },
  stockItemSpacer: {
    marginTop: spacing(1),
  },
  stockAccent: {
    width: 4,
    alignSelf: 'stretch',
    backgroundColor: colors.danger,
  },
  stockImage: {
    width: 52,
    height: 52,
    borderRadius: 10,
    marginHorizontal: spacing(1),
    backgroundColor: '#E5E7EB',
  },
  stockInfo: {
    flex: 1,
    marginRight: spacing(1),
  },
  stockName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  stockWarning: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '500',
  },
  addButton: {
    backgroundColor: '#E7EDF6',
    borderRadius: 10,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(1),
  },
  addButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyBox: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: '#EEF0F3',
    padding: spacing(2),
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
});

