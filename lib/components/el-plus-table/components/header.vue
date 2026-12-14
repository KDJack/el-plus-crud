<template>
  <div class="el-plus-table-header-info">
    <template v-if="props.toolbar && Object.keys(props.toolbar || {}).length">
      <el-form :inline="true" class="el-plus-table-header-form" :style="{ justifyContent: !props.toolbar.formConfig && props.toolbar.btnRight ? 'flex-end' : 'space-between' }">
        <div v-if="props.toolbar.formConfig" class="el-plus-table-form-items">
          <ElPlusForm ref="elPlusFormRef" v-bind="formConfig" v-model="props.modelValue" :requestFn="handelQueryData" :showBtns="false" :isTable="true" :maxShowRowIndex="maxShowRowIndex">
            <template #row>
              <div class="table-header-form-btns">
                <el-button v-if="showCollapseBtn" :size="size" type="primary" link @click="toggleCollapse"
                  >{{ isCollapsed ? '展开' : '收起' }}筛选条件<el-icon class="el-icon--right"><ArrowDown v-if="isCollapsed" /><ArrowUp v-else /></el-icon
                ></el-button>
                <ElPlusFormBtn v-if="Object.keys(formConfig?.formDesc || {}).length" type="primary" :icon="Search" :loading="loading" :desc="{ label: '查询', on: { click: handelSearch }, size }" />
                <ElPlusFormBtn v-if="Object.keys(formConfig?.formDesc || {}).length" :desc="{ label: '重置', on: { click: handelReset }, size }" />
                <ElPlusTableSettingColumn ref="settingColumnRef" v-if="tbName" :tbName="tbName" :column="column || []" :size="size" />

                <!-- 布局 -->
                <el-radio-group v-if="layoutSelect" v-model="layoutType" style="margin-left: 12px; margin-right: 12px" @change="handelLayoutChange">
                  <el-radio-button label="card">
                    <el-icon><Menu /></el-icon>
                  </el-radio-button>
                  <el-radio-button label="list">
                    <el-icon><Expand /></el-icon>
                  </el-radio-button>
                </el-radio-group>

                <template v-for="(item, i) in headerBtns" :key="i">
                  <template v-if="getVIf(item)">
                    <template v-if="item.customize">
                      <component :is="item.elType" v-bind="item"></component>
                    </template>
                    <template v-else>
                      <ElPlusFormUpbtn v-if="item.elType === 'upload'" :desc="item" :loading="loading" />
                      <ElPlusFormBtn v-else :desc="item" :loading="loading" />
                    </template>
                  </template>
                </template>
                <!-- 导出按钮放最后 -->
                <template v-if="exportConf && exportConf.length">
                  <template v-for="(expBtn, i) in exportConf" :key="i">
                    <ElPlusFormBtn type="primary" v-if="getVIf(expBtn)" :desc="expBtn" />
                  </template>
                </template>
              </div>
            </template>
          </ElPlusForm>
        </div>
        <div v-else class="el-plus-table-header-btns" :style="{ 'min-width': isMobile() ? '100%' : headerBtns && headerBtns.length > 0 ? headerBtns.length * 110 + 'px' : '10px' }">
          <div class="el-plus-table-header-btn">
            <template v-for="(item, i) in headerBtns" :key="i">
              <template v-if="item.customize">
                <component :is="item.elType" v-bind="item"></component>
              </template>
              <template v-else>
                <ElPlusFormUpbtn v-if="item.elType === 'upload'" :desc="item" :loading="loading" />
                <ElPlusFormBtn v-else :desc="item" :loading="loading" />
              </template>
            </template>
          </div>
        </div>
      </el-form>
    </template>
    <!-- 如果这里有tbname, 则需要显示设置列按钮 -->
    <template v-else-if="!!tbName">
      <div class="el-plus-table-header-form">
        <div class="table-header-form-btns" style="margin-bottom: 16px">
          <ElPlusTableSettingColumn ref="settingColumnRef" v-if="tbName" :tbName="tbName" :column="column || []" :size="size" :showText="true" />
        </div>
      </div>
    </template>
  </div>
</template>
<script lang="ts" setup>
import { ref, computed, onMounted, nextTick, inject, watch } from 'vue'
import ElPlusTableSettingColumn from './settingColumn.vue'
import ElPlusFormBtn from '../../el-plus-form/components/ElPlusFormBtn.vue'
import ElPlusFormUpbtn from '../../el-plus-form/components/ElPlusFormUpbtn.vue'
import { isMobile, handelBtnType, mapToUrlStr, isPromiseLike } from '../../../util'
import { IBtnBack, ICRUDConfig, IColumnItem, ITableToolbar } from '../../../../types'
import { ElNotification } from 'element-plus'
import { Expand, Menu, Search } from '@element-plus/icons-vue'
import { ArrowDown, ArrowUp } from '@element-plus/icons-vue'

