import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { MapPin, Search, X } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { Radius, Spacing } from '@/src/constants/theme';

export interface PickedLocation {
  lat: number;
  lng: number;
  formattedAddress?: string;
}

interface OsmAddressPickerModalProps {
  visible: boolean;
  initialLat?: number;
  initialLng?: number;
  onClose: () => void;
  onConfirm: (loc: PickedLocation) => void;
}

export function OsmAddressPickerModal({
  visible,
  initialLat = 19.076,
  initialLng = 72.8777,
  onClose,
  onConfirm,
}: OsmAddressPickerModalProps) {
  const { colors } = useTheme();
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [pickedLabel, setPickedLabel] = useState('');

  const mapHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const map = L.map('map').setView([${coords.lat}, ${coords.lng}], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    let marker = L.marker([${coords.lat}, ${coords.lng}], { draggable: true }).addTo(map);

    function emit(lat, lng) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ lat, lng }));
    }
    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      emit(e.latlng.lat, e.latlng.lng);
    });
    marker.on('dragend', function(e) {
      const p = e.target.getLatLng();
      emit(p.lat, p.lng);
    });
  </script>
</body>
</html>`;

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data) as { lat: number; lng: number };
      if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
        setCoords({ lat: Number(parsed.lat.toFixed(6)), lng: Number(parsed.lng.toFixed(6)) });
      }
    } catch {
      // Ignore malformed messages
    }
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    try {
      const geoapifyKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY?.trim();
      if (geoapifyKey) {
        const res = await fetch(
          `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(q)}&limit=1&apiKey=${geoapifyKey}`
        );
        const json = await res.json();
        const feat = json?.features?.[0];
        if (feat) {
          const [lng, lat] = feat.geometry.coordinates;
          setCoords({ lat, lng });
          setPickedLabel(feat.properties?.formatted || q);
          return;
        }
      }
      // Fallback: OpenStreetMap Nominatim
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
        { headers: { 'User-Agent': 'CalifncoPureWaterApp/1.0' } }
      );
      const list = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (list?.[0]) {
        setCoords({ lat: parseFloat(list[0].lat), lng: parseFloat(list[0].lon) });
        setPickedLabel(list[0].display_name);
      }
    } catch {
      // Allow manual pin fallback if network lookup fails
    } finally {
      setSearching(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
          <View style={styles.headerTitleRow}>
            <MapPin size={20} color={colors.primary} />
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Pin Delivery Location (OSM)
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={colors.text} />
          </Pressable>
        </View>

        <View style={[styles.searchRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search area, city, or pincode..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.searchInput,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.background,
              },
            ]}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <Pressable
            onPress={handleSearch}
            disabled={searching}
            style={[styles.searchBtn, { backgroundColor: colors.primary }]}
          >
            {searching ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Search size={18} color={colors.white} />
            )}
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          <WebView
            key={`${coords.lat}-${coords.lng}`}
            source={{ html: mapHtml }}
            onMessage={handleMessage}
            javaScriptEnabled
            domStorageEnabled
            style={{ flex: 1 }}
          />
        </View>

        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Text style={[styles.coordText, { color: colors.textMuted }]} numberOfLines={2}>
            {pickedLabel
              ? `${pickedLabel} (${coords.lat}, ${coords.lng})`
              : `Selected Pin: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)} — Tap map to adjust`}
          </Text>
          <Pressable
            onPress={() => onConfirm({ ...coords, formattedAddress: pickedLabel || undefined })}
            style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.confirmText, { color: colors.white }]}>Confirm Location</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  closeBtn: { padding: 4 },
  searchRow: {
    flexDirection: 'row',
    padding: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: 1,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 42,
    fontSize: 14,
  },
  searchBtn: {
    width: 44,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  coordText: { fontSize: 12 },
  confirmBtn: {
    paddingVertical: 13,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  confirmText: { fontSize: 15, fontWeight: '700' },
});
