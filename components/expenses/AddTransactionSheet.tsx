import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  type AddExpenseInput,
  type ExpenseCategory,
  type ExpenseType,
} from '@/lib/expenses-store';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY'] as const;
type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface AddTransactionSheetProps {
  visible: boolean;
  onClose: () => void;
  onSave: (input: AddExpenseInput) => Promise<void>;
}

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function getMonthLabel(date: Date): string {
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  return `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export default function AddTransactionSheet({
  visible,
  onClose,
  onSave,
}: AddTransactionSheetProps) {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const [isMounted, setIsMounted] = useState(visible);
  const [type, setType] = useState<ExpenseType>('expense');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>('INR');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory>('food');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isCurrencyPickerOpen, setIsCurrencyPickerOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      setType('expense');
      setAmount('');
      setCurrency('INR');
      setDescription('');
      setSelectedCategory('food');
      setSelectedDate(new Date());
      setErrors({});
      setIsCurrencyPickerOpen(false);
      setIsDatePickerOpen(false);

      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else if (isMounted) {
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 220,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setIsMounted(false);
        }
      });
    }
  }, [isMounted, slideAnim, visible]);

  const amountPlaceholder = useMemo(
    () => (type === 'expense' ? '0.00 spent' : '0.00 received'),
    [type]
  );

  const handleClose = () => {
    if (!isSaving) {
      onClose();
    }
  };

  const shiftSelectedDate = (unit: 'day' | 'month' | 'year', delta: number) => {
    setSelectedDate((currentDate) => {
      const nextDate = new Date(currentDate);

      if (unit === 'day') {
        nextDate.setDate(nextDate.getDate() + delta);
        return nextDate;
      }

      if (unit === 'month') {
        const currentDay = nextDate.getDate();
        nextDate.setDate(1);
        nextDate.setMonth(nextDate.getMonth() + delta);
        nextDate.setDate(
          Math.min(currentDay, getDaysInMonth(nextDate.getFullYear(), nextDate.getMonth()))
        );
        return nextDate;
      }

      const currentDay = nextDate.getDate();
      nextDate.setDate(1);
      nextDate.setFullYear(nextDate.getFullYear() + delta);
      nextDate.setDate(
        Math.min(currentDay, getDaysInMonth(nextDate.getFullYear(), nextDate.getMonth()))
      );
      return nextDate;
    });
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Enter a valid amount';
    }

    if (!description.trim()) {
      nextErrors.description = 'Description is required';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      return;
    }

    setIsSaving(true);

    try {
      await onSave({
        amount: Number(amount),
        currency,
        category: selectedCategory,
        description: description.trim(),
        date: selectedDate,
        type,
      });
      onClose();
    } catch (saveError) {
      setErrors((currentErrors) => ({
        ...currentErrors,
        general:
          saveError instanceof Error
            ? saveError.message
            : 'Unable to save this transaction',
      }));
    } finally {
      setIsSaving(false);
    }
  };

  if (!isMounted) {
    return null;
  }

  return (
    <Modal
      visible={isMounted}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={handleClose} />

        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          <KeyboardAvoidingView
            style={styles.keyboardView}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.handleContainer}>
                <View style={styles.handle} />
              </View>

              <View style={styles.header}>
                <Text style={styles.title}>Add transaction</Text>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={handleClose}
                  disabled={isSaving}
                >
                  <MaterialCommunityIcons
                    name="close"
                    size={24}
                    color={colors.text.secondary}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.form}>
                <View style={styles.typeToggle}>
                  <TouchableOpacity
                    style={[
                      styles.typeButton,
                      type === 'expense' && styles.expenseButtonActive,
                    ]}
                    onPress={() => setType('expense')}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        type === 'expense' && styles.expenseButtonTextActive,
                      ]}
                    >
                      Expense
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.typeButton,
                      type === 'income' && styles.incomeButtonActive,
                    ]}
                    onPress={() => setType('income')}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        type === 'income' && styles.incomeButtonTextActive,
                      ]}
                    >
                      Income
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Amount</Text>
                  <View style={styles.amountRow}>
                    <TextInput
                      style={[
                        styles.textInput,
                        styles.amountInput,
                        errors.amount && styles.inputError,
                      ]}
                      value={amount}
                      onChangeText={(nextAmount) => {
                        setAmount(nextAmount);
                        if (errors.amount) {
                          setErrors((currentErrors) => ({ ...currentErrors, amount: '' }));
                        }
                      }}
                      placeholder={amountPlaceholder}
                      placeholderTextColor={colors.text.tertiary}
                      keyboardType="decimal-pad"
                      editable={!isSaving}
                    />

                    <TouchableOpacity
                      style={styles.currencyButton}
                      onPress={() => setIsCurrencyPickerOpen((isOpen) => !isOpen)}
                    >
                      <Text style={styles.currencyButtonText}>{currency}</Text>
                      <MaterialCommunityIcons
                        name={isCurrencyPickerOpen ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={colors.text.secondary}
                      />
                    </TouchableOpacity>
                  </View>
                  {errors.amount ? (
                    <Text style={styles.errorText}>{errors.amount}</Text>
                  ) : null}

                  {isCurrencyPickerOpen ? (
                    <View style={styles.optionWrap}>
                      {CURRENCIES.map((currencyCode) => {
                        const isSelected = currency === currencyCode;

                        return (
                          <TouchableOpacity
                            key={currencyCode}
                            style={[
                              styles.optionChip,
                              isSelected && styles.optionChipActive,
                            ]}
                            onPress={() => {
                              setCurrency(currencyCode);
                              setIsCurrencyPickerOpen(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.optionChipText,
                                isSelected && styles.optionChipTextActive,
                              ]}
                            >
                              {currencyCode}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Description</Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      errors.description && styles.inputError,
                    ]}
                    value={description}
                    onChangeText={(nextDescription) => {
                      setDescription(nextDescription);
                      if (errors.description) {
                        setErrors((currentErrors) => ({
                          ...currentErrors,
                          description: '',
                        }));
                      }
                    }}
                    placeholder="What was this for?"
                    placeholderTextColor={colors.text.tertiary}
                    editable={!isSaving}
                  />
                  {errors.description ? (
                    <Text style={styles.errorText}>{errors.description}</Text>
                  ) : null}
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Category</Text>
                  <View style={styles.categoryWrap}>
                    {EXPENSE_CATEGORIES.map((category) => {
                      const categoryMeta = EXPENSE_CATEGORY_META[category];
                      const isSelected = selectedCategory === category;

                      return (
                        <TouchableOpacity
                          key={category}
                          style={[
                            styles.categoryChip,
                            isSelected && {
                              backgroundColor: withOpacity(categoryMeta.color, 0.16),
                              borderColor: categoryMeta.color,
                            },
                          ]}
                          onPress={() => setSelectedCategory(category)}
                        >
                          <MaterialCommunityIcons
                            name={categoryMeta.icon as IconName}
                            size={16}
                            color={isSelected ? categoryMeta.color : colors.text.secondary}
                          />
                          <Text
                            style={[
                              styles.categoryChipText,
                              isSelected && { color: categoryMeta.color },
                            ]}
                          >
                            {categoryMeta.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Date</Text>
                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setIsDatePickerOpen((isOpen) => !isOpen)}
                  >
                    <Text style={styles.dateButtonText}>{getMonthLabel(selectedDate)}</Text>
                    <MaterialCommunityIcons
                      name={isDatePickerOpen ? 'chevron-up' : 'calendar-month-outline'}
                      size={20}
                      color={colors.text.secondary}
                    />
                  </TouchableOpacity>

                  {isDatePickerOpen ? (
                    <View style={styles.datePickerPanel}>
                      <View style={styles.dateStepperRow}>
                        <View style={styles.dateStepper}>
                          <Text style={styles.dateStepperLabel}>Day</Text>
                          <View style={styles.dateStepperControls}>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() => shiftSelectedDate('day', -1)}
                            >
                              <MaterialCommunityIcons name="minus" size={18} color={colors.text.primary} />
                            </TouchableOpacity>
                            <Text style={styles.dateStepperValue}>{selectedDate.getDate()}</Text>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() => shiftSelectedDate('day', 1)}
                            >
                              <MaterialCommunityIcons name="plus" size={18} color={colors.text.primary} />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View style={styles.dateStepper}>
                          <Text style={styles.dateStepperLabel}>Month</Text>
                          <View style={styles.dateStepperControls}>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() => shiftSelectedDate('month', -1)}
                            >
                              <MaterialCommunityIcons name="minus" size={18} color={colors.text.primary} />
                            </TouchableOpacity>
                            <Text style={styles.dateStepperValue}>
                              {selectedDate.toLocaleString('en-US', { month: 'short' })}
                            </Text>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() => shiftSelectedDate('month', 1)}
                            >
                              <MaterialCommunityIcons name="plus" size={18} color={colors.text.primary} />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View style={styles.dateStepper}>
                          <Text style={styles.dateStepperLabel}>Year</Text>
                          <View style={styles.dateStepperControls}>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() => shiftSelectedDate('year', -1)}
                            >
                              <MaterialCommunityIcons name="minus" size={18} color={colors.text.primary} />
                            </TouchableOpacity>
                            <Text style={styles.dateStepperValue}>{selectedDate.getFullYear()}</Text>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() => shiftSelectedDate('year', 1)}
                            >
                              <MaterialCommunityIcons name="plus" size={18} color={colors.text.primary} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={styles.todayButton}
                        onPress={() => setSelectedDate(new Date())}
                      >
                        <Text style={styles.todayButtonText}>Today</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>

                {errors.general ? (
                  <Text style={[styles.errorText, styles.generalError]}>
                    {errors.general}
                  </Text>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    type === 'expense' ? styles.expenseSaveButton : styles.incomeSaveButton,
                  ]}
                  onPress={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.saveButtonText}>Save transaction</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  sheet: {
    maxHeight: SCREEN_HEIGHT * 0.88,
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
  },
  keyboardView: {
    flex: 1,
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: {
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
  },
  form: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  typeToggle: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  typeButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  expenseButtonActive: {
    backgroundColor: withOpacity(colors.expense, 0.16),
    borderColor: colors.expense,
  },
  incomeButtonActive: {
    backgroundColor: withOpacity(colors.income, 0.16),
    borderColor: colors.income,
  },
  typeButtonText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  expenseButtonTextActive: {
    color: colors.expense,
  },
  incomeButtonTextActive: {
    color: colors.income,
  },
  field: {
    marginBottom: spacing.lg,
  },
  label: {
    marginBottom: spacing.sm,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
  },
  amountRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  textInput: {
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.text.primary,
    fontSize: typography.fontSize.md,
  },
  amountInput: {
    flex: 1,
  },
  currencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minWidth: 96,
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  currencyButtonText: {
    color: colors.text.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },
  optionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  optionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 0.5,
    borderColor: colors.border,
    backgroundColor: colors.elevated,
  },
  optionChipActive: {
    backgroundColor: withOpacity(colors.modules.expenses, 0.16),
    borderColor: colors.modules.expenses,
  },
  optionChipText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
  },
  optionChipTextActive: {
    color: colors.modules.expenses,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    marginTop: spacing.xs,
    color: colors.danger,
    fontSize: typography.fontSize.xs,
  },
  generalError: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.elevated,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  categoryChipText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  dateButtonText: {
    color: colors.text.primary,
    fontSize: typography.fontSize.md,
  },
  datePickerPanel: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.lg,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  dateStepperRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dateStepper: {
    flex: 1,
  },
  dateStepperLabel: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  dateStepperControls: {
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
  },
  dateStepperValue: {
    color: colors.text.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  todayButton: {
    marginTop: spacing.md,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: withOpacity(colors.modules.expenses, 0.16),
  },
  todayButtonText: {
    color: colors.modules.expenses,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
  saveButton: {
    marginTop: spacing.md,
    minHeight: 52,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseSaveButton: {
    backgroundColor: colors.expense,
  },
  incomeSaveButton: {
    backgroundColor: colors.income,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
  },
});