const defaultConf = inject('defaultConf') as ICRUDConfig

const emits = defineEmits(['query', 'reset', 'layoutChange'])
const props = withDefaults(
  defineProps<{
    modelValue?: { [key: string]: any } | {}
    column: Array<IColumnItem> | null
    tbName?: string
    toolbar?: ITableToolbar
    isDialog: boolean
    loading: boolean
    isShowRefresh: boolean
    size?: string
    queryDataFn?: Function
    layoutSelect?: boolean
    initLoad?: boolean
    isInitLoad?: boolean
    // cacheQuery返回恢复时回填的折叠状态初值
    defaultCollapsed?: boolean
    // cacheQuery返回恢复时回填的布局初值（DIYMain模式）
    defaultLayout?: string
  }>(),
  { tbName: '', isDialog: false, loading: false, isShowRefresh: true }
)

const elPlusFormRef = ref()
const settingColumnRef = ref()
const layoutType = ref('card')
const isCollapsed = ref(true)
const totalFormRows = ref(0)

// cacheQuery 返回恢复：初值可能在挂载后才送达（popstate 异步确认），用 immediate watch 兼容两种时序
watch(
  () => props.defaultCollapsed,
  (val) => {
    if (val !== undefined) isCollapsed.value = val
  },
  { immediate: true }
)
watch(
  () => props.defaultLayout,
  (val) => {
    if (val) layoutType.value = val
  },
  { immediate: true }
)

const headerBtns = computed(() => {
  const btns = [] as any[]
  if (props.toolbar && props.toolbar.btns) {
    props.toolbar.btns.map((item: any) => {
      btns.push({ ...handelBtnType(item), size: item.size || props.size })
    })
  }
  return btns
})

const formConfig = computed(() => {
  const tempConf = props.toolbar?.formConfig
  if (tempConf?.formDesc) {
    Object.values(tempConf?.formDesc).map((item) => {
      if (item.width) return
      let width = 300
      switch (item.type) {
        case 'daterange':
        case 'input':
        case 'area':
          width = 300
          break
      }
      item.width = width + 'px'
    })
  }
  return tempConf
})

const collapsedRowCount = computed(() => {
  return props.toolbar?.formConfig?.collapsedRows ?? 1
})

const showCollapseBtn = computed(() => {
  if (!props.toolbar?.collapsible && !props.toolbar?.formConfig?.collapsedRows) return false
  return totalFormRows.value > collapsedRowCount.value
})

const maxShowRowIndex = computed(() => {
  if (!props.toolbar?.collapsible && !props.toolbar?.formConfig?.collapsedRows) return -1
  if (!isCollapsed.value) return -1
  return collapsedRowCount.value
})

/**
 * 获取导出的按钮列表
 */
const exportConf = computed(() => {
  let tempExport = props.toolbar?.export || []
  if (tempExport && !Array.isArray(tempExport)) {
    tempExport = [tempExport]
  }
  if (tempExport?.length) {
    tempExport.map((item: any, i) => {
      item.label = item.label || `导出Excel ${i > 0 ? i : ''}`
      item.size = props.size
      item.mask = item.mask ?? true
      item.on = { click: (btnBack: IBtnBack) => handelDownload(btnBack, i) }
    })
    // { label: '导出Excel', size, disabled: exportConf?.disabled, mask: true, on: { click: handelDownload } }
  }
  return tempExport
})

function handelQueryData() {
  // 通知父类执行查询
  emits('query')
}

function handelLayoutChange(data: any) {
  emits('layoutChange', data)
}

/**
 * 解析并合并导出请求头：按传入顺序依次合并，靠后的覆盖靠前的同名项（导出项覆盖全局）；点击时现取，不缓存
 * headers 为对象时原样用，为方法时取其返回值（支持异步）；值为 undefined / null / 空串的项不带
 * @param headersList
 */
