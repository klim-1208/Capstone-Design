import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  // @huggingface/transformers는 ONNX Runtime Web의 WASM 자산을 포함하고 있어
  // Vite의 의존성 사전 번들링에서 제외해야 504 Outdated Optimize Dep 오류가 발생하지 않습니다.
  optimizeDeps: {
    exclude: ['@huggingface/transformers'],
  },
})
