import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
  FlatList,
  Pressable,
} from 'react-native';
import { useZandoStore } from '../store/useStore';
import { colors, radii, spacing } from '../styles/theme';
import { ProductSize } from '../models/Product';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../components/ScreenHeader';

export const SalesScreen: React.FC = () => {
  const produits = useZandoStore((s) => s.produits);
  const enregistrerVente = useZandoStore((s) => s.enregistrerVente);
  const checkAvailability = useZandoStore((s) => s.checkAvailability);

  const [produitId, setProduitId] = useState<string | undefined>();
  const [taille, setTaille] = useState<ProductSize | ''>('');
  const [couleur, setCouleur] = useState<string>('');
  const [quantiteVendue, setQuantiteVendue] = useState<string>('1');
  const [prix, setPrix] = useState<string>('');
  const [isProductPickerOpen, setProductPickerOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  const produitSelectionne = produits.find((p) => p.id === produitId);
  const produitsFiltres = produits.filter((p) =>
    p.nom.toLowerCase().includes(productSearch.toLowerCase()),
  );
  const taillesDisponibles = ['S', 'M', 'L', 'XL', '2XL'].map((size) => {
    const hasStock = produitSelectionne?.variantes.some((v) => v.taille === size && v.quantite > 0);
    return { size: size as ProductSize, hasStock: Boolean(hasStock) };
  });
  const couleursDisponibles = produitSelectionne
    ? [
        ...new Set(
          produitSelectionne.variantes
            .filter((v) => (taille ? v.taille === taille : true))
            .map((v) => v.couleur),
        ),
      ]
    : [];

  const availability =
    produitId && taille && couleur
      ? checkAvailability(produitId, taille, couleur)
      : null;

  const onSubmit = () => {
    if (!produitId || !taille || !couleur) {
      Alert.alert('Champs manquants', 'Sélectionnez un produit, une taille et une couleur.');
      return;
    }

    const prixNum = Number(prix);
    const qteNum = Number(quantiteVendue);

    if (Number.isNaN(prixNum) || prixNum <= 0) {
      Alert.alert('Prix invalide', 'Le prix doit être numérique.');
      return;
    }
    if (Number.isNaN(qteNum) || qteNum <= 0) {
      Alert.alert('Quantité invalide', 'La quantité vendue doit être supérieure à 0.');
      return;
    }

    const check = checkAvailability(produitId, taille, couleur);
    if (check.status === 'rupture') {
      Alert.alert('Stock insuffisant', check.message);
      return;
    }
    if (check.available < qteNum) {
      Alert.alert('Stock insuffisant', `Disponible: ${check.available}, demandé: ${qteNum}.`);
      return;
    }

    const resultat = enregistrerVente({
      productId: produitId,
      variantId: check.variantId,
      quantiteVendue: qteNum,
      prix: prixNum,
    });

    if (!resultat.ok) {
      Alert.alert('Erreur', resultat.message);
      return;
    }

    Alert.alert('Vente enregistrée', 'La vente a été ajoutée et le stock variante mis à jour.');
    setPrix('');
    setQuantiteVendue('1');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Ventes"
        subtitle={`${produits.length} produit${produits.length > 1 ? 's' : ''} disponible${
          produits.length > 1 ? 's' : ''
        }`}
      />

      <View style={styles.formGroup}>
        <Text style={styles.label}>Produit</Text>
        <TouchableOpacity style={styles.selectField} onPress={() => setProductPickerOpen(true)}>
          <Text style={[styles.selectFieldText, !produitSelectionne && styles.placeholderText]}>
            {produitSelectionne ? produitSelectionne.nom : 'Sélectionner un produit'}
          </Text>
          <Ionicons name="chevron-down-outline" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
        {produits.length === 0 && (
          <Text style={styles.helperText}>
            Aucun produit disponible. Ajoutez d&apos;abord des produits.
          </Text>
        )}
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Taille</Text>
        <View style={styles.chipsRow}>
          {taillesDisponibles.map(({ size, hasStock }) => {
            const active = taille === size;
            const disabled = !hasStock;
            return (
              <TouchableOpacity
                key={size}
                disabled={disabled}
                style={[
                  styles.chip,
                  active && styles.chipActive,
                  disabled && styles.chipDisabled,
                ]}
                onPress={() => {
                  setTaille(size);
                  setCouleur('');
                }}
              >
                <Text
                  style={[
                    styles.chipText,
                    active && styles.chipTextActive,
                    disabled && styles.chipTextDisabled,
                  ]}
                >
                  {size}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Couleur</Text>
        <View style={styles.chipsRow}>
          {couleursDisponibles.map((colorLabel) => {
            const variant = produitSelectionne?.variantes.find(
              (v) => v.couleur === colorLabel && (!taille || v.taille === taille),
            );
            const disabled = !variant || variant.quantite <= 0;
            const active = couleur === colorLabel;
            return (
              <TouchableOpacity
                key={colorLabel}
                disabled={disabled}
                style={[
                  styles.chip,
                  active && styles.chipActive,
                  disabled && styles.chipDisabled,
                ]}
                onPress={() => setCouleur(colorLabel)}
              >
                <Text
                  style={[
                    styles.chipText,
                    active && styles.chipTextActive,
                    disabled && styles.chipTextDisabled,
                  ]}
                >
                  {colorLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Quantité à vendre</Text>
        <TextInput
          style={styles.input}
          placeholder="1"
          placeholderTextColor={colors.textSecondary}
          keyboardType="numeric"
          value={quantiteVendue}
          onChangeText={setQuantiteVendue}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Prix unitaire (USD)</Text>
        <TextInput
          style={styles.input}
          placeholder="0"
          placeholderTextColor={colors.textSecondary}
          keyboardType="numeric"
          value={prix}
          onChangeText={setPrix}
        />
      </View>

      {availability && (
        <Text
          style={[
            styles.helperText,
            {
              color:
                availability.status === 'rupture'
                  ? colors.danger
                  : availability.available < 5
                  ? '#F59E0B'
                  : colors.success,
            },
          ]}
        >
          {availability.status === 'rupture'
            ? 'Rupture de stock'
            : `${availability.available} disponible(s)`}
        </Text>
      )}

      <TouchableOpacity style={styles.button} onPress={onSubmit}>
        <Text style={styles.buttonText}>Confirmer la vente</Text>
      </TouchableOpacity>

      <Modal
        visible={isProductPickerOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setProductPickerOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setProductPickerOpen(false)} />
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Choisir un produit</Text>
          <TextInput
            style={styles.modalSearch}
            placeholder="Rechercher..."
            placeholderTextColor={colors.textSecondary}
            value={productSearch}
            onChangeText={setProductSearch}
          />
          <FlatList
            data={produitsFiltres}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.modalItem}
                onPress={() => {
                  setProduitId(item.id);
                  setTaille('');
                  setCouleur('');
                  setProductPickerOpen(false);
                  setProductSearch('');
                }}
              >
                <Text style={styles.modalItemText}>{item.nom}</Text>
                <Text style={styles.modalItemSub}>
                  {item.categorie} • {item.variantes.length} variantes
                </Text>
              </TouchableOpacity>
            )}
            ListEmptyComponent={<Text style={styles.emptySearch}>Aucun produit trouvé.</Text>}
          />
        </View>
      </Modal>
    </ScrollView>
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
  formGroup: {
    marginBottom: spacing(2),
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
  },
  selectField: {
    backgroundColor: 'white',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing(1.75),
    paddingVertical: spacing(1.5),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectFieldText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  placeholderText: {
    color: colors.textSecondary,
    fontWeight: '400',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing(1),
  },
  chip: {
    paddingHorizontal: spacing(2),
    paddingVertical: spacing(0.75),
    borderRadius: radii.pill,
    backgroundColor: '#E4E6EB',
    marginBottom: spacing(1),
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipDisabled: {
    backgroundColor: '#EDEFF2',
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  chipTextDisabled: {
    color: '#A6AAB1',
  },
  helperText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing(1),
  },
  button: {
    marginTop: spacing(3),
    backgroundColor: colors.primary,
    borderRadius: radii.card,
    paddingVertical: spacing(1.75),
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  modalCard: {
    maxHeight: '70%',
    backgroundColor: 'white',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: spacing(2),
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing(1.2),
  },
  modalSearch: {
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(1.2),
    marginBottom: spacing(1.2),
  },
  modalItem: {
    paddingVertical: spacing(1.1),
    borderBottomWidth: 1,
    borderBottomColor: '#EEF0F3',
  },
  modalItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  modalItemSub: {
    marginTop: spacing(0.3),
    fontSize: 12,
    color: colors.textSecondary,
  },
  emptySearch: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: spacing(2),
  },
});