async function resolveExportHeaders(...headersList: Array<ICRUDConfig['headers']>): Promise<Record<string, any>> {
  const result: Record<string, any> = {}
  for (const headers of headersList) {
    const source: Record<string, any> = (typeof headers === 'function' ? await headers() : headers) || {}
    for (const key in source) {
      const value = source[key]
      if (value !== undefined && value !== null && value !== '') {
        // HTTP 头名不区分大小写，同一个头 set 两次浏览器会把值拼成 "a, b" 而不是覆盖：
        // 所以按小写比对，先删掉仅大小写不同的旧键再写入；键名保留原始写法（配的 X-App-Code 就按 X-App-Code 发）
        const oldKey = Object.keys(result).find((item) => item.toLowerCase() === key.toLowerCase())
        if (oldKey !== undefined) {
          delete result[oldKey]
        }
        result[key] = value
      }
    }
  }
  return result
}

/**
 * 下载
 * @param data
 */
async function handelDownload({ callBack }: IBtnBack, index: number) {
  try {
    await doDownload({ callBack }, index)
  } catch (e) {
    // 发起导出前的准备阶段（取数、取请求头、setRequestHeader 等）抛错：提示并收起按钮 loading
    // 不兜的话这里直接 reject，而 ElPlusFormBtn 不捕获，按钮会一直转圈且没有任何提示
    console.error('导出失败:', e)
    ElNotification({
      title: '导出失败',
      message: `下载失败（${(e as Error)?.message || '请求发起异常'}）`,
      type: 'error',
      position: 'top-right',
      duration: 6000
    })
    callBack && callBack()
  }
}

/**
 * 发起导出下载请求
 * @param data
 */
