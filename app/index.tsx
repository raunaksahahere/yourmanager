import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../constants/theme';

export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>
        YM
      </Text>
      <Text style={styles.title}>
        Your Manager
      </Text>
      <Text style={styles.subtitle}>
        Phase 1 — Foundation Ready
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  logo: {
    color: colors.primary,
    fontSize: typography.fontSize['7xl'],
    fontWeight: typography.fontWeight.bold,
  },
  title: {
    marginTop: spacing.sm,
    color: colors.text.secondary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
  },
  subtitle: {
    marginTop: spacing.md,
    color: colors.text.tertiary,
    fontSize: typography.fontSize.sm,
  },
});
