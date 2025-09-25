<template>
  <div class="app">
    <header class="app-header">
      <h1>🎮 游戏服务器监控工具</h1>
      <div class="status-indicator" :class="{ active: isMonitoring }">
        {{ isMonitoring ? '监控中' : '未监控' }}
      </div>
    </header>

    <main class="app-main">
      <div class="tabs">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="tab"
          :class="{ active: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- 配置面板 -->
      <div v-if="activeTab === 'config'" class="panel config-panel">
        <h2>服务器配置</h2>
        <div class="form-group">
          <label>服务器名称:</label>
          <input v-model="config.serverName" type="text" placeholder="SpeedServer游戏服务器">
        </div>

        <div class="form-group">
          <label>游戏服务器exe路径:</label>
          <div class="file-input">
            <input v-model="config.gameExePath" type="text" placeholder="D:\SpeedServer.exe">
            <button @click="browseFile">浏览</button>
          </div>
        </div>

        <div class="form-group">
          <label>进程名称 (可选，不填则自动从exe路径提取):</label>
          <input v-model="config.processName" type="text" placeholder="SpeedServer.exe">
          <small style="color: rgba(255,255,255,0.6); display: block; margin-top: 0.25rem;">
            提示：进程名通常是exe文件名，如 SpeedServer.exe
          </small>
        </div>

        <div class="form-group">
          <label>工作目录 (可选，不填则使用exe所在目录):</label>
          <input v-model="config.workingDir" type="text" placeholder="D:\game\bin">
        </div>

        <div class="form-group">
          <label>监听端口:</label>
          <input v-model.number="config.port" type="number" placeholder="8080">
        </div>

        <div class="form-group">
          <label>API密钥:</label>
          <input v-model="config.apiKey" type="text" placeholder="gm-monitor-secret-key-2024">
        </div>

        <div class="form-group">
          <label>
            <input v-model="config.autoStart" type="checkbox">
            开机自动启动监控服务
          </label>
        </div>

        <div class="button-group">
          <button @click="saveConfig" class="btn btn-primary">保存配置</button>
          <button @click="loadConfig" class="btn btn-secondary">重新加载</button>
        </div>
      </div>

      <!-- 监控面板 -->
      <div v-else-if="activeTab === 'monitor'" class="panel monitor-panel">
        <h2>系统监控</h2>
        <div class="metrics-grid">
          <div class="metric-card">
            <h3>CPU使用率</h3>
            <div class="metric-value">{{ systemMetrics.cpu }}%</div>
            <div class="metric-bar">
              <div class="bar-fill" :style="{ width: systemMetrics.cpu + '%' }"></div>
            </div>
          </div>

          <div class="metric-card">
            <h3>内存使用</h3>
            <div class="metric-value">{{ systemMetrics.memory }}%</div>
            <div class="metric-bar">
              <div class="bar-fill" :style="{ width: systemMetrics.memory + '%' }"></div>
            </div>
          </div>

          <div class="metric-card">
            <h3>网络使用</h3>
            <div class="metric-value">{{ systemMetrics.network }} MB/s</div>
          </div>
        </div>

        <div class="server-status">
          <h3>游戏服务器状态</h3>
          <div class="status-info">
            <span class="status-dot" :class="{ online: gameServerStatus.online }"></span>
            {{ gameServerStatus.online ? '运行中' : '已停止' }}
            <span v-if="gameServerStatus.online" class="uptime">
              运行时间: {{ gameServerStatus.uptime }}
            </span>
          </div>

          <div class="control-buttons">
            <button @click="startGameServer" :disabled="gameServerStatus.online" class="btn btn-success">
              启动服务器
            </button>
            <button @click="stopGameServer" :disabled="!gameServerStatus.online" class="btn btn-danger">
              停止服务器
            </button>
            <button @click="restartGameServer" class="btn btn-warning">
              重启服务器
            </button>
          </div>
        </div>
      </div>

      <!-- 日志面板 -->
      <div v-else-if="activeTab === 'logs'" class="panel logs-panel">
        <h2>系统日志</h2>
        <div class="logs-container">
          <div v-for="log in logs" :key="log.id" class="log-entry" :class="log.level">
            <span class="log-time">{{ log.time }}</span>
            <span class="log-level">{{ log.level.toUpperCase() }}</span>
            <span class="log-message">{{ log.message }}</span>
          </div>
        </div>
        <button @click="clearLogs" class="btn btn-secondary">清空日志</button>
      </div>
    </main>

    <footer class="app-footer">
      <div class="footer-actions">
        <button @click="toggleMonitoring" class="btn btn-large" :class="isMonitoring ? 'btn-danger' : 'btn-success'">
          {{ isMonitoring ? '停止监控' : '开始监控' }}
        </button>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { invoke } from '@tauri-apps/api/tauri'
