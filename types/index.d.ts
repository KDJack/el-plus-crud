import { Ref } from 'vue'

// 基础类型
export type IBaseObj = IBaseObj

/**
 * 表单回调
 */
export interface IFormBack {
  response?: any
  formData?: IBaseObj
  callBack: Function
}

/**
 * 按钮回调data
 */
export interface IBtnBack {
  row: IBaseObj
  callBack?: Function
  field: string
  rowIndex: number
  files?: Array<any>
}

/**
 * 通用请求
 */
export interface IFetch<T> {
  // 查询数据的方法，入参和返回格式固定
  (data?: any): Promise<T | null>
}

/**
 * 设定如何解析请求结果
 */
export interface IFetchTableMap {
  // 结果列表key-默认records
  list?: string
  page?: {
    // 总数key-默认total
    total?: string
    // 当前页key-默认current
    current?: string
    // 最大显示条数
    pageSize?: string
  }
  // 表格默认对齐方式（表头+单元格），默认 center，使用方可覆盖为 left/right
  headerAlign?: 'left' | 'center' | 'right'
}

/**
 *  表单描述
 */
export interface IFormDesc {
  [key: string]: IFormDescItem
}

/**
 * desc.previewDrawer 的对象形态（upload / file 字段的预览配置）
 */
export type IPreviewDrawerConfig = { size?: string; title?: string; appendTo?: string | HTMLElement }

/**
 * 基础的descItem
 */
export type IDescItem = {
  type?: string
  label?: string | ((data?: any) => string)
  prop?: string | ((data?: any) => string)
  width?: string
  format?: string | ((val?: any, row?: any) => string)
  vif?: boolean | ((data?: any) => boolean)
  vshow?: boolean | ((data?: any) => boolean)
  limit?: number
  required?: boolean | Ref<boolean> | ((data?: any) => boolean)
  style?: IBaseObj | ((data?: any) => IBaseObj)
  // 事件
  on?: { [key: string]: Function }
  /**
   * 附件预览方式（upload/file 组件）：不传默认抽屉内嵌 iframe；false 回退新窗口（仅非图片）；
   * 对象可调 size/title（抽屉无 header，title 仅作 iframe 无障碍标签）；
   * appendTo 指定预览层挂载容器（CSS 选择器或元素）—— 预览层铺满该容器、遮罩只罩容器，图片查看器同样收进容器。
   * 容器需自带定位（position: relative 等）且自身不要滚动（可滚动的容器里预览层会跟着内容滚走）；
   * 此时抽屉宽度默认 100%、不再锁 body 滚动。显式传 'body' 等同不传
   */
  previewDrawer?: boolean | IPreviewDrawerConfig
  // 查看详情
  linkId?: string | ((val: any, formData: any) => string)
  linkType?: string | ((val: any, formData: any) => string)
  linkLabel?: string | ((val: any, formData: any) => string)
  // 内部使用属性
  _vif?: boolean
  // 权限
  auth?: string
  // 其他字符串
  [key: string]: any
}

/**
 * 表单项描述
 */
export interface IFormDescItem extends IDescItem {
  field?: string
  disabled?: boolean | Ref<boolean> | ((data?: any) => boolean)
  showLabel?: boolean
  labelWidth?: string | number
  tip?: string | ((data?: any) => string)
  // tip 是否行内显示(紧跟控件右侧同一行)，默认 false 换行显示在控件下方
  tipInline?: boolean
  // tip 自定义样式(颜色/字号等)，支持 CSS 字符串或样式对象
  tipStyle?: string | IBaseObj
  size?: string
  placeholder?: string
  attrs?: IBaseObj | ((data?: any) => IBaseObj)
  options?: Ref<Array<IFormDescItemOptionItem>> | Array<IFormDescItemOptionItem> | (() => Array<IFormDescItemOptionItem>) | IFetch<Array<IFormDescItemOptionItem>> | string
  default?: string | boolean | number
  defaultKey?: { value: string; label: string }
  rules?: string | Array<any>
  valueFormat?: Function | string
  // 纯占位项（须无 type）：多列布局中占位对齐；单列(column<=1)或窄屏(移动端)下自动隐藏
  isBlank?: boolean
  colspan?: number
  rowspan?: number
  upType?: string
  multiple?: boolean
  noTip?: boolean
  maxSize?: number
  // 字段级上传前压缩钩子，优先于 config.upload.compress
  compress?: (file: File) => Promise<File>
  remote?: Function
  // 如果是列表
  tableConfig?: ITableConfig
  tableAttr?: IBaseObj
  tableEvent?: IBaseObj

