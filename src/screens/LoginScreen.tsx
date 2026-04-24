import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { colors, spacing, radii } from '../styles/theme';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/useAuthStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const login = useAuthStore((s) => s.login);
  const registerAccount = useAuthStore((s) => s.registerAccount);
  const requestPasswordReset = useAuthStore((s) => s.requestPasswordReset);
  const resetPassword = useAuthStore((s) => s.resetPassword);

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);

  const title = useMemo(() => {
    if (mode === 'register') return 'Créer un compte';
    if (mode === 'forgot') return 'Réinitialiser';
    return 'Se connecter';
  }, [mode]);

  const handleLogin = () => {
    const result = login(phone, password);
    if (!result.ok) {
      Alert.alert('Connexion impossible', result.message);
      return;
    }
    navigation.replace('Tabs');
  };

  const handleRegister = () => {
    const result = registerAccount(phone, password, storeName);
    if (!result.ok) {
      Alert.alert('Création impossible', result.message);
      return;
    }
    Alert.alert('Compte créé', 'Votre compte est prêt. Connexion en cours...');
    navigation.replace('Tabs');
  };

  const handleSendCode = () => {
    const result = requestPasswordReset(phone);
    if (!result.ok) {
      Alert.alert('Erreur', result.message);
      return;
    }
    setCodeSent(true);
    Alert.alert(
      'Code envoyé',
      `Un code a été envoyé au ${phone}. (Mode démo: code ${result.code})`,
    );
  };

  const handleResetPassword = () => {
    const result = resetPassword(phone, resetCode, newPassword);
    if (!result.ok) {
      Alert.alert('Échec', result.message);
      return;
    }
    Alert.alert('Succès', 'Mot de passe modifié. Vous pouvez vous connecter.');
    setMode('login');
    setCodeSent(false);
    setResetCode('');
    setNewPassword('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.language}>Français (FR) ˅</Text>
        <View style={styles.logoContainer}>
          <View style={styles.logoSquare}>
            <Ionicons name="cube-outline" size={38} color="white" />
          </View>
          <Text style={styles.appName}>ZandoStock</Text>
          <Text style={styles.subtitle}>Gestion intelligente de stock pour</Text>
          <Text style={styles.subtitle}>les vendeurs de vêtements locaux</Text>
        </View>

        <View style={styles.form}>
        <Text style={styles.modeTitle}>{title}</Text>
        {mode === 'register' && (
          <View style={styles.inputWrapper}>
            <View style={styles.inputRow}>
              <Ionicons name="business-outline" size={22} color={colors.textSecondary} />
              <TextInput
                placeholder="Nom du magasin / business"
                placeholderTextColor={colors.textSecondary}
                style={styles.input}
                value={storeName}
                onChangeText={setStoreName}
              />
            </View>
          </View>
        )}

        <View style={styles.inputWrapper}>
          <View style={styles.inputRow}>
            <Ionicons name="call-outline" size={22} color={colors.textSecondary} />
            <TextInput
              keyboardType="phone-pad"
              placeholder="Numéro de téléphone"
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
            />
          </View>
        </View>

        {mode !== 'forgot' && (
          <View style={styles.inputWrapper}>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={22} color={colors.textSecondary} />
              <TextInput
                secureTextEntry
                placeholder="Mot de passe"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, styles.passwordInput]}
                value={password}
                onChangeText={setPassword}
              />
              <Ionicons name="eye-off-outline" size={22} color={colors.textSecondary} />
            </View>
          </View>
        )}

        {mode === 'forgot' && (
          <>
            {codeSent && (
              <>
                <View style={styles.inputWrapper}>
                  <View style={styles.inputRow}>
                    <Ionicons name="key-outline" size={22} color={colors.textSecondary} />
                    <TextInput
                      placeholder="Code reçu par SMS"
                      placeholderTextColor={colors.textSecondary}
                      style={styles.input}
                      value={resetCode}
                      onChangeText={setResetCode}
                    />
                  </View>
                </View>
                <View style={styles.inputWrapper}>
                  <View style={styles.inputRow}>
                    <Ionicons name="lock-closed-outline" size={22} color={colors.textSecondary} />
                    <TextInput
                      secureTextEntry
                      placeholder="Nouveau mot de passe"
                      placeholderTextColor={colors.textSecondary}
                      style={styles.input}
                      value={newPassword}
                      onChangeText={setNewPassword}
                    />
                  </View>
                </View>
              </>
            )}
          </>
        )}

        {mode === 'login' && (
          <TouchableOpacity onPress={() => setMode('forgot')}>
            <Text style={styles.forgot}>Mot de passe oublié ?</Text>
          </TouchableOpacity>
        )}

        {mode === 'login' && (
          <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}>
            <Text style={styles.primaryButtonText}>Se connecter</Text>
          </TouchableOpacity>
        )}
        {mode === 'register' && (
          <TouchableOpacity style={styles.primaryButton} onPress={handleRegister}>
            <Text style={styles.primaryButtonText}>Ouvrir un compte</Text>
          </TouchableOpacity>
        )}
        {mode === 'forgot' && (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={codeSent ? handleResetPassword : handleSendCode}
          >
            <Text style={styles.primaryButtonText}>
              {codeSent ? 'Modifier le mot de passe' : 'Envoyer le code'}
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>choisir une action</Text>
          <View style={styles.divider} />
        </View>

        {mode !== 'register' ? (
          <TouchableOpacity style={styles.outlineButton} onPress={() => setMode('register')}>
            <Text style={styles.outlineButtonText}>Créer un nouveau compte</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.outlineButton} onPress={() => setMode('login')}>
            <Text style={styles.outlineButtonText}>J’ai déjà un compte</Text>
          </TouchableOpacity>
        )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  content: {
    paddingHorizontal: spacing(2.25),
    paddingTop: spacing(5.5),
    paddingBottom: spacing(5),
  },
  language: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing(7),
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: spacing(6),
  },
  logoSquare: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing(2.5),
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  appName: {
    fontSize: 50,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing(1.25),
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    marginTop: spacing(1),
  },
  modeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing(2),
    textAlign: 'center',
  },
  inputWrapper: {
    marginBottom: spacing(2),
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing(2),
  },
  input: {
    flex: 1,
    paddingVertical: spacing(1.75),
    marginLeft: spacing(1.5),
    fontSize: 15,
    color: colors.textPrimary,
  },
  passwordInput: {
    marginRight: spacing(1),
  },
  forgot: {
    textAlign: 'right',
    color: colors.primary,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: spacing(2.5),
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: spacing(2),
    alignItems: 'center',
    marginBottom: spacing(4),
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  primaryButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 17,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing(4),
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#DDE0E5',
  },
  dividerText: {
    marginHorizontal: spacing(1.5),
    color: colors.textSecondary,
    fontSize: 15,
  },
  outlineButton: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing(2),
    alignItems: 'center',
    backgroundColor: '#F8F9FB',
  },
  outlineButtonText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 17,
  },
});