async function doDownload({ callBack }: IBtnBack, index: number) {
  const tempConf = exportConf.value[index]
  if (tempConf) {
    // 创建请求
    const xhr = new XMLHttpRequest()
    let url = tempConf.url || ''
    const method = tempConf.method || 'get'

    let postData = Object.assign({}, props.queryDataFn ? await props.queryDataFn() : {})

    if (typeof tempConf?.data === 'function') {
      // 如果有方法类型的判断，则需要启用动态监测
      const result = tempConf.data(postData)
      Object.assign(postData, isPromiseLike<any>(result) ? await result : result)
    } else {
      Object.assign(postData, tempConf?.data || { size: 1000 })
    }

    // 提交数据前的处理
    if (props.toolbar?.formConfig?.beforeRequest) {
      postData = await (props.toolbar.formConfig.beforeRequest as Function)(postData)
    }

    // 处理为空的请求数据
    for (let key in postData) {
      if (postData[key] === undefined || postData[key] === null || postData[key] === '') {
        delete postData[key]
      }
    }
    if (tempConf.fetch) {
      try {
        let result = (await tempConf.fetch(postData)) as string
        if (tempConf.urlKey) {
          let tempKeyList = (typeof tempConf.urlKey === 'string' ? [tempConf.urlKey] : tempConf.urlKey) as string[]
          // 循环遍历
          tempKeyList?.map((key: any) => (result = result[key]))
        }
        url = result
      } catch (e) {
        console.log('e: ', e)
        callBack && callBack()
      }
    } else {
      if (!tempConf.noQuery && method === 'get') {
        url += (url.indexOf('?') >= 0 ? '&' : '?') + mapToUrlStr(postData)
      }
    }
    if (tempConf.beforeRequest && typeof tempConf.beforeRequest === 'function') {
      postData = tempConf.beforeRequest(postData)
    }
    // 请求头：全局 headers 打底，导出项 headers 覆盖同名项；点击时现取，不缓存
    const headers = await resolveExportHeaders(defaultConf.headers, tempConf.headers)
    const headerKeys = Object.keys(headers).map((key) => key.toLowerCase())
    xhr.open(method, url, true)
    // 转换流
    xhr.responseType = 'blob'
    // 是否授权（headers 里已给了同名头则不再自动设置：同名头 set 两次，浏览器会把两个值拼成 "a, b"）
    if (tempConf.isAuth !== false && defaultConf.token && !headerKeys.includes((tempConf.tokenKey || 'Authorization').toLowerCase())) {
      let token = defaultConf.token
      if (typeof defaultConf.token === 'function') {
        token = defaultConf.token()
      }
      xhr.setRequestHeader(tempConf.tokenKey || 'Authorization', '' + token)
    }
    for (const key in headers) {
      xhr.setRequestHeader(key, '' + headers[key])
    }
    let fileName = tempConf.name || url.split('?')[0] || `${new Date().getTime()}`
    if (fileName.length > 0) {
      fileName = fileName.substring(fileName.lastIndexOf('/') + 1)
    }
    const suffix = tempConf.suffix || (fileName.indexOf('.') > 0 ? fileName.substring(fileName.lastIndexOf('.')) : '.xlsx')
    if (!fileName.endsWith(suffix)) {
      fileName = fileName + suffix
    }
    xhr.onload = async function () {
      const blob = this.response as Blob
      // 下载失败统一提示：非 200 必错；200 但响应体是 {code,msg} 错误信封（后端异常也走 200）同样拦下——
      // 原先直接把 JSON 信封存成 .xlsx（损坏文件打不开），非 200 则静默无反应且 mask 永不收起
      if (this.status != 200 || blob?.type?.includes('json')) {
        let message = `下载失败（HTTP ${this.status}）`
        let isEnvelopeError = this.status != 200 // 非 200 无论响应体形态都提示
        try {
          const envelope = JSON.parse(await blob.text())
          const msg = envelope?.msg || envelope?.message
          if (msg) message = msg
          if (this.status == 200) {
            // 200 + JSON 仅在像错误信封时才拦：code 非常见成功码（兼容 code:0 约定的后端），
            // 或无 code 但带 msg/message 且无 data（成功响应不会只有一句提示文本）
            const code = envelope?.code
            const isBadCode = code !== undefined && ![0, 200, '0', '200'].includes(code)
            const isMsgOnly = code === undefined && !!msg && envelope?.data === undefined
            isEnvelopeError = isBadCode || isMsgOnly
          }
        } catch (e) {
          /* 响应体非 JSON（网关 HTML 等），保留状态码兜底文案 */
        }
        if (isEnvelopeError) {
          ElNotification({
            title: '导出失败',
            message,
            type: 'error',
            position: 'top-right',
            duration: 6000
          })
          callBack && callBack() // 收起按钮 mask，防转圈挂死
          return
        }
      }
      if (!tempConf.name) {
        try {
          if (xhr.getResponseHeader('Content-Disposition')) {
            fileName = xhr.getResponseHeader('Content-Disposition') as string
            if (fileName.indexOf('filename') > 0) {
              const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/
              const matches = filenameRegex.exec(fileName)
              if (matches != null && matches[1]) {
                fileName = decodeURIComponent(matches[1].replace(/['"]/g, '')).replace(/utf\-8|'/g, '')
              }
            }
          }
        } catch (e) {
          // 未获取到 Content-Disposition
        }
      }

      const aLink = document.createElement('a')
      let blobUrl = '' // createObjectURL 返回值，点击后延迟释放防泄漏
      // 优化下载兼容性
      if ((window.navigator as any).msSaveOrOpenBlob && typeof (window.navigator as any).msSaveOrOpenBlob === 'function') {
        aLink.href = (window.navigator as any).msSaveOrOpenBlob(this.response, fileName)
      } else {
        blobUrl = window.URL.createObjectURL(this.response)
        aLink.href = blobUrl
        aLink.download = fileName
      }
      aLink.click()
      setTimeout(() => {
        if (blobUrl) window.URL.revokeObjectURL(blobUrl)
        callBack && callBack()
      }, 1000)
    }
    xhr.onerror = function (e: any) {
      // 如果错误，则尝试直接打开链接
      const aLink = document.createElement('a')
      aLink.href = url
      aLink.download = fileName
      aLink.click()
      setTimeout(() => {
        callBack && callBack()
      }, 1000)
    }
    if (method === 'post') {
      // 必须在xhr.send()前设置（headers 里已显式给了 content-type 则不覆盖，同样防拼接）
      if (!headerKeys.includes('content-type')) {
        xhr.setRequestHeader('content-type', 'application/json; charset=UTF-8')
      }
      xhr.send(JSON.stringify(postData))
    } else {
      xhr.send()
    }
  }
}

/**
 * 切换折叠状态
 */
function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value
}

/**
 * 处理搜索
 */
function handelSearch() {
  elPlusFormRef.value?.submit()
}

/**
 * 处理重置
 */
function handelReset() {
  elPlusFormRef.value?.clear()
  emits('reset')
  nextTick(() => {
    elPlusFormRef.value?.submit()
  })
}

/**
 * 获取vif
 * @param item
 */
function getVIf(item: any) {
  if (item?.vif) {
    if (typeof item.vif === 'function') {
      return item.vif(item)
    }
    return !!item.vif
  }
  // 这里最终处理一下auth权限问题
  if (item?.auth) {
    if (!defaultConf.auth) {
      console.warn('使用auth属性，请在crud注册时传入auth校验方法~')
    } else {
      return defaultConf.auth(item.auth)
    }
  }
  return true
}

/**
 * 初始化列
 */
function initCol() {
  if (props.tbName) {
    settingColumnRef.value?.initCol()
  } else {
    // 没有下一层，这里需要在这一层级初始化一下
    props.column?.map((item: any) => {
      // 这里初始化一下vif
      if (item.vif !== undefined && item.vif !== null) {
        if (typeof item.vif === 'function') {
          item._vif = item.vif(item)
        } else {
          item._vif = !!item.vif
        }
      } else {
        item._vif = true
      }
      // 这里最终处理一下auth权限问题
      if (item.auth) {
        if (!defaultConf.auth) {
          console.warn('使用auth属性，请在crud注册时传入auth校验方法~')
        } else {
          item._vif = defaultConf.auth(item.auth)
        }
      }
    })
  }
}

onMounted(() => {
  nextTick(() => {
    totalFormRows.value = elPlusFormRef.value?.totalRows || 0
  })
  if (!props.initLoad && !props.isInitLoad) return false
  nextTick(() => {
    setTimeout(() => {
      handelSearch()
    }, 200)
  })
})

watch(
  () => props.toolbar?.formConfig,
  () => {
    nextTick(() => {
      totalFormRows.value = elPlusFormRef.value?.totalRows || 0
    })
  },
  { deep: true }
)

defineExpose({ getData: () => elPlusFormRef.value?.getData(), initCol, resetQuery: handelReset, isCollapsed, layoutType })
</script>
<style lang="scss">
.el-plus-table-header-info {
  .el-plus-table-header-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;

    .el-form {
      display: flex;
      justify-content: flex-start;
      flex-wrap: wrap;

      // 筛选表单流式布局：el-row 设 display:contents 从布局树移除，el-col 直接参与
      // el-form（flex-wrap）的同一条流——按 column 预分行的所有筛选项汇入一条流，
      // 按固定宽挨个排列、排满自动换行，无分组换行边界；
      // 折叠 v-show 写在内联 display:none 上，优先级高于 contents，折叠功能不受影响
      & > .el-row {
        display: contents;
        & > .el-col {
          flex: 0 0 auto;
          width: auto;
          // 解除 EP 栅格 span 类的 max-width 钳制（如 el-col-md-12 的 50%），宽于 span 比例的项不再被压
          max-width: none;
          // contents 丢弃了 row 的 gutter 负 margin 对冲，col 内联 padding 归零、间距改由 margin 提供（等价 gutter:10）
          padding: 0 !important;
          margin-right: 10px;
        }
      }
      & > .crud-form-grid {
        flex-basis: 100%;
      }

      .el-form-item {
        margin-bottom: 5px !important;
        .el-form-item__label {
          width: auto !important;
        }
      }
      .waterfall-panel {
        width: auto !important;
        align-items: center;
      }
      .table-header-form-btns {
        white-space: nowrap;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        & > * {
          margin-bottom: 5px;
        }
      }
    }

    .el-plus-table-header-btns {
      display: flex;
      align-items: center;
      flex-wrap: wrap;

      .el-plus-table-header-btn {
        height: 40px;
        display: flex;
        align-items: center;
        margin-right: 10px;
        & > * {
          margin-bottom: 16px;
        }
      }
    }

    // 窄屏：搜索字段堆叠占满整行（覆盖 formConfig 强制的 300px 内联宽与右对齐）
    // 断点与 util 的 MOBILE_BREAKPOINT('991.98px') 对齐——CSS 引不到 JS 常量，两处需同步改
    @media (max-width: 991.98px) {
      // 只命中筛选字段本体（col > panel > form-item 直链），避免误伤自定义字段内容里嵌套的 el-col/el-form-item
      .el-form > .el-row > .el-col > .el-plus-form-column-panel > .el-form-item {
        width: 100% !important;
      }
      // 对位覆盖 ElPlusForm 的 .el-form--inline 12px 规则（(0,4,0)），须更高特异性才能赢
      .el-plus-form-panel .el-form--inline .el-form-item {
        margin-right: 0 !important;
      }
      .el-form > .el-row > .el-col > .el-plus-form-column-panel {
        justify-content: flex-start !important;
      }
      // col 走流式 auto 时 form-item 的 100% 会循环参照塌缩，窄屏必须锁定满宽
      .el-form > .el-row > .el-col {
        width: 100% !important;
      }
    }
  }
}
</style>
<style lang="scss" scoped="">
.el-plus-table-header-info {
  width: 100%;
}
</style>