  // 内部接口
  _type?: string
  _tip?: string
  _disabled?: boolean
  _attrs?: IBaseObj
  _label?: string
  _required?: boolean
  _prop?: IBaseObj
  _options?: Array<IFormDescItemOptionItem>
  // 其他属性
  // 级联下拉是否只选中最后一级
  checkStrictly?: boolean
  // key的前缀-方便同一个表单中，存在多个daterange等组件
  propPrefix?: string
  // 开始时间key
  startTimeKey?: string
  // 结束时间key
  endTimeKey?: string
}

/**
 * option描述
 */
export interface IFormDescItemOptionItem {
  l?: string
  v?: string | number
  label?: string
  value?: string | number
  children?: Array<IFormDescItemOptionItem>
}

/**
 * 表单配置
 */
export interface IFormConfig {
  // 表单描述对象
  formDesc: IFormDesc
  // 描述desc的排序
  descOrders?: string[]
  // 表单的列数，默认是1
  column?: number
  // 提交前执行
  beforeRequest?: (data?: any) => any
  // 请求地址
  requestFn?: (data?: any) => Promise<T>
  // 更新的函数
  updateFn?: (data?: any) => Promise<T>
  // 请求成功时
  success?: (data?: IFormBack) => any
  // 成功时的提醒文本
  successTip?: string | ((data?: any) => string)
  // 列表的ref
  tableRef?: any
  // 收起时显示的行数，默认 1
  collapsedRows?: number
}

/**
 * group表单配置
 */
export interface IFormGroupConfig {
  // 表单的列数，默认是1
  column?: number
  // 提交前执行
  beforeRequest?: (data: T) => T
  beforeValidate?: (data: T) => T
  // 请求地址
  requestFn?: (data?: any) => Promise<T>
  // 更新的函数
  updateFn?: (data?: any) => Promise<T>
  // 请求成功时
  success?: (data: IFormBack) => any
  // 成功时的提醒文本
  successTip?: string | ((data?: any) => string)
  // 列表的ref
  tableRef?: any
  // 分组配置信息
  group: Array<{
    // 小标题
    title?: string
    // 是否显示showBtns
    showBtns?: boolean
    // 最大宽度
    maxWidth?: string
    // label宽度
    labelWidth?: string
    // 表单的列数，默认是1
    column?: number
    // 表单描述对象
    formDesc: IFormDesc
    // 是否显示
    vif?: boolean | ((data?: any) => boolean)
    // 是否显示-内部使用
    _vif?: boolean
    // 表单的ID
    fid?: string
  }>
}

/************************************列表************************************ */

/**
 * 表格项
 */
export interface IColumnItem extends IDescItem {
  minWidth?: string
  color?: string | Array<string>
  align?: string
  headerAlign?: string
  btns?: Array<IColumnItem>
  isBatch?: Boolean
  fixed?: 'left' | 'right'
  count?: number
  nodes?: Array<any>
  inline?: Boolean
  text?: Boolean
  children?: Array<IColumnItem>
  scShow?: boolean
  showOverflowTooltip?: boolean
  content?: any
  hstyle?: any
  noHide?: boolean | ((data?: any) => boolean)
  // 真正的vif
  __vif?: boolean
  // 是否合并行
  isRowSpan?: boolean
  // 是否合并列
  isColSpan?: boolean
  // 判断合并行的prop数组
  rsProps?: Array<string>
}

/**
 * 导出项
 */
export interface IExportConfig {
  // 按钮名称
  label?: string
  // 导出的URL接口地址
  url?: string
  // 查询导出URL的fetch
  fetch?: IFetch<string>
  // 如何去解析数据结果获取url
  urlKey?: string | Array<string>
  // 请求夹带的数据
  data?: Object | ((data?: any) => Object)
  // 文件名
  name?: string
  // 是否增加token权限
  isAuth?: Boolean
  // token名称
  tokenKey?: string
  // 是否需要拼接查询条件
  noQuery?: Boolean
  // 导出文件的后缀
  suffix?: string
  // 请求类型
  method?: 'get' | 'post'
  // 请求数据处理
  beforeRequest?: Function
  // 导出请求携带的请求头：对象或返回对象的方法（可异步）；覆盖全局 headers 的同名项，值为 undefined / null / 空串的项不带
  headers?: Object | (() => Object | Promise<Object>)
  // 启用禁用状态
  disabled?: boolean
  // token关键key
  tokenKey?: string
}

/**
 * 列表工具
 */
export interface ITableToolbar {
  // 列表顶部的功能按钮
  btns?: Array<any>
  // btn靠右显示, 只有当formConfig为null，可设置改属性
  btnRight?: boolean
  // 顶部查询条件的form
  formConfig?: IFormConfig
  // 顶部导出excel配置
  export?: IExportConfig | Array<IExportConfig>
  // 是否启用表单折叠
  collapsible?: boolean
}