import { open } from '@tauri-apps/api/dialog'

// 响应式数据
const activeTab = ref('config')
const isMonitoring = ref(false)

const tabs = [
  { id: 'config', label: '配置' },
  { id: 'monitor', label: '监控' },
  { id: 'logs', label: '日志' }
]

const config = reactive({
  serverName: '游戏服务器',
  gameExePath: '',
  processName: '',
  workingDir: '',
  port: 8080,
  apiKey: 'gm-monitor-secret-key-2024',
  autoStart: false
})

const systemMetrics = reactive({
  cpu: 0,
  memory: 0,
  network: 0
})

const gameServerStatus = reactive({
  online: false,
  uptime: '00:00:00'
})

const logs = ref([
  { id: 1, time: '2024-09-25 01:00:00', level: 'info', message: '监控工具启动' },
  { id: 2, time: '2024-09-25 01:00:01', level: 'info', message: '正在加载配置...' }
])

// 方法
const browseFile = async () => {
  try {
    const selected = await open({
      multiple: false,
      filters: [{
        name: 'Executable',
        extensions: ['exe']
      }]
    })
    if (selected) {
      config.gameExePath = selected
    }
  } catch (error) {
    console.error('选择文件失败:', error)
  }
}

const saveConfig = async () => {
  try {
    const configToSave = {
      serverName: config.serverName,
      gameExePath: config.gameExePath,
      processName: config.processName,
      workingDir: config.workingDir,
      port: config.port,
      apiKey: config.apiKey,
      autoStart: config.autoStart
    }
    await invoke('save_config', { config: configToSave })
    addLog('info', '配置已保存')
  } catch (error) {
    addLog('error', '保存配置失败: ' + error)
  }
}

const loadConfig = async () => {
  try {
    const loadedConfig = await invoke('load_config')
    if (loadedConfig) {
      config.serverName = loadedConfig.serverName || ''
      config.gameExePath = loadedConfig.gameExePath || ''
      config.processName = loadedConfig.processName || ''
      config.workingDir = loadedConfig.workingDir || ''
      config.port = loadedConfig.port || 8080
      config.apiKey = loadedConfig.apiKey || 'gm-monitor-secret-key-2024'
      config.autoStart = loadedConfig.autoStart || false
    }
    addLog('info', '配置已加载')
  } catch (error) {
    addLog('error', '加载配置失败: ' + error)
  }
}

const startGameServer = async () => {
  try {
    await invoke('start_game_server')
    addLog('info', '正在启动游戏服务器...')
  } catch (error) {
    addLog('error', '启动服务器失败: ' + error)
  }
}

const stopGameServer = async () => {
  try {
    console.log('开始调用停止服务器...')
    addLog('info', '正在停止游戏服务器...')
    const result = await invoke('stop_game_server')
    console.log('停止服务器调用完成:', result)
    addLog('info', '服务器停止命令已执行')
  } catch (error) {
    console.error('停止服务器错误:', error)
    addLog('error', '停止服务器失败: ' + error)
  }
}

const restartGameServer = async () => {
  try {
    await invoke('restart_game_server')
    addLog('info', '正在重启游戏服务器...')
  } catch (error) {
    addLog('error', '重启服务器失败: ' + error)
  }
}

const toggleMonitoring = async () => {
  try {
    if (isMonitoring.value) {
      await invoke('stop_monitoring')
      isMonitoring.value = false
      addLog('info', '监控已停止')
    } else {
      await invoke('start_monitoring')
      isMonitoring.value = true
      addLog('info', '监控已启动')
      // 立即检查一次服务器状态
      await updateMetrics()
    }
  } catch (error) {
    addLog('error', '切换监控状态失败: ' + error)
  }
}

