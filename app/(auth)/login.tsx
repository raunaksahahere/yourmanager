import { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth-context';
import { colors, spacing, typography, borderRadius } from '../../constants/theme';

export default function LoginScreen() {
  const { signInWithGitHub } = useAuth();
  const [isGitHubLoading, setIsGitHubLoading] = useState(false);

  const handleGitHubSignIn = async () => {
    setIsGitHubLoading(true);
    try {
      const result = await signInWithGitHub();
      if (result.error) {
        Alert.alert('Sign In Failed', result.error);
      }
    } catch (error) {
      Alert.alert('Sign In Failed', 'An unexpected error occurred');
    } finally {
      setIsGitHubLoading(false);
    }
  };

  const isLoading = isGitHubLoading;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: spacing['2xl'],
        }}
      >
        {/* Logo */}
        <View
          style={{
            width: 64,
            height: 64,
            backgroundColor: colors.primary,
            borderRadius: borderRadius.lg,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.lg,
          }}
        >
          <Text
            style={{
              fontSize: typography.fontSize['2xl'],
              fontWeight: typography.fontWeight.bold,
              color: colors.white,
            }}
          >
            YM
          </Text>
        </View>

        {/* Heading */}
        <Text
          style={{
            fontSize: typography.fontSize['4xl'],
            fontWeight: typography.fontWeight.bold,
            color: colors.text.primary,
            marginBottom: spacing.md,
          }}
        >
          Your Manager
        </Text>

        {/* Subtitle */}
        <Text
          style={{
            fontSize: typography.fontSize.base,
            color: colors.text.secondary,
            marginBottom: spacing['6xl'],
            textAlign: 'center',
          }}
        >
          Passwords · GitHub · Expenses · Tabs
        </Text>

        {/* Sign In Buttons Container */}
        <View style={{ width: '100%', maxWidth: 400 }}>
          {/* Continue with GitHub Button */}
          <TouchableOpacity
            style={{
              backgroundColor: colors.surface,
              borderRadius: borderRadius.lg,
              borderWidth: 0.5,
              borderColor: colors.border,
              paddingVertical: spacing.lg,
              paddingHorizontal: spacing.xl,
              marginBottom: spacing['6xl'],
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isLoading ? 0.5 : 1,
            }}
            onPress={handleGitHubSignIn}
            disabled={isLoading}
            activeOpacity={0.7}
          >
            {isGitHubLoading ? (
              <ActivityIndicator size="small" color={colors.text.primary} />
            ) : (
              <>
                {/* GitHub Icon Placeholder - in production, use actual GitHub icon */}
                <View
                  style={{
                    width: 20,
                    height: 20,
                    backgroundColor: colors.text.tertiary,
                    borderRadius: borderRadius.full,
                    marginRight: spacing.md,
                  }}
                />
                <Text
                  style={{
                    fontSize: typography.fontSize.base,
                    fontWeight: typography.fontWeight.medium,
                    color: colors.text.primary,
                  }}
                >
                  Continue with GitHub
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Terms Note */}
          <Text
            style={{
              fontSize: typography.fontSize.xs,
              color: colors.text.tertiary,
              textAlign: 'center',
              lineHeight: typography.lineHeight.relaxed * typography.fontSize.xs,
            }}
          >
            By continuing, you agree to our Terms of Service{'\n'}
            and Privacy Policy. No data is stored on our servers.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
