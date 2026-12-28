import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, space } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color = colors.text }: { name: string; size?: number; color?: string }) {
  return <Ionicons name={name as IconName} size={size} color={color} />;
}

export function T({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.text, style]} />;
}

export function Screen({ title, eyebrow, right, children }: { title: string; eyebrow?: string; right?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: space.lg, paddingTop: insets.top + space.md, paddingBottom: space.xl, gap: space.md }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          {eyebrow ? <T style={styles.eyebrow}>{eyebrow}</T> : null}
          <T style={styles.title} accessibilityRole="header">{title}</T>
        </View>
        {right}
      </View>
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: string }) {
  return <T style={[styles.eyebrow, { marginTop: space.sm }]}>{children}</T>;
}

export function Chip({ label, icon, active, color = colors.accent, onPress }: { label: string; icon?: string; active?: boolean; color?: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [styles.chip, active && { borderColor: color, backgroundColor: color + '22' }, pressed && styles.pressed]}
    >
      {icon ? <Icon name={icon} size={15} color={active ? color : colors.muted} /> : null}
      <T style={{ fontSize: 13, color: active ? colors.text : colors.muted }}>{label}</T>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'primary', color = colors.accent, disabled, style }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost'; color?: string; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const primary = kind === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        primary ? { backgroundColor: color, borderColor: color } : { borderColor: colors.border },
        disabled && { opacity: 0.35 },
        pressed && styles.pressed,
        style,
      ]}
    >
      <T style={{ fontFamily: fonts.semibold, color: primary ? colors.bg : color }}>{label}</T>
    </Pressable>
  );
}

export function Field({ style, ...props }: TextInputProps) {
  return <TextInput placeholderTextColor={colors.faint} selectionColor={colors.accent} keyboardAppearance="dark" {...props} style={[styles.field, style]} />;
}

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Cerrar" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.md }]}>
          <View style={styles.header}>
            <T style={[styles.title, { fontSize: 20, flex: 1 }]}>{title}</T>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Cerrar panel" accessibilityRole="button">
              <Icon name="close" size={24} color={colors.muted} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: space.md, paddingTop: space.md }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Confirmación propia: Alert no existe en web y así se ve igual en todos lados. */
export function Confirm({ visible, title, message, action, onConfirm, onCancel }: { visible: boolean; title: string; message: string; action: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.backdrop, { justifyContent: 'center', padding: space.lg }]}>
        <Card style={{ gap: space.md }}>
          <T style={{ fontFamily: fonts.displayBold, fontSize: 18 }}>{title}</T>
          <T style={{ color: colors.muted, lineHeight: 21 }}>{message}</T>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label="Cancelar" kind="ghost" color={colors.text} onPress={onCancel} style={{ flex: 1 }} />
            <Button label={action} color={colors.expense} onPress={onConfirm} style={{ flex: 1 }} />
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.text, fontFamily: fonts.regular, fontSize: 15 },
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center' },
  eyebrow: { color: colors.muted, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', fontFamily: fonts.medium },
  title: { fontFamily: fonts.displayBold, fontSize: 28, letterSpacing: -0.5 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 20, padding: space.md },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: colors.border },
  button: { alignItems: 'center', justifyContent: 'center', paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1 },
  pressed: { opacity: 0.6 },
  field: { backgroundColor: colors.raised, borderRadius: 14, borderWidth: 1, borderColor: colors.border, color: colors.text, fontFamily: fonts.regular, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: { maxHeight: '90%', backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: colors.border, padding: space.lg },
});
