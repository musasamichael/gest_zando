import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useZandoStore } from '../store/useStore';
import { colors, spacing } from '../styles/theme';
import { Card } from '../components/Card';
import { ScreenHeader } from '../components/ScreenHeader';
import { Snackbar } from '../components/Snackbar';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';

export const StatisticsScreen: React.FC = () => {
  const produits = useZandoStore((s) => s.produits);
  const ventes = useZandoStore((s) => s.ventes);
  const [isGenerating, setGenerating] = useState(false);
  const [pdfUri, setPdfUri] = useState<string | null>(null);
  const [snack, setSnack] = useState<{ visible: boolean; message: string; variant: 'info' | 'success' | 'error' }>(
    { visible: false, message: '', variant: 'info' },
  );

  const showSnack = (message: string, variant: 'info' | 'success' | 'error' = 'info') => {
    setSnack({ visible: true, message, variant });
    setTimeout(() => setSnack((s) => ({ ...s, visible: false })), 2600);
  };

  const resume = useMemo(() => {
    const ventesParProduit: Record<string, number> = {};
    let totalMontant = 0;
    ventes.forEach((v) => {
      ventesParProduit[v.productId] = (ventesParProduit[v.productId] || 0) + v.quantiteVendue;
      totalMontant += v.prix * v.quantiteVendue;
    });

    const lignes = produits
      .map((p) => ({
        id: p.id,
        nom: p.nom,
        quantiteVendue: ventesParProduit[p.id] || 0,
        chiffreAffaires: ventes
          .filter((v) => v.productId === p.id)
          .reduce((sum, vente) => sum + vente.prix * vente.quantiteVendue, 0),
      }))
      .sort((a, b) => b.quantiteVendue - a.quantiteVendue);

    return {
      totalVentes: ventes.length,
      totalMontant,
      lignes,
    };
  }, [produits, ventes]);

  const allVariantsRows = useMemo(
    () =>
      produits.flatMap((p) =>
        p.variantes.map((v) => ({
          produit: p.nom,
          couleur: v.couleur,
          taille: v.taille,
          quantite: v.quantite,
          statut: v.quantite === 0 ? 'Rupture' : v.quantite < 5 ? 'Stock faible' : 'Disponible',
        })),
      ),
    [produits],
  );

  const restockRows = useMemo(() => allVariantsRows.filter((r) => r.quantite < 5), [allVariantsRows]);

  const buildPdfHtml = (title: string, rows: typeof allVariantsRows) => {
    const date = new Date().toLocaleString('fr-FR');
    const rowHtml = rows
      .map(
        (row) => `<tr>
          <td>${row.produit}</td>
          <td>${row.couleur}</td>
          <td>${row.taille}</td>
          <td>${row.quantite}</td>
          <td>${row.statut}</td>
        </tr>`,
      )
      .join('');

    return `
      <html><head><meta charset="UTF-8" />
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; }
        h1 { color: #1877F2; margin-bottom: 4px; }
        p { color: #555; margin-top: 0; }
        table { border-collapse: collapse; width: 100%; margin-top: 16px; }
        th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px; }
        th { background: #f1f5f9; text-align: left; }
      </style></head>
      <body>
        <h1>ZandoStock</h1>
        <p>${title} - ${date}</p>
        <table>
          <thead><tr><th>Produit</th><th>Couleur</th><th>Taille</th><th>Quantité</th><th>Statut</th></tr></thead>
          <tbody>${rowHtml || '<tr><td colspan="5">Aucune donnée</td></tr>'}</tbody>
        </table>
      </body></html>
    `;
  };

  const generatePdf = async (type: 'all' | 'restock') => {
    setGenerating(true);
    try {
      const title =
        type === 'all' ? 'Liste complète des produits' : 'Liste des produits à ravitailler';
      const rows = type === 'all' ? allVariantsRows : restockRows;
      const file = await Print.printToFileAsync({
        html: buildPdfHtml(title, rows),
        base64: false,
      });
      setPdfUri(file.uri);
      showSnack('PDF généré. Utilisez Aperçu / Télécharger / Partager.', 'success');
      Alert.alert('PDF généré', 'Que veux-tu faire ?', [
        { text: 'Aperçu', onPress: () => previewPdf() },
        { text: 'Ouvrir', onPress: () => openPdf() },
        { text: 'Télécharger', onPress: () => downloadPdf() },
        { text: 'OK', style: 'cancel' },
      ]);
    } catch (error: any) {
      const message = String(error?.message ?? error ?? 'Erreur inconnue');
      showSnack(message, 'error');
      Alert.alert('Erreur PDF', message);
    } finally {
      setGenerating(false);
    }
  };

  const openPdf = async () => {
    if (!pdfUri) return;
    let available = false;
    try {
      available = await Sharing.isAvailableAsync();
    } catch {
      available = false;
    }
    if (!available) {
      showSnack("Ouverture indisponible sur cet appareil.", 'error');
      Alert.alert(
        'Ouverture indisponible',
        'Aucune application de partage/ouverture n’est disponible sur cet appareil.',
      );
      return;
    }
    // Sur Expo, le moyen le plus fiable pour “visualiser” un PDF local est de le partager vers un lecteur PDF.
    try {
      await Sharing.shareAsync(pdfUri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Ouvrir le PDF',
        UTI: 'com.adobe.pdf',
      });
      showSnack('Menu de partage ouvert.', 'success');
    } catch (error: any) {
      const message = String(error?.message ?? error ?? 'Erreur inconnue');
      showSnack(message, 'error');
      Alert.alert('Erreur', message);
    }
  };

  const previewPdf = async () => {
    if (!pdfUri) return;
    try {
      // Ouvre l’aperçu/print viewer natif (très fiable en Expo Go)
      await Print.printAsync({ uri: pdfUri });
      showSnack('Aperçu ouvert.', 'success');
    } catch (error: any) {
      const message = String(error?.message ?? error ?? 'Erreur inconnue');
      showSnack(message, 'error');
      Alert.alert('Erreur', message);
    }
  };

  const downloadPdf = async () => {
    if (!pdfUri) return;
    try {
      const filename = `zandostock-${Date.now()}.pdf`;

      // Android: enregistrer dans un dossier choisi par l’utilisateur (visible dans “Téléchargements”/fichiers).
      if (Platform.OS === 'android' && FileSystem.StorageAccessFramework) {
        const permission =
          await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permission.granted) {
          showSnack('Téléchargement annulé.', 'info');
          Alert.alert('Annulé', 'Sélection de dossier annulée.');
          return;
        }

        const base64 = await FileSystem.readAsStringAsync(pdfUri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        const fileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          permission.directoryUri,
          filename,
          'application/pdf',
        );

        await FileSystem.writeAsStringAsync(fileUri, base64, {
          encoding: FileSystem.EncodingType.Base64,
        });

        showSnack('PDF enregistré dans le dossier choisi.', 'success');
        Alert.alert('Téléchargé', 'PDF enregistré dans le dossier choisi.');
        return;
      }

      // Fallback fiable (Expo Go inclus): on passe par le menu de partage pour "Enregistrer" (Drive, Fichiers, etc.)
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        showSnack("Téléchargement indisponible sur cet appareil.", 'error');
        Alert.alert(
          'Indisponible',
          'Impossible d’ouvrir le menu de partage sur cet appareil. Installez un gestionnaire de fichiers ou Google Drive.',
        );
        return;
      }

      await Sharing.shareAsync(pdfUri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Enregistrer le PDF',
        UTI: 'com.adobe.pdf',
      });
      showSnack('Choisissez Drive/Fichiers pour enregistrer.', 'info');
    } catch (error: any) {
      const message = String(error?.message ?? error ?? 'Erreur inconnue');
      showSnack(message, 'error');
      Alert.alert('Erreur', message);
    }
  };

  const sharePdf = async () => {
    if (!pdfUri) return;
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      Alert.alert('Partage indisponible', 'Le partage n’est pas disponible sur cet appareil.');
      return;
    }
    await Sharing.shareAsync(pdfUri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Partager le rapport PDF',
      UTI: 'com.adobe.pdf',
    });
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Rapports"
        subtitle={`${resume.totalVentes} vente${resume.totalVentes > 1 ? 's' : ''} • ${resume.totalMontant.toFixed(
          2,
        )} $`}
      />
      <View style={styles.row}>
        <Card style={styles.card}>
          <Text style={styles.label}>Nombre de ventes</Text>
          <Text style={styles.value}>{resume.totalVentes}</Text>
        </Card>
        <Card style={styles.card}>
          <Text style={styles.label}>Chiffre d&apos;affaires</Text>
          <Text style={styles.value}>{resume.totalMontant.toFixed(2)} $</Text>
        </Card>
      </View>

      <Text style={styles.sectionTitle}>Produits les plus vendus</Text>
      <Card>
        <FlatList
          data={resume.lignes}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <View style={styles.rowItem}>
              <View>
                <Text style={styles.itemName}>{item.nom}</Text>
                <Text style={styles.itemSub}>{item.quantiteVendue} ventes</Text>
              </View>
              <Text style={styles.itemCa}>{item.chiffreAffaires.toFixed(2)} $</Text>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>Aucune donnée de vente pour le moment.</Text>
          }
        />
      </Card>

      <View style={styles.pdfCard}>
        <Text style={styles.pdfTitle}>Export PDF</Text>
        {isGenerating ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <View style={styles.pdfActions}>
              <TouchableOpacity style={styles.pdfButton} onPress={() => generatePdf('all')}>
                <Ionicons name="document-text-outline" size={15} color="white" />
                <Text style={styles.pdfButtonText}>Générer PDF stock</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.pdfButton} onPress={() => generatePdf('restock')}>
                <Ionicons name="warning-outline" size={15} color="white" />
                <Text style={styles.pdfButtonText}>Générer PDF ravitaillement</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.pdfActions}>
              <TouchableOpacity
                style={[styles.pdfSecondaryButton, !pdfUri && styles.disabled]}
                onPress={previewPdf}
                disabled={!pdfUri}
              >
                <Text style={styles.pdfSecondaryText}>Aperçu</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.pdfSecondaryButton, !pdfUri && styles.disabled]}
                onPress={downloadPdf}
                disabled={!pdfUri}
              >
                <Text style={styles.pdfSecondaryText}>Télécharger</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.pdfSecondaryButton, !pdfUri && styles.disabled]}
                onPress={sharePdf}
                disabled={!pdfUri}
              >
                <Text style={styles.pdfSecondaryText}>Partager</Text>
              </TouchableOpacity>
            </View>
            {pdfUri ? (
              <Text style={styles.pdfHint}>
                PDF prêt. Appuyez sur “Aperçu” pour le visualiser, ou “Télécharger” pour l’enregistrer.
              </Text>
            ) : null}
          </>
        )}
      </View>
      </ScrollView>
      <Snackbar visible={snack.visible} message={snack.message} variant={snack.variant} />
    </View>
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
  row: {
    flexDirection: 'row',
    gap: spacing(2),
    marginBottom: spacing(3),
  },
  card: {
    flex: 1,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing(1),
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: spacing(1),
  },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing(1.2),
    borderBottomWidth: 1,
    borderBottomColor: '#EEF0F3',
  },
  itemName: {
    fontSize: 15,
    fontWeight: '500',
  },
  itemSub: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  itemCa: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  empty: {
    color: colors.textSecondary,
  },
  pdfCard: {
    marginTop: spacing(3),
    backgroundColor: 'white',
    borderRadius: 12,
    padding: spacing(2),
    borderWidth: 1,
    borderColor: '#E4E6EB',
  },
  pdfTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing(1.5),
  },
  pdfActions: {
    flexDirection: 'row',
    gap: spacing(1),
    marginBottom: spacing(1),
  },
  pdfButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: spacing(1.2),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing(0.5),
  },
  pdfButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  pdfSecondaryButton: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: spacing(1),
    alignItems: 'center',
  },
  pdfSecondaryText: {
    color: colors.primary,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.45,
  },
  pdfHint: {
    marginTop: spacing(0.75),
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
});

