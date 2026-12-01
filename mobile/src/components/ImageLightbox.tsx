import React from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';

interface ImageLightboxProps {
  visible: boolean;
  imageUrl: string;
  title: string;
  onClose: () => void;
}

export function ImageLightbox({ visible, imageUrl, title, onClose }: ImageLightboxProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color="#FFFFFF" />
          </Pressable>
        </View>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          maximumZoomScale={3}
          minimumZoomScale={1}
          centerContent
        >
          <Image source={{ uri: imageUrl }} style={styles.fullImage} resizeMode="contain" />
        </ScrollView>
        <Text style={styles.hint}>Pinch or tap close to return</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(6, 12, 24, 0.96)',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    marginRight: 12,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  fullImage: {
    width: '100%',
    height: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  hint: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
  },
});
