// 远程代理服务配置
export interface RemoteAgentConfig {
  host: string
  port: number
  protocol: 'http' | 'https'
  apiKey: string
  timeout: number
  retries: number
}

// 默认配置
export const DEFAULT_AGENT_CONFIG: RemoteAgentConfig = {
  host: 'localhost',       // 本地测试
  port: 8080,              // 代理服务端口
  protocol: 'http',        // 协议
  apiKey: 'gm-monitor-secret-key-2024', // API密钥，需与代理服务配置一致
  timeout: 10000,          // 请求超时 (10秒)
  retries: 3               // 重试次数
}

// 从环境变量或配置文件获取配置
export function getAgentConfig(): RemoteAgentConfig {
  const config = { ...DEFAULT_AGENT_CONFIG }

  // 优先使用环境变量
  if (process.env.AGENT_HOST) config.host = process.env.AGENT_HOST
  if (process.env.AGENT_PORT) config.port = parseInt(process.env.AGENT_PORT)
  if (process.env.AGENT_PROTOCOL) config.protocol = process.env.AGENT_PROTOCOL as 'http' | 'https'
  if (process.env.AGENT_API_KEY) config.apiKey = process.env.AGENT_API_KEY
  if (process.env.AGENT_TIMEOUT) config.timeout = parseInt(process.env.AGENT_TIMEOUT)

  return config
}

// 构建基础URL
export function getAgentBaseUrl(config: RemoteAgentConfig = getAgentConfig()): string {
  return `${config.protocol}://${config.host}:${config.port}`
}

// 构建API URL
export function getAgentApiUrl(endpoint: string, config: RemoteAgentConfig = getAgentConfig()): string {
  const baseUrl = getAgentBaseUrl(config)
  return `${baseUrl}/api/${endpoint.replace(/^\//, '')}`
}

// 请求选项
export function getRequestOptions(config: RemoteAgentConfig = getAgentConfig()): RequestInit {
  return {
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': config.apiKey
    },
    signal: AbortSignal.timeout(config.timeout)
  }
}

// 带重试的请求函数
export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  config: RemoteAgentConfig = getAgentConfig()
): Promise<Response> {
  let lastError: Error | null = null

  for (let attempt = 1; attempt <= config.retries; attempt++) {
    try {
      const requestOptions = {
        ...getRequestOptions(config),
        ...options,
        headers: {
          ...getRequestOptions(config).headers,
          ...options.headers
        }
      }

      const response = await fetch(url, requestOptions)

      // 如果是网络错误或5xx错误，重试
      if (!response.ok && (response.status >= 500 || response.status === 0)) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      return response
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      console.warn(`代理请求失败 (尝试 ${attempt}/${config.retries}):`, lastError.message)

      // 如果不是最后一次尝试，等待后重试
      if (attempt < config.retries) {
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000) // 指数退避，最大5秒
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }

  throw new Error(`代理请求失败，已重试 ${config.retries} 次: ${lastError?.message || '未知错误'}`)
}