/**
 * 表单数解析
 */
export interface ITreeProps {
  // 子集的key字段
  children: string
  // 是否拥有子集的key
  hasChildren?: boolean
}

/**
 * 展开配置
 */
export interface IExpConfig {
  // 是否自动展开
  isAutoLoadData?: Boolean
  // 展开自身的查询主键的Id名称
  idName?: string
  // 渲染嵌套数据的配置选项
  treeProps?: ITreeProps
  // 需要查询的父类ID-展开类型的列表时采用;;
  queryId?: string
}

/**
 * 统计项
 */
export interface IStatisticConfig {
  // 数据库对应字段
  dbKeys: Array<string>
  // 需要统计的字段信息
  keys: Array<Object>
}

/**
 * 列表的选项卡配置
 */
export interface ITableTabConf {
  prop?: string
  tabs: Array<ITableTabItem>
  attrs?: IBaseObj | Function
  // 远程拉取数量信息
  fetch?: IFetch<any>
  // 查询条件
  queryMap?: any
  // 默认选中的下标
  default?: number
  // 默认选中的值
  defaultVal?: string | number
}

/**
 * 列表的选项配置
 */
export interface ITableTabItem {
  label: string | ((data?: any) => string)
  value: string | number
  key?: string
}

/**
 * 尾行合计配置
 */
export interface ISummaryConf {
  // 尾行合计的属性名, 多个用逗号分割
  prop: string
  // 尾行合计的显示名称, 多个用逗号分割
  label?: string
  // 格式化
  format?: string
  // 尾行合计的合并方法
  sumFn?: (tableData: any[], allSelectRowList?: any[]) => string
  //尾行合计的样式
  hstyle?: any
  vif?: boolean | ((data?: any) => boolean)
}

/**
 * 列表配置
 */
export interface ITableConfig {
  // 列表的名称，全局唯一，且固定，方便存储列表设置
  tbName?: string
  tabConf?: ITableTabConf
  // 调用接口
  fetch?: IFetch<any>
  // 如何去解析数据结果
  fetchMap?: IFetchTableMap
  // 列表配置，包含表头，每列信息等
  column?: Array<IColumnItem>
  // 查询条件
  queryMap?: any
  // 列表顶部的工具栏
  toolbar?: ITableToolbar
  // 每行自身展开配置项
  explan?: IExplanConfig
  // 针对每行的class进行单独控制
  formatRowClass?: Function
  // 如果数据返回有多级，那么这里就是解析的地方 比如 ['res', 'data', 'list'] 这说明，要获取的是请求返回数据中，rea.data.list 这个数据
  dataListModel?: Array<string>
  // 统计信息
  statistic?: IStatisticConfig
  // 最大高度
  maxHeight?: number
  // 表格属性
  tableAttr?: any
  // 显示选中项的名称Key
  showSelectNameKey?: String
  // 配置通用的合计行
  summaryConf?: ISummaryConf
}

/**
 * 对象存储Info
 */
export interface IOssInfo {
  id?: string
  name?: string
  furl?: string
  mimeType?: string
  fsize?: number
  suffix?: string
  busId?: string
  busType?: number
  // upload组件需要的字段
  url?: string
  uid?: number
  previewUrl?: string
  signUrl?: string
  shareUrl?: string
  uploadId?: string
}

/************************************表单详情************************************ */
export interface IFormGroupItem {
  title?: string
  // 表单描述对象
  formDesc: IFormDesc
  // 表单的列数，默认是1
  column?: number
  // 最大宽度
  maxWidth?: string
  // 是否是表格
  isTable?: boolean
  // 是否显示
  vif?: boolean
  // labelWidth
  labelWidth?: string
}

/************************************批量下载************************************ */
/**
 * 文件（夹）信息
 */
export interface IFiles {
  id: string
  // 是否是文件夹
  folder?: 0 | 1
  // 文件(夹)名称
  name: string
  // 文件地址
  url?: string
  // 文件夹中的文件列表
  files?: Array<IFiles>
}

/**
 * 下载信息
 */
export interface IDownInfo {
  // 文件名
  name: string
  // 到期时间
  endData?: string
  // 来源
  sc?: string
  // 状态：1可下载；2已过期；3已删除；4无权限; 5无效
  status: 1 | 2 | 3 | 4 | 5
  // 是否zip压缩，如果不是压缩，则默认下载files[0]
  zip: 0 | 1
  // 文件列表
  files: Array<IFiles>
}

