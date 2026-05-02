export type Language = 'en' | 'zh';

export interface Translations {
  newDiscussion: string;
  recentDiscussions: string;
  noHistory: string;
  resetSession: string;
  deleteConfirm: string;
  expertRoundtable: string;
  activeSession: string;
  newThread: string;
  beginConsultation: string;
  consultationDescription: string;
  placeholder: string;
  enterToSend: string;
  send: string;
  expertPanelists: string;
  add: string;
  addPanelist: string;
  selectModel: string;
  language: string;
  english: string;
  chinese: string;
  errorGenerating: string;

  settings: string;
  backToChat: string;
  apiKeys: string;
  apiKeysDescription: string;
  models: string;
  modelsDescription: string;
  appearance: string;
  appearanceDescription: string;
  about: string;
  aboutDescription: string;

  configureApiKeys: string;
  apiKeysSubtitle: string;
  securityNotice: string;
  securityNoticeText: string;
  configured: string;
  valid: string;
  invalid: string;
  remove: string;
  save: string;
  testConnection: string;
  enterApiKey: string;
  hide: string;
  show: string;

  manageModels: string;
  modelsSubtitle: string;
  modelSelection: string;
  modelSelectionText: string;
  configureApiKeyToEnable: string;

  customizeAppearance: string;
  appearanceSubtitle: string;
  interfacePreferences: string;
  interfacePreferencesText: string;
  selectLanguage: string;
  fontSize: string;
  fontSizeDescription: string;
  small: string;
  medium: string;
  large: string;
  layout: string;
  compactMode: string;
  compactModeDescription: string;

  appInfo: string;
  aboutSubtitle: string;
  version: string;
  supportedProviders: string;
  openSource: string;
  openSourceText: string;
  viewOnGitHub: string;
  madeWithLove: string;

  availableModels: string;
  selected: string;
  selectAll: string;
  selectNone: string;
  noModelsSelected: string;
  noModelsSelectedDescription: string;
  modelsPageHint: string;
  apiKeyNotConfigured: string;
  noActiveModels: string;
  configureNow: string;
  cancel: string;
  confirm: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    newDiscussion: 'New Discussion',
    recentDiscussions: 'Recent Discussions',
    noHistory: 'No history yet',
    resetSession: 'Reset Session',
    deleteConfirm: 'Are you sure you want to delete this discussion?',
    expertRoundtable: 'Expert Roundtable',
    activeSession: 'Active Session',
    newThread: 'New Thread',
    beginConsultation: 'Begin the Consultation',
    consultationDescription: 'Pose a complex problem to your selected AI experts. Watch them debate, collaborate, and refine their answers.',
    placeholder: 'Pose a question to the roundtable...',
    enterToSend: 'to send',
    send: 'Send',
    expertPanelists: 'Expert Panelists',
    add: 'Add',
    addPanelist: 'Add Panelist',
    selectModel: 'Select Model',
    language: 'Language',
    english: 'English',
    chinese: '中文',
    errorGenerating: 'Error generating response.',

    settings: 'Settings',
    backToChat: 'Back to Chat',
    apiKeys: 'API Keys',
    apiKeysDescription: 'Manage service provider API keys',
    models: 'Models',
    modelsDescription: 'Configure model preferences',
    appearance: 'Appearance',
    appearanceDescription: 'Customize interface settings',
    about: 'About',
    aboutDescription: 'Application information',

    configureApiKeys: 'API Keys',
    apiKeysSubtitle: 'Configure API keys for AI service providers',
    securityNotice: 'Security Notice',
    securityNoticeText: 'API keys are stored locally in your browser. They are never sent to our servers except when making direct API calls to the respective providers.',
    configured: 'Configured',
    valid: 'Valid',
    invalid: 'Invalid',
    remove: 'Remove',
    save: 'Save',
    testConnection: 'Test Connection',
    enterApiKey: 'Enter API Key...',
    hide: 'Hide',
    show: 'Show',

    manageModels: 'Models',
    modelsSubtitle: 'Manage default model selections and preferences',
    modelSelection: 'Model Selection',
    modelSelectionText: 'Choose which AI models participate in your roundtable discussions. Models with configured API keys are available for selection.',
    configureApiKeyToEnable: 'Configure API key to enable',

    customizeAppearance: 'Appearance',
    appearanceSubtitle: 'Customize the interface to your preference',
    interfacePreferences: 'Interface Preferences',
    interfacePreferencesText: 'These settings control how the application looks and behaves. All changes are saved automatically.',
    selectLanguage: 'Select your preferred interface language',
    fontSize: 'Font Size',
    fontSizeDescription: 'Adjust the text size throughout the interface',
    small: 'Small',
    medium: 'Medium',
    large: 'Large',
    layout: 'Layout',
    compactMode: 'Compact Mode',
    compactModeDescription: 'Reduce spacing for denser information display',

