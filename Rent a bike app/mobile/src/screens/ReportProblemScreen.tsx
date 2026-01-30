import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import api from '../services/api';
import { spacing, typography, borderRadius, type ColorPalette } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components';
import { TextInput } from 'react-native';
import { XIcon } from '../components/Icons';

export default function ReportProblemScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createReportProblemStyles(colors)), [colors]);
  const [bikeId, setBikeId] = useState('');
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const requestCameraPermission = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera permission is required to take photos');
      return false;
    }
    return true;
  };

  const requestMediaLibraryPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Media library permission is required to select photos');
      return false;
    }
    return true;
  };

  const handleTakePhoto = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const handlePickFromGallery = async () => {
    const hasPermission = await requestMediaLibraryPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleImageOption = () => {
    Alert.alert(
      'Add Photo',
      'Choose an option',
      [
        { text: 'Camera', onPress: handleTakePhoto },
        { text: 'Gallery', onPress: handlePickFromGallery },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const uploadImage = async (uri: string): Promise<string | null> => {
    setUploading(true);
    try {
      const formData = new FormData();
      const filename = uri.split('/').pop() || 'photo.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      // React Native FormData format
      formData.append('image', {
        uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
        name: filename,
        type: type,
      } as any);

      // For FormData, we need to let axios set Content-Type with boundary automatically
      const response = await api.post('/upload', formData, {
        headers: {
          'Content-Type': undefined, // Remove default Content-Type to let axios set it
        },
        transformRequest: (data) => {
          // Return FormData as-is, axios will handle Content-Type
          return data;
        },
      });

      return response.data.data.url;
    } catch (error: any) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to upload image');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Error', 'Please describe the problem');
      return;
    }

    if (description.trim().length < 10) {
      Alert.alert('Error', 'Description must be at least 10 characters');
      return;
    }

    setSubmitting(true);
    try {
      let photoUrl: string | undefined;

      // Upload image if one was selected
      if (photoUri) {
        const uploadedUrl = await uploadImage(photoUri);
        if (uploadedUrl) {
          photoUrl = uploadedUrl;
        } else {
          // User can still submit without photo if upload fails
          Alert.alert(
            'Upload Failed',
            'Image upload failed. Do you want to submit the report without a photo?',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => setSubmitting(false) },
              { text: 'Submit Anyway', onPress: () => submitReport(undefined) },
            ]
          );
          return;
        }
      }

      await submitReport(photoUrl);
    } catch (error) {
      console.error('Error submitting report:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const submitReport = async (photoUrl?: string) => {
    try {
      const fullDescription =
        bikeId.trim()
          ? `Bike ID: ${bikeId.trim()}\n\n${description.trim()}`
          : description.trim();
      await api.post('/problems', {
        description: fullDescription,
        photoUrl,
      });

      Alert.alert(
        'Report Submitted',
        'Thank you for reporting the problem. We will review it shortly.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to submit problem report');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Report a Problem</Text>
        <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
          <XIcon size={24} color={colors.surface} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.label}>Bike ID (optional)</Text>
          <Text style={styles.hintLabel}>Visible on the bike under the QR code</Text>
          <TextInput
            value={bikeId}
            onChangeText={setBikeId}
            placeholder="e.g. Bicikla 2"
            placeholderTextColor={colors.textLight}
            style={styles.input}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Describe the problem *</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Please provide details about the problem..."
            placeholderTextColor={colors.textLight}
            multiline
            numberOfLines={6}
            style={styles.textArea}
            maxLength={1000}
            textAlignVertical="top"
          />
          <Text style={styles.hint}>
            {description.length}/1000 characters (minimum 10 characters)
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Add Photo (Optional)</Text>
          {photoUri ? (
            <View style={styles.imageContainer}>
              <Image source={{ uri: photoUri }} style={styles.previewImage} />
              <View style={styles.imageActions}>
                <TouchableOpacity
                  style={styles.imageButton}
                  onPress={handleImageOption}
                  disabled={uploading}
                >
                  <Text style={styles.imageButtonText}>Change Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.imageButton, styles.removeButton]}
                  onPress={() => setPhotoUri(null)}
                  disabled={uploading}
                >
                  <Text style={[styles.imageButtonText, styles.removeButtonText]}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.addPhotoButton}
              onPress={handleImageOption}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <Text style={styles.addPhotoIcon}>📷</Text>
                  <Text style={styles.addPhotoText}>Add Photo</Text>
                  <Text style={styles.addPhotoHint}>Camera or Gallery</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        <Button
          title={submitting ? 'Submitting...' : 'Submit Report'}
          onPress={handleSubmit}
          loading={submitting}
          disabled={submitting || uploading || description.trim().length < 10}
          style={styles.submitButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function createReportProblemStyles(c: ColorPalette) {
  return {
    container: { flex: 1, backgroundColor: c.background },
    header: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: spacing.lg,
      backgroundColor: c.primary,
    },
    headerTitle: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.surface,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    content: { flex: 1, padding: spacing.lg },
    section: { marginBottom: spacing.xl },
    label: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.textDark,
      marginBottom: spacing.sm,
    },
    textArea: {
      minHeight: 120,
      padding: spacing.md,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: borderRadius.sm,
      fontSize: typography.sizes.md,
      color: c.textDark,
      textAlignVertical: 'top' as const,
    },
    hint: {
      fontSize: typography.sizes.xs,
      color: c.textLight,
      marginTop: spacing.xs,
    },
    hintLabel: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginBottom: spacing.xs,
    },
    input: {
      padding: spacing.md,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: borderRadius.sm,
      fontSize: typography.sizes.md,
      color: c.textDark,
    },
    addPhotoButton: {
      borderWidth: 2,
      borderColor: c.border,
      borderStyle: 'dashed' as const,
      borderRadius: borderRadius.md,
      padding: spacing.xl,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      backgroundColor: c.surface,
    },
    addPhotoIcon: { fontSize: 48, marginBottom: spacing.sm },
    addPhotoText: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.textDark,
      marginBottom: spacing.xs,
    },
    addPhotoHint: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
    },
    imageContainer: { marginTop: spacing.sm },
    previewImage: {
      width: '100%',
      height: 200,
      borderRadius: borderRadius.md,
      marginBottom: spacing.md,
      backgroundColor: c.background,
    },
    imageActions: {
      flexDirection: 'row' as const,
      gap: spacing.md,
    },
    imageButton: {
      flex: 1,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: borderRadius.md,
      backgroundColor: c.primary,
      alignItems: 'center' as const,
    },
    removeButton: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.error,
    },
    imageButtonText: {
      color: c.surface,
      fontWeight: '600' as const,
      fontSize: typography.sizes.sm,
    },
    removeButtonText: { color: c.error },
    submitButton: {
      marginTop: spacing.md,
      marginBottom: spacing.xl,
    },
  };
}
