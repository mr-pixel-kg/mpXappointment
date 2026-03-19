import { defineConfig } from 'vite';
import { resolve } from 'path';

const outDir = resolve(__dirname, '../runtime/public/embed');

export default defineConfig(({ mode }) => {
  const isWidget = mode === 'widget';

  return {
    build: {
      outDir,
      emptyOutDir: false,
      target: 'es2020',
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: true,
        },
      },
      lib: {
        entry: isWidget
          ? resolve(__dirname, 'widget/index.ts')
          : resolve(__dirname, 'sdk/index.ts'),
        formats: ['iife'],
        name: isWidget ? 'MpxappointmentBookingWidget' : 'MpxappointmentBooking',
        fileName: () =>
          isWidget ? 'mpxappointment-booking-widget.js' : 'mpxappointment-booking-embed.js',
      },
    },
  };
});
