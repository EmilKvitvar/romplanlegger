// Lager app-ikonene fra public/logo.svg: npm run icons
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

const sand = '#EFE6D6';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: sand } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: sand } },
  },
  images: ['public/logo.svg'],
});
