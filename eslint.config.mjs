// 网上问题管理系统 · 前端 ESLint 10 Flat Config
// 【改这里】业务自定义规则、组件命名规则
import eslintPluginVue from 'eslint-plugin-vue'
import eslintConfigPrettier from 'eslint-config-prettier'
import globals from 'globals'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'

export default defineConfigWithVueTs(
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**', '*.d.ts'] },
  eslintPluginVue.configs['flat/recommended'],
  vueTsConfigs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      // 页面组件允许使用 index.vue / detail.vue 等业务目录命名【改这里】
      'vue/multi-word-component-names': 'off',
      'vue/no-v-html': 'error',
      'no-var': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  // 必须放在末尾：关闭与 Prettier 冲突的格式规则，格式权归 Prettier
  eslintConfigPrettier,
)
