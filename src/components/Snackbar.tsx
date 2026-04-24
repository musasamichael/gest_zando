import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../styles/theme';

type Variant = 'info' | 'success' | 'error';

type Props = {
  visible: boolean;
  message: string;
  variant?: Variant;
};

const variantStyle = (variant: Variant) => {
  if (variant === 'success') return { bg: '#E9F8EF', border: '#B7E4C7', text: '#166534' };
  if (variant === 'error') return { bg: '#FEE2E2', border: '#FCA5A5', text: '#991B1B' };
  return { bg: '#EEF5FF', border: '#CFE0FF', text: '#1E3A8A' };
};

export const Snackbar: React.FC<Props> = ({ visible, message, variant = 'info' }) => {
  const anim = useRef(new Animated.Value(0)).current;

  const palette = useMemo(() => variantStyle(variant), [variant]);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: visible ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [anim, visible]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [16, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={[styles.card, { backgroundColor: palette.bg, borderColor: palette.border }]}>
        <Text style={[styles.text, { color: palette.text }]} numberOfLines={3}>
          {message}
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing(2),
    right: spacing(2),
    bottom: spacing(2),
  },
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(1.25),
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
});

