/**
 * SignaturePad — wraps `react-native-signature-canvas` and exposes a
 * `data: image/png;base64,...` URL through `onChange`. Used for the
 * customer sign-off when a ticket is resolved.
 */
import SignatureScreen, { type SignatureViewRef } from 'react-native-signature-canvas';
import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export interface SignaturePadProps {
  onChange: (signature: string | null) => void;
  height?: number;
  description?: string;
}

export function SignaturePad({ onChange, height = 220, description }: SignaturePadProps) {
  const ref = useRef<SignatureViewRef>(null);

  return (
    <View style={[styles.container, { height }]}>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      <SignatureScreen
        ref={ref}
        onOK={(sig) => onChange(sig)}
        onClear={() => onChange(null)}
        onEmpty={() => onChange(null)}
        webStyle={`
          .m-signature-pad { box-shadow: none; border: none; }
          .m-signature-pad--body { border: 1px dashed #BFBFBF; border-radius: 8px; }
          .m-signature-pad--footer { display: none; }
          body, html { width: 100%; height: 100%; }
        `}
        autoClear={false}
        descriptionText="客户签名"
        clearText="清除"
        confirmText="确认"
        androidHardwareAccelerationDisabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  description: { padding: 8, fontSize: 12, color: '#8C8C8C' },
});
