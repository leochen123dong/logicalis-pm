/**
 * PhotoUpload — grid of captured photos with a "take new" tile. New
 * photos are returned as `file://` URIs; the parent is responsible
 * for uploading them (or queueing them for offline upload). Photos
 * are stored as base64 in the offline queue so they survive an app
 * restart.
 */
import * as ImagePicker from 'expo-image-picker';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Alert } from 'react-native';

export interface PhotoUploadProps {
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  /** Maximum number of photos (default 5). */
  max?: number;
  /** Allow picking from the library as well as the camera. */
  allowLibrary?: boolean;
}

export function PhotoUpload({
  photos,
  onPhotosChange,
  max = 5,
  allowLibrary = true,
}: PhotoUploadProps) {
  const ensurePermission = async (source: 'camera' | 'library') => {
    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('需要相机权限', '请在系统设置中允许使用相机');
        return false;
      }
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('需要相册权限', '请在系统设置中允许访问相册');
        return false;
      }
    }
    return true;
  };

  const capture = async () => {
    if (!(await ensurePermission('camera'))) return;
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: false,
      // Keep the EXIF GPS tag so the API can geotag the photo at
      // upload time. expo-image-picker preserves it by default.
      exif: true,
    });
    if (!result.canceled && result.assets[0]) {
      onPhotosChange([...photos, result.assets[0].uri]);
    }
  };

  const pick = async () => {
    if (!(await ensurePermission('library'))) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsMultipleSelection: true,
      selectionLimit: max - photos.length,
    });
    if (!result.canceled) {
      onPhotosChange([...photos, ...result.assets.map((a) => a.uri)]);
    }
  };

  const remove = (index: number) => {
    onPhotosChange(photos.filter((_, i) => i !== index));
  };

  return (
    <View style={styles.grid}>
      {photos.map((uri, i) => (
        <View key={`${uri}-${i}`} style={styles.tile}>
          <Image source={{ uri }} style={styles.image} />
          <Pressable style={styles.removeButton} onPress={() => remove(i)} hitSlop={8}>
            <Ionicons name="close-circle" size={20} color="#FF4D4F" />
          </Pressable>
        </View>
      ))}
      {photos.length < max && (
        <Pressable style={styles.addTile} onPress={capture}>
          <Ionicons name="camera" size={24} color="#0050B3" />
          <Text style={styles.addText}>拍照</Text>
        </Pressable>
      )}
      {photos.length < max && allowLibrary && (
        <Pressable style={[styles.addTile, styles.libraryTile]} onPress={pick}>
          <Ionicons name="images" size={24} color="#0050B3" />
          <Text style={styles.addText}>相册</Text>
        </Pressable>
      )}
      <Text style={styles.helper}>
        {photos.length} / {max} 张
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: 80, height: 80, borderRadius: 8, position: 'relative' },
  image: { width: '100%', height: '100%', borderRadius: 8 },
  removeButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  addTile: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#0050B3',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  libraryTile: { borderColor: '#8C8C8C' },
  addText: { fontSize: 11, color: '#0050B3', marginTop: 2 },
  helper: { fontSize: 11, color: '#8C8C8C', alignSelf: 'center', width: '100%', marginTop: 4 },
});
