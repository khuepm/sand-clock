import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import SandClockAnimation from './src/SandClockAnimation';

export default function App() {
  const { width, height } = useWindowDimensions();
  const size = Math.min(width, height) * 0.92;

  return (
    <View style={styles.container}>
      <SandClockAnimation size={size} />
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
