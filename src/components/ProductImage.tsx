import React from 'react';
import { View, Image, StyleSheet, ImageStyle, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';

type Props = {
  uri?: string | null;
  style?: ImageStyle;
  containerStyle?: ViewStyle;
  iconSize?: number;
};

export const ProductImage: React.FC<Props> = ({ uri, style, containerStyle, iconSize = 22 }) => {
  const trimmed = uri?.trim();
  if (trimmed) {
    return <Image source={{ uri: trimmed }} style={style} />;
  }

  return (
    <View style={[styles.placeholder, containerStyle, style as any]}>
      <Ionicons name="image-outline" size={iconSize} color={colors.textSecondary} />
    </View>
  );
};

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

