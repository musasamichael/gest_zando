import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Image } from 'react-native';
import { useZandoStore } from '../store/useStore';
import { colors, radii, spacing } from '../styles/theme';
import { ScreenHeader } from '../components/ScreenHeader';
import { ProductImage } from '../components/ProductImage';

export const RestockScreen: React.FC = () => {
  const produits = useZandoStore((s) => s.produits);

  const data = useMemo(
    () =>
      produits.flatMap((p) =>
        p.variantes
          .filter((v) => v.quantite < 5)
          .map((v) => ({
            id: `${p.id}-${v.id}`,
            nom: p.nom,
            categorie: p.categorie,
            image: p.imageUrls?.[0] || p.imageUrl || '',
            couleur: v.couleur,
            taille: v.taille,
            quantite: v.quantite,
          })),
      ),
    [produits],
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: spacing(4) }}
        ListHeaderComponent={
          <>
            <ScreenHeader
              title="Ravitaillement"
              subtitle={`${data.length} variante${data.length > 1 ? 's' : ''} à ravitailler`}
            />
            <View style={styles.summaryCard}>
              <View>
                <Text style={styles.summaryValue}>{data.length}</Text>
                <Text style={styles.summaryLabel}>Variantes à ravitailler</Text>
              </View>
              <Text style={styles.summaryHint}>Priorité aux ruptures</Text>
            </View>
          </>
        }
        renderItem={({ item }) => {
          const danger = item.quantite === 0;
          return (
            <View style={[styles.card, danger ? styles.cardDanger : styles.cardWarning]}>
              <ProductImage
                uri={item.image}
                style={styles.image}
                containerStyle={styles.image}
                iconSize={18}
              />
              <View>
                <Text style={styles.name}>{item.nom}</Text>
                <Text style={styles.meta}>
                  {item.categorie} • Couleur: {item.couleur} • Taille: {item.taille}
                </Text>
              </View>
              <View style={styles.right}>
                <Text style={[styles.qty, danger ? styles.qtyDanger : styles.qtyWarning]}>
                  {item.quantite}
                </Text>
                <Text style={[styles.badge, danger ? styles.badgeDanger : styles.badgeWarning]}>
                  {danger ? 'Rupture' : 'Stock faible'}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>Aucun produit à ravitailler.</Text>}
      />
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
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
    padding: spacing(1.5),
    marginBottom: spacing(1.2),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  summaryCard: {
    backgroundColor: '#EEF5FF',
    borderColor: '#CFE0FF',
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing(1.5),
    marginBottom: spacing(1.5),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
  },
  summaryLabel: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  summaryHint: {
    color: '#1E3A8A',
    fontWeight: '600',
    fontSize: 12,
  },
  image: {
    width: 58,
    height: 58,
    borderRadius: 10,
    marginRight: spacing(1),
    backgroundColor: '#E5E7EB',
  },
  cardWarning: {
    borderColor: '#F59E0B',
  },
  cardDanger: {
    borderColor: colors.danger,
  },
  name: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    marginTop: spacing(0.4),
    color: colors.textSecondary,
    fontSize: 12,
  },
  right: {
    alignItems: 'flex-end',
  },
  qty: {
    fontSize: 20,
    fontWeight: '700',
  },
  qtyWarning: {
    color: '#B45309',
  },
  qtyDanger: {
    color: colors.danger,
  },
  badge: {
    marginTop: spacing(0.5),
    fontSize: 11,
    fontWeight: '700',
    borderRadius: 999,
    paddingHorizontal: spacing(1),
    paddingVertical: spacing(0.35),
    overflow: 'hidden',
  },
  badgeWarning: {
    color: '#92400E',
    backgroundColor: '#FEF3C7',
  },
  badgeDanger: {
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
  },
  empty: {
    marginTop: spacing(3),
    textAlign: 'center',
    color: colors.textSecondary,
  },
});

