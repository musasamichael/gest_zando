import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, FlatList, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useZandoStore } from '../store/useStore';
import { colors, radii, spacing } from '../styles/theme';
import { ProductSize } from '../models/Product';
import { ProductImage } from '../components/ProductImage';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductDetails'>;

export const ProductDetailsScreen: React.FC<Props> = ({ route, navigation }) => {
  const sizes: ProductSize[] = ['S', 'M', 'L', 'XL', '2XL'];
  const { productId } = route.params;
  const produits = useZandoStore((s) => s.produits);
  const supprimerProduit = useZandoStore((s) => s.supprimerProduit);

  const produit = produits.find((p) => p.id === productId);

  if (!produit) {
    return (
      <View style={styles.container}>
        <Text>Produit introuvable.</Text>
      </View>
    );
  }

  const totalStock = produit.variantes.reduce((sum, v) => sum + v.quantite, 0);
  const rows = Array.from(
    produit.variantes.reduce((acc, variant) => {
      const key = variant.couleur.trim().toLowerCase();
      if (!acc.has(key)) {
        acc.set(key, {
          couleur: variant.couleur,
          quantities: {
            S: 0,
            M: 0,
            L: 0,
            XL: 0,
            '2XL': 0,
          } as Record<ProductSize, number>,
          total: 0,
        });
      }
      const group = acc.get(key)!;
      group.quantities[variant.taille] = variant.quantite;
      group.total += variant.quantite;
      return acc;
    }, new Map<string, { couleur: string; quantities: Record<ProductSize, number>; total: number }>()),
  )
    .map(([, value]) => value)
    .sort((a, b) => a.couleur.localeCompare(b.couleur));

  const onDelete = () => {
    Alert.alert(
      'Supprimer',
      'Voulez-vous vraiment supprimer ce produit ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            supprimerProduit(produit.id);
            navigation.goBack();
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <ProductImage
          uri={produit.imageUrls?.[0] || produit.imageUrl}
          style={styles.heroImage}
          containerStyle={styles.heroImage}
          iconSize={26}
        />
        <Text style={styles.title}>{produit.nom}</Text>
        <View style={styles.badgesRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{produit.categorie}</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{produit.variantes.length} variantes</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Stock total</Text>
          <Text style={styles.stockValue}>{totalStock}</Text>
        </View>
      </View>
      <View style={styles.tableCard}>
        <Text style={styles.tableTitle}>Détail précis du stock</Text>
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeadCell, styles.colorCell]}>Couleur</Text>
          {sizes.map((size) => (
            <Text key={size} style={styles.tableHeadCell}>
              {size}
            </Text>
          ))}
          <Text style={styles.tableHeadCell}>Total</Text>
          <Text style={[styles.tableHeadCell, styles.statusCell]}>Statut</Text>
        </View>
        <FlatList
          data={rows}
          keyExtractor={(item) => item.couleur}
          scrollEnabled={false}
          contentContainerStyle={styles.table}
          renderItem={({ item }) => {
            const rowStatusColor =
              item.total === 0 ? colors.danger : item.total < 5 ? '#F59E0B' : colors.success;
            const rowStatusLabel =
              item.total === 0 ? 'Rupture' : item.total < 5 ? 'Stock faible' : 'Disponible';
            return (
              <View style={styles.tableRow}>
                <Text style={[styles.tableCell, styles.colorCell]}>{item.couleur}</Text>
                {sizes.map((size) => {
                  const qty = item.quantities[size];
                  const qtyColor = qty === 0 ? colors.danger : qty < 5 ? '#F59E0B' : colors.success;
                  return (
                    <Text key={`${item.couleur}-${size}`} style={[styles.tableCell, { color: qtyColor }]}>
                      {qty}
                    </Text>
                  );
                })}
                <Text style={[styles.tableCell, { color: rowStatusColor, fontWeight: '700' }]}>
                  {item.total}
                </Text>
                <Text style={[styles.tableCell, styles.statusCell, { color: rowStatusColor }]}>
                  {rowStatusLabel}
                </Text>
              </View>
            );
          }}
        />
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.button, styles.editButton]}
          onPress={() => navigation.navigate('AddEditProduct', { productId: produit.id })}
        >
          <Text style={styles.editText}>Modifier</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.deleteButton]} onPress={onDelete}>
          <Text style={styles.deleteText}>Supprimer</Text>
        </TouchableOpacity>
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
    paddingTop: spacing(3),
    paddingBottom: spacing(5),
  },
  heroCard: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    padding: spacing(2),
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing(2),
  },
  heroImage: {
    width: '100%',
    height: 180,
    borderRadius: radii.card,
    backgroundColor: '#E5E7EB',
    marginBottom: spacing(1.5),
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: spacing(2),
  },
  badgesRow: {
    flexDirection: 'row',
    gap: spacing(1),
    marginBottom: spacing(3),
  },
  badge: {
    paddingHorizontal: spacing(2),
    paddingVertical: spacing(0.75),
    borderRadius: radii.pill,
    backgroundColor: '#E4E6EB',
  },
  badgeText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing(1),
  },
  label: {
    color: colors.textSecondary,
  },
  stockValue: {
    fontWeight: '600',
    color: colors.primary,
    fontSize: 16,
  },
  tableCard: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing(1.5),
  },
  tableTitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing(1),
    fontWeight: '600',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF0F9',
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomWidth: 0,
    paddingVertical: spacing(1),
    paddingHorizontal: spacing(1.25),
  },
  tableHeadCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  table: {
    borderBottomLeftRadius: radii.card,
    borderBottomRightRadius: radii.card,
    borderWidth: 0,
    borderColor: colors.border,
    paddingHorizontal: spacing(0.5),
    paddingVertical: spacing(0.5),
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
    paddingVertical: spacing(1),
    paddingHorizontal: spacing(0.75),
  },
  tableCell: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
    textAlign: 'center',
  },
  colorCell: {
    flex: 1.2,
    textAlign: 'left',
    paddingLeft: spacing(0.5),
    fontWeight: '600',
  },
  statusCell: {
    flex: 1.2,
    fontWeight: '600',
    textAlign: 'right',
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: spacing(2),
    columnGap: spacing(2),
  },
  button: {
    flex: 1,
    borderRadius: radii.card,
    paddingVertical: spacing(1.5),
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: colors.primary,
  },
  deleteButton: {
    backgroundColor: colors.danger,
  },
  editText: {
    color: 'white',
    fontWeight: '600',
  },
  deleteText: {
    color: 'white',
    fontWeight: '600',
  },
});

