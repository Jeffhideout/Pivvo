import * as ImagePicker from 'expo-image-picker';
import { CLOUDINARY_CONFIG } from './cloudinaryConfig';

export const pickImage = async () => {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      alert('Permission needed to access photos!');
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (result.canceled) return null;

    const asset = result.assets[0];
    return asset;
  } catch (error) {
    console.error('pickImage error:', error);
    return null;
  }
};

export const uploadToCloudinary = async (uri: string, type = 'image') => {
  try {
    console.log('Uploading to Cloudinary, uri type:', typeof uri, 'uri:', uri?.slice?.(0, 50));

    // Make sure uri is a string
    const uriString = typeof uri === 'string' ? uri : (uri as any)?.uri || String(uri);

    if (!uriString || uriString === 'undefined' || uriString === '[object Object]') {
      throw new Error('Invalid URI provided to uploadToCloudinary');
    }

    const cloudName = CLOUDINARY_CONFIG.cloudName;
    const uploadPreset = CLOUDINARY_CONFIG.uploadPreset;
    const resourceType = type === 'video' ? 'video' : 'image';
    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

    // For web (data: URLs or blob URLs)
    if (uriString.startsWith('data:') || uriString.startsWith('blob:') || uriString.startsWith('http')) {
      const formData = new FormData();
      formData.append('upload_preset', uploadPreset);

      if (uriString.startsWith('data:')) {
        // Convert base64 to blob
        const response = await fetch(uriString);
        const blob = await response.blob();
        formData.append('file', blob, type === 'video' ? 'upload.mp4' : 'upload.jpg');
      } else if (uriString.startsWith('blob:')) {
        const response = await fetch(uriString);
        const blob = await response.blob();
        formData.append('file', blob, type === 'video' ? 'upload.mp4' : 'upload.jpg');
      } else {
        formData.append('file', uriString);
      }

      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      console.log('Cloudinary response:', JSON.stringify(data));

      if (!data.secure_url) {
        throw new Error(data.error?.message || 'Upload failed - no secure_url returned');
      }

      return data.secure_url;
    }

    // For mobile (file:// URIs)
    const formData = new FormData();
    formData.append('file', {
      uri: uriString,
      type: type === 'video' ? 'video/mp4' : 'image/jpeg',
      name: type === 'video' ? 'upload.mp4' : 'upload.jpg',
    } as any);
    formData.append('upload_preset', uploadPreset);

    const response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    console.log('Cloudinary response:', JSON.stringify(data));

    if (!data.secure_url) {
      throw new Error(data.error?.message || 'Upload failed - no secure_url returned');
    }

    return data.secure_url;
  } catch (error) {
    console.error('Upload error:', error);
    throw error;
  }
};