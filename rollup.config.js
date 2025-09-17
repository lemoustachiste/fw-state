import typescript from '@rollup/plugin-typescript';

export default {
  input: "src/index.ts",
  output: [
    {
      file: "dist/fw-state.js",
      format: "esm"
    },
    {
      file: "dist/fw-state-cjs.js",
      format: "cjs"
    }
  ],
  plugins: [
    typescript()
  ]
};
