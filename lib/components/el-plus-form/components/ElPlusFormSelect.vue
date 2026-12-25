<template>
  <el-select v-if="isInit" ref="selectRef" class="el-plus-form-select" :class="desc.class" :style="desc.style" :disabled="disabled" v-bind="attrs" v-model="currentValue" :loading="loading" v-on="onEvents">
    <template v-for="(option, i) in options" :key="i">
      <el-option v-if="option && option.value" v-bind="option">
        <div class="el-plus-form-select-options">
          <span>{{ option.label || option.l }}</span>
          <div v-if="desc.optionTip">{{ tip(option) }}</div>
        </div>
      </el-option>
    </template>
    <!-- 远程场景接管空态：el-select 在「远程 + 输入框为空 + 无选项」时默认不渲染任何空态 -->
    <template v-if="desc.remote" #empty>{{ emptyText }}</template>
  </el-select>
</template>
<script lang="ts">
export default {
  name: 'ElPlusFormSelect',
  inheritAttrs: false,
  typeName: 'select',
  customOptions: {}
}
</script>
<script lang="ts" setup>
import { ref, reactive, computed, onBeforeMount, useAttrs, watch, inject, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { getAttrs } from '../mixins'
import { isEqual, isPromiseLike } from '../../../util'
import { ICRUDConfig } from '../../../../types'
import { useVModel } from '@vueuse/core'

const lodash = inject('lodash') as any
const defaultConf = inject('defaultConf') as ICRUDConfig
const globalData = inject('globalData') as any

const props = withDefaults(
  defineProps<{
    modelValue?: number | string | Array<string>
    loading?: boolean
    field?: string
    desc: { [key: string]: any }
    formData: { [key: string]: any }
    rowIndex?: number
    disabled?: boolean
  }>(),
  {
    desc: () => ({})
  }
)
const emits = defineEmits(['update:modelValue'])
const currentValue = useVModel(props, 'modelValue', emits)

const attrs = ref({} as any)
const selectRef = ref()
const options = reactive([] as any[])
// remote 场景 options 易变（focus 重查/clear 整体替换），选中瞬间 options.find(item.value===currentValue)
// 可能落空，致 on.change 第二参 undefined。维护历史 option 累计映射，find 失败时回退，保证第二参稳定。
const optionMap = new Map<any, any>()
const oldQuery = ref(null) as any
const remoteLoading = ref(0)
let remoteSeq = 0
const tempAttr = { clearable: true, ...useAttrs() } as any
const isInit = ref(false)
const isClear = ref(false)

if (props.desc.allowCreate) {
  tempAttr.filterable = true
}

// 如果是远程加载
if (props.desc.remote) {
  tempAttr.remote = true
  tempAttr.filterable = true
  tempAttr.remoteShowSuffix = true
  tempAttr.loadingText = '数据查询中...'
  tempAttr.remoteMethod = async (query: string) => {
    if (query !== undefined && query !== null && query !== '') {
      await queryOptionsFn(query)
    }
  }
}

/**
 * 这里单独处理下事件
 */
const onEvents = computed(() => {
  const tempOn = {} as any
  if (props.desc?.on) {
    Object.keys(props.desc.on).map((key: string) => {
      tempOn[key] = () => {
        nextTick(() => {
          const values = props.desc?.multiple ? options.filter((item) => Array.isArray(currentValue.value) && currentValue.value.find((id: any) => item.value === id)) : options.find((item) => item.value === currentValue.value) || optionMap.get(currentValue.value)
          props.desc.on[key](props.formData || {}, values, props.rowIndex)
        })
      }
    })
  }
  // 选中候选项后自动失焦（仅 filterable 单选；多选下拉需保持展开连续选择）
  const userChange = tempOn.change
  tempOn.change = () => {
    if (attrs.value.filterable && !attrs.value.multiple) blurIfFilterable()
    userChange?.()
  }
  // 这里要判断下数据清空
  tempOn.clear = clear
  // 这里重写一下失去焦点事件
  const focusFn = () => {
    isClear.value = true
    props.desc?.on?.focus && typeof props.desc?.on?.focus === 'function' && props.desc.on.focus()
    oldQuery.value = null
    // 这里重新查询一次
    if (props.desc.remote) {
      queryOptionsFn('')
    }
  }
  tempOn.focus = focusFn
  return tempOn
})

// 这里处理下tip
const tip = computed(() => (optionItem: any) => {
  return props.desc.optionTip(optionItem)
})

/**
 * 远程场景空态文案：查询中 / 初始化无数据 / 关键词未匹配
 */
const emptyText = computed(() => {
  if (props.loading || remoteLoading.value > 0) return '数据查询中...'
  return oldQuery.value ? `未找到与“${oldQuery.value}”相关的数据，请换个关键词试试` : '暂无可选数据，可输入关键词搜索'
})

/**
 * 真正远程查询的方法
 * @param query
 */
async function queryOptionsFn(query: string) {
  if (oldQuery.value !== query) {
    oldQuery.value = query
    // 计数而非布尔：并发请求全部返回后才算查询结束
    const seq = ++remoteSeq
    remoteLoading.value++
    try {
      const result = await props.desc.remote(query)
      // 只采纳最后一次查询：聚焦时的空关键词查询较慢，晚到会覆盖已输入关键词的结果
      if (seq === remoteSeq) options.splice(0, options.length, ...result)
    } finally {
      remoteLoading.value--
    }
    if (query === '') {
      // 判断是否有默认选项
      if (!isClear.value) {
        initDefault()
      }
    }
  }
}

/**
 * 初始化默认项
 */
function initDefault() {
  if (oldQuery.value === null && props.desc.defaultKey) {
    let defaultValue = props.formData[props.desc.defaultKey.value]
    if (!Array.isArray(defaultValue)) defaultValue = [defaultValue]
    let defaultLabel = props.formData[props.desc.defaultKey.label]
    if (!Array.isArray(defaultLabel)) defaultLabel = [defaultLabel]

    if (defaultValue.length <= 0 || defaultValue.length !== defaultLabel.length) return
    // 遍历
    defaultValue.map((val: any, i: number) => {
      if (val) {
        // 这里需要判断下默认值是否已经出现在了options中，如果存在，则需要删除
        const index = options.findIndex((item) => item.value === val)
        if (index >= 0) {
          options.splice(index, 1)
        }
        options.unshift({ value: val, label: defaultLabel[i], dataItem: lodash.cloneDeep(props.formData) })
      }
    })
  }
}

/**
 * filterable 选中/清空后自动失焦，避免光标滞留输入框导致再次点击下拉无效
 */
function blurIfFilterable() {
  if (attrs.value.filterable) nextTick(() => selectRef.value?.blur())
}

function clear() {
  isClear.value = true
  props.desc?.on?.clear && typeof props.desc?.on?.clear === 'function' && props.desc.on.clear()
  oldQuery.value = null
  // 只有远程查询的才清空
  if (props.desc.remote) {
    options.splice(0, options.length)
  }
  // 清空后自动失焦（单选多选都处理）
  blurIfFilterable()
}

onBeforeMount(async () => {
  tempAttr.remote = !!props.desc.remote
  attrs.value = await getAttrs(props, tempAttr)
  attrs.value.remote = !!props.desc.remote
  delete attrs.value.disabled
  delete attrs.value.options
  isInit.value = true
})

watch(
  () => props.desc.options,
  async (data: any) => {
    if (typeof data === 'string') {
      // 从全局数据中获取options
      options.splice(0, options.length, ...(globalData[data] || []))
    } else if (typeof data === 'function') {
      const result = data(props.formData || {})
      if (isPromiseLike<any>(result)) {
        options.splice(0, options.length, ...(await result))
      } else {
        options.splice(0, options.length, ...result)
      }
    } else if (Array.isArray(data)) {
      if (data && options && !isEqual(data, options)) {
        options.splice(0, options.length, ...data)
      }
    } else {
      options.splice(0, options.length)
    }
  },
  { immediate: true }
)

watch(
  () => currentValue.value,
  (val: any) => {
    if (attrs.value.allowCreate) {
      if (val && Array.isArray(val) && (val as Array<any>).some((item) => typeof item === 'string' && item.length > (defaultConf.form?.leng?.input || 20))) {
        ElMessage.warning('最大长度为： ' + (defaultConf.form?.leng?.input || 20))
        currentValue.value = (val as Array<string>).filter((item) => typeof item !== 'string' || item.length <= (defaultConf.form?.leng?.input || 20))
      }
    }
    // 处理一下默认值
    initDefault()
  },
  { immediate: true }
)

// 维护历史 option 累计映射（remote 每次返回都累加），find 落空时供 on.change 第二参回退
watch(
  options,
  (arr: any[]) => {
    arr.forEach((item: any) => {
      if (item && item.value !== undefined && item.value !== null) optionMap.set(item.value, item)
    })
  },
  { flush: 'sync' } // splice 后同步更新，确保先于 change 的 nextTick 回调
)

defineExpose({ field: props.field, clear })
</script>
<style lang="scss">
.el-plus-form-select-options {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  & > div {
    // text-align: right;
    color: var(--el-text-color-placeholder);
    max-width: 40%;
    font-size: 12px;
    word-break: break-all;
  }
}
.el-select-dropdown__item {
  height: auto;
  white-space: break-spaces;
}
</style>
