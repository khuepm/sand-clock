# Sand Clock

Animation bàn cát động học (kinetic sand table) chạy trên React Native, dựng bằng `react-native-svg`.

Diễn tiến animation:

1. Một đĩa cát tròn hiện ra (gradient + hạt cát + các vòng mờ).
2. Các kim đồng hồ xuất hiện từ tâm, đầu mỗi kim là một viên bi kim loại tròn nguyên khối.
3. Các kim quay với tốc độ khác nhau, bi trôi ra/vào theo bán kính, để lại các vệt rãnh trên cát và vệt cũ mờ dần (cát "tự lành").

## Chạy thử

```bash
npm install
npm start
```

Quét QR bằng Expo Go (iOS/Android), hoặc:

```bash
npm run web      # chạy trên trình duyệt
npm run android  # máy ảo / thiết bị Android
npm run ios      # máy ảo iOS (macOS)
```

## Dùng trong app có sẵn

Chỉ cần copy `src/SandClockAnimation.tsx` và cài `react-native-svg`:

```tsx
import SandClockAnimation from './src/SandClockAnimation';

<SandClockAnimation size={350} />
```

## Tuỳ chỉnh

Trong `src/SandClockAnimation.tsx`:

- `HANDS`: số kim, tốc độ quay (`speed`), tốc độ trôi bán kính (`radialSpeed`), cỡ bi (`ballR`).
- `MAX_TRAIL`: độ dài vệt cát giữ lại (vệt cũ tự biến mất).
- `HANDS_DELAY` / `HANDS_FADE`: thời điểm và thời gian kim hiện ra.
- Gradient `sand` / `metal` trong `Defs`: màu cát và chất liệu kim loại.
