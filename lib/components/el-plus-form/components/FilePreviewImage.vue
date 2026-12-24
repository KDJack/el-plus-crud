<template>
  <!-- 指定了挂载容器：查看器自身是 fixed 全屏层，这里 teleport 进容器、外包一层宿主把它改成绝对定位铺满容器（遮罩只罩容器）。
       v-if 带上 modelValue：Teleport 的目标只在挂载那一刻解析，容器晚于表单进文档时（同一批挂载的路由页、弹窗）提前解析会落空，
       之后点图片也出不来；打开时才挂载，容器必然已在文档里 -->
  <Teleport v-if="appendTo && modelValue" :to="appendTo">
    <div class="el-plus-file-preview-host">
      <el-image-viewer :initial-index="initialIndex" :url-list="urlList" :teleported="false" @close="emit('update:modelValue', false)" />
    </div>
  </Teleport>
  <el-image-viewer v-else-if="modelValue" :initial-index="initialIndex" :url-list="urlList" teleported @close="emit('update:modelValue', false)" />
</template>

<script lang="ts">
export default {
  name: 'FilePreviewImage',
  inheritAttrs: false,
  customOptions: {}
}
</script>
<script lang="ts" setup>
/**
 * 图片预览（ElPlusFormFile / ElPlusFormUpload 共用）：默认 teleported 挂 body 全屏（原行为）；
 * appendTo 指定容器时与 FilePreviewDrawer 的容器内预览对齐 —— 收进容器、遮罩只罩容器（容器需自带定位）
 */
import { nextTick, watch } from 'vue'

const props = defineProps<{
  modelValue?: boolean
  urlList: string[]
  initialIndex?: number
  appendTo?: string | HTMLElement
}>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()

// el-image-viewer 内部固定调 useLockscreen，没有「不锁滚动」的开关：容器模式下等它把 body 锁上后手动撤掉，
// 否则遮罩只罩容器、页面滚动却被锁住（与抽屉的 lock-scroll=false 不一致）。
// 打开前 body 已被别的弹层锁着时不动（锁不是自己的）；关闭时 Element Plus 自己会复原。
const BODY_LOCK_CLASS = 'el-popup-parent--hidden'
watch(
  () => props.modelValue,
  async (val) => {
    const { body } = document
    if (!val || !props.appendTo || body.classList.contains(BODY_LOCK_CLASS)) return
    const width = body.style.width
    // 查看器在 onMounted 里才置 visible，锁要到本轮 flush 收尾才加上，等一拍再撤
    await nextTick()
    body.classList.remove(BODY_LOCK_CLASS)
    body.style.width = width
  }
)
</script>

<style lang="scss">
// 容器内预览：宿主绝对定位铺满容器，查看器根节点（element-plus 的 fixed 全屏层）改为绝对定位铺满宿主。
// 不 scoped：规则要作用到 element-plus 的 .el-image-viewer__wrapper
.el-plus-file-preview-host {
  position: absolute;
  inset: 0;

  .el-image-viewer__wrapper {
    position: absolute;
  }
}
</style>