    appInfo: 'About',
    aboutSubtitle: 'Application information and credits',
    version: 'Version',
    supportedProviders: 'Supported Providers',
    openSource: 'Open Source',
    openSourceText: 'This project is open source. Contributions are welcome!',
    viewOnGitHub: 'View on GitHub',
    madeWithLove: 'for AI enthusiasts',

    availableModels: 'Available Models',
    selected: 'selected',
    selectAll: 'Select All',
    selectNone: 'Select None',
    noModelsSelected: 'No Models Selected',
    noModelsSelectedDescription: 'Go to API Keys page, test your connection and select models to use.',
    modelsPageHint: 'Toggle models to activate or deactivate them for the roundtable. Only activated models will appear on the home page.',
    apiKeyNotConfigured: 'API Key not configured',
    noActiveModels: 'No active models. Configure in Settings.',
    configureNow: 'Configure now',
    cancel: 'Cancel',
    confirm: 'Confirm',
  },
  zh: {
    newDiscussion: '新建讨论',
    recentDiscussions: '最近讨论',
    noHistory: '暂无历史记录',
    resetSession: '重置会话',
    deleteConfirm: '确定要删除这个讨论吗？',
    expertRoundtable: '专家圆桌会议',
    activeSession: '会话进行中',
    newThread: '新话题',
    beginConsultation: '开始咨询',
    consultationDescription: '向选定的AI专家提出一个复杂问题。观看他们辩论、协作并完善答案。',
    placeholder: '向圆桌会议提问...',
    enterToSend: '发送',
    send: '发送',
    expertPanelists: '专家成员',
    add: '添加',
    addPanelist: '添加圆桌嘉宾',
    selectModel: '选择模型',
    language: '语言',
    english: 'English',
    chinese: '中文',
    errorGenerating: '生成回复时出错。',

    settings: '设置',
    backToChat: '返回聊天',
    apiKeys: 'API 密钥',
    apiKeysDescription: '管理服务商 API 密钥',
    models: '模型',
    modelsDescription: '配置模型偏好设置',
    appearance: '外观',
    appearanceDescription: '自定义界面设置',
    about: '关于',
    aboutDescription: '应用信息与致谢',

    configureApiKeys: 'API 密钥',
    apiKeysSubtitle: '配置 AI 服务商的 API 密钥',
    securityNotice: '安全提示',
    securityNoticeText: 'API 密钥存储在您的浏览器本地。除直接向各服务商发起 API 调用外，密钥不会发送到我们的服务器。',
    configured: '已配置',
    valid: '有效',
    invalid: '无效',
    remove: '移除',
    save: '保存',
    testConnection: '测试连接',
    enterApiKey: '输入 API 密钥...',
    hide: '隐藏',
    show: '显示',

    manageModels: '模型',
    modelsSubtitle: '管理默认模型选择和偏好设置',
    modelSelection: '模型选择',
    modelSelectionText: '选择参与圆桌讨论的 AI 模型。已配置 API 密钥的模型可供选择。',
    configureApiKeyToEnable: '配置 API 密钥以启用',

    customizeAppearance: '外观',
    appearanceSubtitle: '根据您的偏好自定义界面',
    interfacePreferences: '界面偏好',
    interfacePreferencesText: '这些设置控制应用的外观和行为。所有更改会自动保存。',
    selectLanguage: '选择您偏好的界面语言',
    fontSize: '字体大小',
    fontSizeDescription: '调整整个界面的文字大小',
    small: '小',
    medium: '中',
    large: '大',
    layout: '布局',
    compactMode: '紧凑模式',
    compactModeDescription: '减少间距以显示更多信息',

    appInfo: '关于',
    aboutSubtitle: '应用信息与致谢',
    version: '版本',
    supportedProviders: '支持的服务商',
    openSource: '开源',
    openSourceText: '本项目是开源的。欢迎贡献代码！',
    viewOnGitHub: '在 GitHub 上查看',
    madeWithLove: '为 AI 爱好者打造',

    availableModels: '可用模型',
    selected: '已选',
    selectAll: '全选',
    selectNone: '取消全选',
    noModelsSelected: '暂无已选模型',
    noModelsSelectedDescription: '前往 API 密钥页面，测试连接并选择要使用的模型。',
    modelsPageHint: '切换模型的激活状态。只有被激活的模型才会出现在首页的模型选择器中。',
    apiKeyNotConfigured: '未配置 API 密钥',
    noActiveModels: '暂无激活模型，请在设置中配置。',
    configureNow: '立即配置',
    cancel: '取消',
    confirm: '确定',
  },
};
