/**
 * Camera-based barcode / QR scanner. Uses `expo-camera`'s `CameraView`
 * with built-in barcode detection — no need for the now-deprecated
 * `expo-barcode-scanner` package. Supports QR, code128, code39, EAN
 * family and UPC.
 *
 * The component is "controlled": the parent supplies an `onScan`
 * callback. When a code is scanned we immediately pause scanning
 * (`onScan` should navigate away or set `paused` to true) to prevent
 * duplicate events.
 */
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';

export interface BarcodeScannerProps {
  onScan: (code: string, type: string) => void;
  paused?: boolean;
  /** Optional overlay reticle. */
  showReticle?: boolean;
  /** Friendly hint text below the reticle. */
  hint?: string;
}

export function BarcodeScanner({
  onScan,
  paused,
  showReticle = true,
  hint = '将条码 / 二维码对准取景框',
}: BarcodeScannerProps) {
  const [permission, requestPermission] = useCameraPermissions();

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text>正在初始化相机…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Ionicons name="lock-closed" size={48} color="#8C8C8C" />
        <Text style={styles.permissionTitle}>需要相机权限</Text>
        <Text style={styles.permissionHint}>扫描资产条码以查看设备信息</Text>
        <Pressable
          style={styles.permissionButton}
          onPress={() => {
            void requestPermission();
          }}
        >
          <Text style={styles.permissionButtonText}>授予权限</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['qr', 'code128', 'code39', 'ean13', 'ean8', 'upc_a', 'upc_e'],
        }}
        onBarcodeScanned={
          paused
            ? undefined
            : ({ data, type }) => {
                onScan(data, String(type));
              }
        }
      />
      {showReticle && (
        <View style={styles.reticleWrap} pointerEvents="none">
          <View style={styles.reticle} />
          <Text style={styles.hint}>{hint}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F5F5',
    padding: 24,
    gap: 8,
  },
  permissionTitle: { fontSize: 20, fontWeight: '600', marginTop: 16 },
  permissionHint: { color: '#8C8C8C', textAlign: 'center' },
  permissionButton: {
    marginTop: 24,
    backgroundColor: '#0050B3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: { color: '#FFFFFF', fontWeight: '600' },
  reticleWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticle: {
    width: 240,
    height: 240,
    borderColor: '#0050B3',
    borderWidth: 3,
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  hint: {
    color: '#FFFFFF',
    marginTop: 24,
    fontSize: 14,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