/**
 * 下载文件信息
 */
export interface IDownFile {
  // 文件名
  name: string
  // 文件夹名
  folder: string
  // 文件地址
  url: string
  // 上传进度
  percent?: number
}

/**
 * 注册curd配置
 */
export interface ICRUDConfig {
  // 是否开始debug调试模式,目前主要时一些console信息打印
  debug?: boolean
  // element plus组件的size
  size?: 'default' | 'small' | 'large'
  // 本地存储的key前缀
  storagePrefix?: string
  // 表单相关配置
  form?: {
    // 输入长度限制
    leng?: {
      // input长度限制
      input?: number
      // 文本域长度限制
      textare?: number
      // 数字输入框限制信息
      nbinput?: {
        // 最小数值
        min?: number
        // 最大数值
        max?: number
        // 小数位数
        precision?: number
        // 是左右加减，还是 右侧的上下箭头 element plus number组件的属性
        controlsPosition?: 'right' | ''
      }
    }
    // 用户选择组件设置
    linkUser?: {
      // 获取用户列表的查询接口
      getUserList: IFetch<any>
      // 部门列表key
      deptListKey: string
    }
    // 用户自定义form组件的名称,使用这个，全局注册的名字为el-plus-form-xxx，form中就可以使用xxx进行引入
    comList?: string[]
  }
  table?: IFetchTableMap
  // 上传组件配置
  upload?: {
    // 类型 minio 或者 七牛 / 阿里云 或者不填，不填则完全依赖 action
    type?: 'minio' | 'quniu' | 'aliyun'
    // 上传路径，也可以单独配置到子组件desc中
    action?: string | ((data?: any) => string | Promise<any>)
    // action的类型
    actionType?: 'PUT' | 'POST'
    // 如果action返回的值是对象的话，则按照以下map进行解析
    actionMap?: {
      // 获取文件上传地址的对象key，如果不在根级，则需使用数组的形式。如：data.xxx.action 就需要写为 ['data', 'xxx', 'action']
      actionKey?: string | Array<string>
      // 获取文件对象的名称key，如果不在根级，则需使用数组的形式。如：data.xxx.name 就需要写为 ['data', 'xxx', 'name']
      nameKey?: string | Array<string>
      // 获取文件上传id对象key，如果不在根级，则需使用数组的形式。如：data.xxx.uploadId 就需要写为 ['data', 'xxx', 'uploadId']
      uploadIdKey?: string | Array<string>
      // 获取文件对象的地址key，如果不在根级，则需使用数组的形式。如：data.xxx.objectUrl 就需要写为 ['data', 'xxx', 'objectUrl']
      objectUrlKey?: string | Array<string>
    }
    // 上传图片最大限制
    maxISize?: number
    // 上传文件最大限制
    maxFSize?: number
    // 上传前压缩钩子：大小校验/上传之前调用；回传压缩后的 File 则按压缩版校验并上传，回传原文件或抛错则原样上传
    compress?: (file: File) => Promise<File>
    // 真正的上传方法
    uploadFn?: (data?: Object) => Promise<any>
    // 同时上传的文件数：预签名链接在轮到上传前一刻才获取，过大会导致链接在排队期间过期（默认 6，同 desc.concurrency）
    concurrency?: number
    // 获取上传的token信息
    token?: string | Object | ((data?: Object) => Promise<Object>)
    // 获取文件上传的token对象key，如果不在根级，则需使用数组的形式。如：data.xxx.token 就需要写为 ['data', 'xxx', 'token']
    tokenKey?: string | Array<string>
    // 获取文件访问签名-私有云或私有minio时必填
    sign?: (uploadId: string) => Promise<any>
    // 解析签名数据Map
    signMap?: {
      // 获取文件对象的地址key，如果不在根级，则需使用数组的形式。如：data.xxx.objectUrl 就需要写为 ['data', 'xxx', 'objectUrl']
      objectUrlKey?: string | Array<string>
      // 获取文件上传地址的对象key，如果不在根级，则需使用数组的形式。如：data.xxx.previewUrl 就需要写为 ['data', 'xxx', 'previewUrl']
      previewUrlKey?: string | Array<string>
    }
    // 分片配置
    sharding?: {
      // TODO
    }
  }
  // token 或者是 获取token 的方法
  token?: string | ((data?: any) => string)
  // 导出请求统一携带的请求头：对象或返回对象的方法（可异步）；导出项 headers 可覆盖同名项，值为 undefined / null / 空串的项不带
  headers?: Object | (() => Object | Promise<Object>)
  // 校验按钮权限方法
  auth?: (data?: any) => boolean
}
