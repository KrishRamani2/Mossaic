import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, Radius, Spacing, Typography } from '../src/constants/theme';
import { useApp } from '../src/context/AppContext';
import { generateId } from '../src/lib/analytics/analytics';
import { Product, ProductCategory, UserProduct } from '../src/types/product';

const CATEGORIES: Array<{ value: ProductCategory; label: string; emoji: string }> = [
  { value: 'haircare', label: 'Haircare', emoji: '💆' },
  { value: 'skincare', label: 'Skincare', emoji: '🧴' },
  { value: 'beard', label: 'Beard', emoji: '🧔' },
  { value: 'supplements', label: 'Supplements', emoji: '💊' },
  { value: 'grooming', label: 'Grooming', emoji: '✂️' },
];

export default function AddProductScreen() {
  const router = useRouter();
  const { addCustomProduct } = useApp();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('haircare');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [frequency, setFrequency] = useState('');
  const [precautions, setPrecautions] = useState('');
  const [size, setSize] = useState('');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Enter a product name to continue.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const productId = generateId('custom-prod');
      const product: Product = {
        id: productId,
        name: trimmedName,
        category,
        image: image.trim() || 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400&q=80',
        description: description.trim() || 'A personal care product in your collection.',
        usageInstructions: instructions.trim() || 'Follow the instructions on the product label.',
        frequency: frequency.trim() || 'As directed on the product label',
        precautions: precautions.trim() || 'Check the product label before use.',
        sourceUrl: '',
        verificationDate: new Date().toISOString().slice(0, 10),
        isDemo: false,
        size: size.trim() || undefined,
      };
      const userProduct: UserProduct = {
        id: generateId('up'),
        productId,
        addedAt: new Date().toISOString(),
        status: 'active',
      };

      await addCustomProduct(product, userProduct);
      router.replace('/(tabs)/products');
    } catch (saveError) {
      console.error('[Products] Unable to save custom product', saveError);
      setError('Could not save this product. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button">
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add a product</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>
            Add a product you already own. It will be saved on this device and can be added to your routine.
          </Text>

          <Field
            label="Product name *"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Daily face cleanser"
            autoCapitalize="words"
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.categories}>
            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.categoryChip,
                  category === item.value && styles.categoryChipActive,
                ]}
                onPress={() => setCategory(item.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: category === item.value }}
              >
                <Text style={styles.categoryEmoji}>{item.emoji}</Text>
                <Text
                  style={[
                    styles.categoryText,
                    category === item.value && styles.categoryTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Field
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="What is this product for?"
            multiline
          />
          <Field
            label="How to use"
            value={instructions}
            onChangeText={setInstructions}
            placeholder="Add the instructions from the label"
            multiline
          />
          <Field
            label="Frequency"
            value={frequency}
            onChangeText={setFrequency}
            placeholder="e.g. Once daily"
          />
          <Field
            label="Precautions"
            value={precautions}
            onChangeText={setPrecautions}
            placeholder="Optional"
            multiline
          />
          <Field
            label="Size"
            value={size}
            onChangeText={setSize}
            placeholder="e.g. 100 ml"
          />
          <Field
            label="Image URL"
            value={image}
            onChangeText={setImage}
            placeholder="Optional https:// image link"
            autoCapitalize="none"
            keyboardType="url"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
            accessibilityRole="button"
          >
            <Text style={styles.saveButtonText}>{saving ? 'Saving…' : 'Save to my products'}</Text>
          </TouchableOpacity>
          <Text style={styles.note}>
            Product details are for your personal reference. Always follow the official product label.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  autoCapitalize,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'url';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.multilineInput]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: { color: Colors.accent, fontSize: Typography.fontSize.base },
  headerTitle: {
    color: Colors.text,
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.semibold,
  },
  headerSpacer: { width: 44 },
  content: { padding: Spacing[5], paddingBottom: Spacing[10] },
  intro: {
    color: Colors.textSecondary,
    fontSize: Typography.fontSize.sm,
    lineHeight: 21,
    marginBottom: Spacing[5],
  },
  field: { marginBottom: Spacing[4] },
  label: {
    color: Colors.text,
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.semibold,
    marginBottom: Spacing[2],
  },
  input: {
    minHeight: 48,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[3],
    color: Colors.text,
    fontSize: Typography.fontSize.base,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
  },
  multilineInput: { minHeight: 88 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2], marginBottom: Spacing[4] },
  categoryChip: {
    minHeight: 38,
    paddingHorizontal: Spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  categoryChipActive: { backgroundColor: Colors.accentLight, borderColor: Colors.accent },
  categoryEmoji: { fontSize: 14 },
  categoryText: { color: Colors.textSecondary, fontSize: Typography.fontSize.xs },
  categoryTextActive: {
    color: Colors.accent,
    fontWeight: Typography.fontWeight.semibold,
  },
  error: {
    color: Colors.error,
    fontSize: Typography.fontSize.sm,
    marginBottom: Spacing[3],
  },
  saveButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.accent,
    marginTop: Spacing[2],
  },
  saveButtonDisabled: { opacity: 0.65 },
  saveButtonText: {
    color: Colors.white,
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.bold,
  },
  note: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: Spacing[3],
  },
});