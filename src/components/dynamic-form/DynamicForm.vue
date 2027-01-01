<script setup lang="ts">
import { computed } from 'vue'
import type { FieldMeta } from '@/types/api'

const props = withDefaults(
  defineProps<{
    fields: FieldMeta[]
    disabled?: boolean
    labelWidth?: string
  }>(),
  { disabled: false, labelWidth: '110px' },
)

const model = defineModel<Record<string, unknown>>({ required: true })

const visibleFields = computed(() => props.fields.filter((field) => field.permission !== 'HIDDEN'))

function editable(field: FieldMeta): boolean {
  return !props.disabled && field.permission !== 'R' && field.permission !== 'HIDDEN'
}

function textValue(field: FieldMeta): string {
  const value = model.value[field.fieldKey]
  return value === null || value === undefined ? '' : String(value)
}

function listValue(field: FieldMeta): string[] {
  const value = model.value[field.fieldKey]
  return Array.isArray(value) ? value.map((item) => String(item)) : []
}

function numberValue(field: FieldMeta): number | undefined {
  const value = model.value[field.fieldKey]
  if (value === null || value === undefined || value === '') return undefined
  const parsed = Number(value)
  return Number.isNaN(parsed) ? undefined : parsed
}

function boolValue(field: FieldMeta): boolean {
  const value = model.value[field.fieldKey]
  return value === true || value === 'true'
}

function setValue(field: FieldMeta, value: unknown): void {
  model.value = { ...model.value, [field.fieldKey]: value }
}

function dateType(field: FieldMeta): 'date' | 'datetime' {
  return field.widgetType === 'DATE' ? 'date' : 'datetime'
}

function dateFormat(field: FieldMeta): string {
  return field.widgetType === 'DATE' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'
}
</script>

<template>
  <el-form :label-width="labelWidth" class="dynamic-form">
    <el-form-item
      v-for="field in visibleFields"
      :key="field.fieldKey"
      :label="field.label"
      :required="field.required"
    >
      <el-input
        v-if="field.widgetType === 'TEXT'"
        :model-value="textValue(field)"
        :disabled="!editable(field)"
        :maxlength="field.maxLength ?? undefined"
        :placeholder="`请输入${field.label}`"
        @update:model-value="(value: string) => setValue(field, value)"
      />
      <el-input
        v-else-if="field.widgetType === 'TEXTAREA'"
        type="textarea"
        :rows="4"
        :model-value="textValue(field)"
        :disabled="!editable(field)"
        :maxlength="field.maxLength ?? undefined"
        :placeholder="`请输入${field.label}`"
        @update:model-value="(value: string) => setValue(field, value)"
      />
      <el-select
        v-else-if="field.widgetType === 'SELECT'"
        :model-value="textValue(field)"
        :disabled="!editable(field)"
        clearable
        :placeholder="`请选择${field.label}`"
        @update:model-value="(value: string) => setValue(field, value ?? '')"
      >
        <el-option
          v-for="option in field.options"
          :key="option.code"
          :label="option.label"
          :value="option.code"
        />
      </el-select>
      <el-select
        v-else-if="field.widgetType === 'MULTI_SELECT'"
        multiple
        :model-value="listValue(field)"
        :disabled="!editable(field)"
        clearable
        :placeholder="`请选择${field.label}`"
        @update:model-value="(value: string[]) => setValue(field, value)"
      >
        <el-option
          v-for="option in field.options"
          :key="option.code"
          :label="option.label"
          :value="option.code"
        />
      </el-select>
      <el-date-picker
        v-else-if="field.widgetType === 'DATE' || field.widgetType === 'DATETIME'"
        :type="dateType(field)"
        :model-value="textValue(field)"
        :disabled="!editable(field)"
        :value-format="dateFormat(field)"
        :placeholder="`请选择${field.label}`"
        @update:model-value="(value: string | null) => setValue(field, value ?? '')"
      />
      <el-input-number
        v-else-if="field.widgetType === 'NUMBER'"
        :model-value="numberValue(field)"
        :disabled="!editable(field)"
        controls-position="right"
        @update:model-value="(value: number | undefined) => setValue(field, value)"
      />
      <el-switch
        v-else-if="field.widgetType === 'SWITCH'"
        :model-value="boolValue(field)"
        :disabled="!editable(field)"
        @update:model-value="(value: boolean) => setValue(field, value)"
      />
      <el-input
        v-else
        :model-value="textValue(field)"
        :disabled="!editable(field)"
        :placeholder="`请输入${field.label}`"
        @update:model-value="(value: string) => setValue(field, value)"
      />
    </el-form-item>
  </el-form>
</template>

<style scoped lang="scss">
.dynamic-form {
  max-width: 760px;
}
</style>
