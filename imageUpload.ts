import * as ImagePicker from 'expo-image-picker';
import { CLOUDINARY_CONFIG } from './cloudinaryConfig';

export const pickImage = async () => {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    alert('Permission needed to access photos!!');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.All,
    allowsEditing: true,
    quality: 0.8,
  });
  if (result.canceled) return null;
  return result.assets[0];
};

export const uploadToCloudinary = async (uri: string, type = 'image') => {
  try {
    const formData = new FormData();
    formData.append('file', {
      uri,
      type: type === 'video' ? 'video/mp4' : 'image/jpeg',
      name: type === 'video' ? 'upload.mp4' : 'upload.jpg',
    } as any);
    formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/${type}/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const data = await response.json();
    console.log('Cloudinary response:', JSON.stringify(data));

    if (!data.secure_url) {
      console.error('Cloudinary error:', data);
      throw new Error(data.error?.message || 'Upload failed');
    }

    return data.secure_url;
  } catch (error) {
    console.error('Upload error:', error);
    throw error;
  }
};