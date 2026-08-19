export const en = {
  'action.label': 'Files',
  'panel.title': 'Workspace files',
  'panel.noSession': 'Open a session to browse its workspace.',
  'panel.empty': 'This directory is empty.',
  'panel.loading': 'Loading files',
  'panel.directoryLoading': 'Loading…',
  'panel.directoryEmpty': 'This directory is empty.',
  'panel.loadError': 'Unable to load this directory.',
  'panel.refresh': 'Refresh',
  'panel.close': 'Close file tree',
  'panel.showHidden': 'Show hidden files',
  'panel.hideHidden': 'Hide hidden files',
  'panel.truncated': 'Only the first entries are shown.',
  'panel.retry': 'Try again',
} as const

export const zh: Record<keyof typeof en, string> = {
  'action.label': '文件',
  'panel.title': '工作区文件',
  'panel.noSession': '打开一个会话后即可浏览其工作区。',
  'panel.empty': '此目录为空。',
  'panel.loading': '正在加载文件',
  'panel.directoryLoading': '正在加载…',
  'panel.directoryEmpty': '此目录为空。',
  'panel.loadError': '无法加载此目录。',
  'panel.refresh': '刷新',
  'panel.close': '关闭文件树',
  'panel.showHidden': '显示隐藏文件',
  'panel.hideHidden': '隐藏隐藏文件',
  'panel.truncated': '仅显示前一部分条目。',
  'panel.retry': '重试',
}

export type WorkspaceViewKey = keyof typeof en
