import {defineConfig} from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/server.ts'],
  format: ['esm', 'cjs'],
  unbundle: true,
  clean: true,
  dts: true,
  checks: {
    moduleLevelDirective: false,
  },
  deps: {
    neverBundle: ['react', 'react/jsx-runtime', '@so/model', '@chakra-ui/react', '@emotion/react'],
  },
});