const addLog = (level, message) => {
  const now = new Date()
  logs.value.unshift({
    id: Date.now(),
    time: now.toLocaleString(),
    level,
    message
  })
  if (logs.value.length > 1000) {
    logs.value.splice(1000)
  }
}

const clearLogs = () => {
  logs.value = []
}

// 更新系统指标和游戏服务器状态
const updateMetrics = async () => {
  if (isMonitoring.value) {
    systemMetrics.cpu = Math.floor(Math.random() * 100)
    systemMetrics.memory = Math.floor(Math.random() * 100)
    systemMetrics.network = (Math.random() * 10).toFixed(1)

    // 同时更新游戏服务器状态
    try {
      const status = await invoke('get_game_server_status')
      gameServerStatus.online = status.online
      gameServerStatus.uptime = status.uptime
    } catch (error) {
      console.error('获取服务器状态失败:', error)
      gameServerStatus.online = false
      gameServerStatus.uptime = '00:00:00'
    }
  }
}

onMounted(() => {
  setInterval(updateMetrics, 1000)
})
</script>

<style scoped>
.app {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.app-header {
  padding: 1rem 2rem;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.status-indicator {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  background: rgba(255, 0, 0, 0.2);
  border: 1px solid #ff4444;
}

.status-indicator.active {
  background: rgba(0, 255, 0, 0.2);
  border-color: #44ff44;
}

.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.tabs {
  display: flex;
  background: rgba(0, 0, 0, 0.2);
  padding: 0 2rem;
}

.tab {
  padding: 1rem 2rem;
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  border-bottom: 3px solid transparent;
}

.tab.active {
  color: white;
  border-bottom-color: #fff;
}

.panel {
  flex: 1;
  padding: 2rem;
  overflow-y: auto;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-group input[type="text"],
.form-group input[type="number"] {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.file-input {
  display: flex;
  gap: 0.5rem;
}

.file-input input {
  flex: 1;
}

.button-group {
  display: flex;
  gap: 1rem;
  margin-top: 2rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-primary {
  background: #4f46e5;
  color: white;
}

.btn-secondary {
  background: #6b7280;
  color: white;
}

.btn-success {
  background: #059669;
  color: white;
}

.btn-danger {
  background: #dc2626;
  color: white;
}

.btn-warning {
  background: #d97706;
  color: white;
}

.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.metric-card {
  background: rgba(255, 255, 255, 0.1);
  padding: 1.5rem;
  border-radius: 12px;
  backdrop-filter: blur(10px);
}

.metric-value {
  font-size: 2rem;
  font-weight: bold;
  margin: 0.5rem 0;
}

.metric-bar {
  width: 100%;
  height: 8px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: #4ade80;
  transition: width 0.3s;
}

.server-status {
  background: rgba(255, 255, 255, 0.1);
  padding: 1.5rem;
  border-radius: 12px;
  backdrop-filter: blur(10px);
}

.status-info {
  display: flex;
  align-items: center;
  margin-bottom: 1rem;
  font-size: 1.1rem;
}

.status-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #ef4444;
  margin-right: 0.5rem;
}

.status-dot.online {
  background: #22c55e;
}

.control-buttons {
  display: flex;
  gap: 1rem;
}

.logs-container {
  height: 400px;
  overflow-y: auto;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
}

.log-entry {
  display: flex;
  margin-bottom: 0.5rem;
  font-family: monospace;
  font-size: 0.9rem;
}

.log-time {
  color: #94a3b8;
  margin-right: 1rem;
  min-width: 150px;
}

.log-level {
  margin-right: 1rem;
  min-width: 60px;
  font-weight: bold;
}

.log-entry.info .log-level {
  color: #3b82f6;
}

.log-entry.error .log-level {
  color: #ef4444;
}

.log-entry.warning .log-level {
  color: #f59e0b;
}

.app-footer {
  padding: 1rem 2rem;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.footer-actions {
  text-align: center;
}

.btn-large {
  padding: 1rem 3rem;
  font-size: 1.1rem;
}

input[type="checkbox"] {
  margin-right: 0.5rem;
}
</style>