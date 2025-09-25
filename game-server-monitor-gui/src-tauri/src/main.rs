// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::process::{Command, Child};
use std::sync::{Arc, Mutex};
use sysinfo::System;
use tauri::{State, Manager};
use tokio::time::{interval, Duration};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

mod http_server;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameServerConfig {
    pub server_name: String,
    pub game_exe_path: String,
    pub process_name: String,
    pub working_dir: String,
    pub port: u16,
    pub api_key: String,
    pub auto_start: bool,
}

impl Default for GameServerConfig {
    fn default() -> Self {
        Self {
            server_name: "游戏服务器".to_string(),
            game_exe_path: "".to_string(),
            process_name: "".to_string(),
            working_dir: "".to_string(),
            port: 8080,
            api_key: "gm-monitor-secret-key-2024".to_string(),
            auto_start: false,
        }
    }
}

impl GameServerConfig {
    pub fn get_process_name(&self) -> String {
        if !self.process_name.is_empty() {
            return self.process_name.clone();
        }

        // 如果没有配置进程名，从exe路径中提取
        if !self.game_exe_path.is_empty() {
            if let Some(filename) = std::path::Path::new(&self.game_exe_path).file_name() {
                if let Some(name) = filename.to_str() {
                    return name.to_string();
                }
            }
        }

        "".to_string()
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct SystemMetrics {
    pub cpu: f32,
    pub memory: f32,
    pub network: f32,
}

#[derive(Debug, Clone, Serialize)]
pub struct GameServerStatus {
    pub online: bool,
    pub uptime: String,
    pub pid: Option<u32>,
}

#[derive(Clone)]
pub struct AppState {
    pub config: Arc<Mutex<GameServerConfig>>,
    pub game_process: Arc<Mutex<Option<Child>>>,
    pub game_process_id: Arc<Mutex<Option<u32>>>,
    pub is_monitoring: Arc<Mutex<bool>>,
    pub system: Arc<Mutex<System>>,
}

impl AppState {
    fn new() -> Self {
        Self {
            config: Arc::new(Mutex::new(GameServerConfig::default())),
            game_process: Arc::new(Mutex::new(None)),
            game_process_id: Arc::new(Mutex::new(None)),
            is_monitoring: Arc::new(Mutex::new(false)),
            system: Arc::new(Mutex::new(System::new_all())),
        }
    }
}

fn find_process_by_name(system: &mut System, process_name: &str) -> Option<u32> {
    system.refresh_processes();

    println!("正在查找进程: '{}'", process_name);
    println!("当前系统中的所有进程 (仅显示可能相关的):");

    let mut found_processes = Vec::new();
    for (pid, process) in system.processes() {
        let current_name = process.name();

        // 收集可能相关的进程（包含相似名称的）
        if current_name.to_lowercase().contains("speed") ||
           current_name.to_lowercase().contains("server") ||
           current_name.to_lowercase().contains(&process_name.to_lowercase()) {
            found_processes.push((pid.as_u32(), current_name.to_string()));
        }

        // 同时检查完整名称和不带扩展名的名称
        if current_name == process_name ||
           current_name == &process_name.replace(".exe", "") ||
           current_name.to_lowercase() == process_name.to_lowercase() {
            println!("✅ 找到匹配的进程: '{}' (PID: {})", current_name, pid.as_u32());
            return Some(pid.as_u32());
        }
    }

    // 显示相关进程
    if found_processes.is_empty() {
        println!("❌ 未找到任何相关进程");
    } else {
        println!("🔍 找到相关进程:");
        for (pid, name) in &found_processes {
            println!("   {} (PID: {})", name, pid);
        }
    }

    println!("❌ 未找到精确匹配的进程: '{}'", process_name);
    None
}

fn kill_process_by_pid(pid: u32) -> Result<(), String> {
    let output = Command::new("taskkill")
        .args(&["/F", "/PID", &pid.to_string()])
        .creation_flags(0x08000000) // CREATE_NO_WINDOW flag for Windows
        .output()
        .map_err(|e| format!("执行taskkill命令失败: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        let error = String::from_utf8_lossy(&output.stderr);
        Err(format!("taskkill命令执行失败: {}", error))
    }
}

#[tauri::command]
async fn save_config(state: State<'_, AppState>, config: serde_json::Value) -> Result<(), String> {
    println!("收到原始配置数据: {:?}", config);

    // 手动解析配置
    let parsed_config = GameServerConfig {
        server_name: config.get("serverName").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        game_exe_path: config.get("gameExePath").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        process_name: config.get("processName").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        working_dir: config.get("workingDir").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        port: config.get("port").and_then(|v| v.as_u64()).unwrap_or(8080) as u16,
        api_key: config.get("apiKey").and_then(|v| v.as_str()).unwrap_or("gm-monitor-secret-key-2024").to_string(),
        auto_start: config.get("autoStart").and_then(|v| v.as_bool()).unwrap_or(false),
    };

    println!("解析后的配置: {:?}", parsed_config);

    let mut app_config = state.config.lock().map_err(|e| format!("锁定配置失败: {}", e))?;
    *app_config = parsed_config;

    Ok(())
}

#[tauri::command]
async fn load_config(state: State<'_, AppState>) -> Result<GameServerConfig, String> {
    let config = state.config.lock().map_err(|e| format!("锁定配置失败: {}", e))?;
    Ok(config.clone())
}

#[tauri::command]
async fn start_game_server(state: State<'_, AppState>) -> Result<(), String> {
    let config = state.config.lock().map_err(|e| format!("锁定配置失败: {}", e))?.clone();
    let mut process = state.game_process.lock().map_err(|e| format!("锁定进程失败: {}", e))?;
    let mut process_id = state.game_process_id.lock().map_err(|e| format!("锁定进程ID失败: {}", e))?;
    let mut system = state.system.lock().map_err(|e| format!("锁定系统信息失败: {}", e))?;

    if config.game_exe_path.is_empty() {
        return Err("请先配置游戏服务器exe路径".to_string());
    }

    let process_name = config.get_process_name();
    if process_name.is_empty() {
        return Err("无法确定进程名称，请检查exe路径配置".to_string());
    }

    // 检查是否已经有该进程在运行
    if let Some(existing_pid) = find_process_by_name(&mut *system, &process_name) {
        *process_id = Some(existing_pid);
        return Err(format!("{}已经在运行 (PID: {})", process_name, existing_pid));
    }

    println!("启动游戏服务器: {} (进程名: {})", config.game_exe_path, process_name);

    let child = Command::new(&config.game_exe_path)
        .current_dir(if config.working_dir.is_empty() {
            std::path::Path::new(&config.game_exe_path).parent().unwrap().to_str().unwrap()
        } else {
            &config.working_dir
        })
        .spawn()
        .map_err(|e| format!("启动游戏服务器失败: {}", e))?;

    let pid = child.id();
    *process = Some(child);
    *process_id = Some(pid);
    println!("游戏服务器已启动, PID: {}", pid);

    Ok(())
}

#[tauri::command]
async fn stop_game_server(state: State<'_, AppState>) -> Result<(), String> {
    let config = state.config.lock().map_err(|e| format!("锁定配置失败: {}", e))?.clone();
    let mut process = state.game_process.lock().map_err(|e| format!("锁定进程失败: {}", e))?;
    let mut process_id = state.game_process_id.lock().map_err(|e| format!("锁定进程ID失败: {}", e))?;
    let mut system = state.system.lock().map_err(|e| format!("锁定系统信息失败: {}", e))?;

    let process_name = config.get_process_name();
    println!("开始停止游戏服务器 (进程名: {})...", process_name);

    // 方法1: 使用记录的进程ID
    if let Some(pid) = *process_id {
        println!("尝试停止记录的进程 (PID: {})...", pid);
        match kill_process_by_pid(pid) {
            Ok(_) => {
                println!("成功停止进程 (PID: {})", pid);
                *process = None;
                *process_id = None;
                return Ok(());
            }
            Err(e) => {
                println!("停止记录的进程失败: {}, 尝试其他方法", e);
                *process_id = None;
            }
        }
    }

    // 方法2: 使用配置中的进程名搜索
    if !process_name.is_empty() {
        if let Some(pid) = find_process_by_name(&mut *system, &process_name) {
            println!("发现{}进程 (PID: {})，正在停止...", process_name, pid);
            match kill_process_by_pid(pid) {
                Ok(_) => {
                    println!("成功停止{}进程 (PID: {})", process_name, pid);
                    *process = None;
                    *process_id = None;
                    return Ok(());
                }
                Err(e) => {
                    println!("停止{}进程失败: {}", process_name, e);
                }
            }
        }
    }

    // 方法3: 使用Child进程句柄
    if let Some(mut child) = process.take() {
        println!("尝试使用进程句柄停止服务器...");
        match child.kill() {
            Ok(_) => {
                println!("成功发送停止信号");
                *process_id = None;
                let _ = child.wait();
                return Ok(());
            }
            Err(e) => {
                println!("使用进程句柄停止失败: {}", e);
            }
        }
    }

    // 方法4: 使用taskkill命令强制停止
    if !process_name.is_empty() {
        println!("尝试使用taskkill命令强制停止{}进程...", process_name);
        let output = std::process::Command::new("taskkill")
            .args(&["/F", "/IM", &process_name])
            .creation_flags(0x08000000) // CREATE_NO_WINDOW flag
            .output();

        match output {
            Ok(result) => {
                if result.status.success() {
                    println!("成功使用taskkill停止{}", process_name);
                    *process = None;
                    *process_id = None;
                    return Ok(());
                } else {
                    let error = String::from_utf8_lossy(&result.stderr);
                    println!("taskkill命令失败: {}", error);
                }
            }
            Err(e) => {
                println!("执行taskkill命令失败: {}", e);
            }
        }
    }

    Err("所有停止方法都失败了，可能进程已经不存在或权限不足".to_string())
}

#[tauri::command]
async fn restart_game_server(state: State<'_, AppState>) -> Result<(), String> {
    // 先停止
    if let Err(_) = stop_game_server(state.clone()).await {
        // 如果停止失败，可能进程本来就没运行，继续启动
    }

    // 等待一下
    tokio::time::sleep(Duration::from_secs(1)).await;

    // 再启动
    start_game_server(state).await
}

#[tauri::command]
async fn get_system_metrics(state: State<'_, AppState>) -> Result<SystemMetrics, String> {
    let mut system = state.system.lock().map_err(|e| format!("锁定系统信息失败: {}", e))?;

    system.refresh_cpu();
    system.refresh_memory();

    let cpu_usage = system.global_cpu_info().cpu_usage();
    let memory_usage = (system.used_memory() as f32 / system.total_memory() as f32) * 100.0;

    Ok(SystemMetrics {
        cpu: cpu_usage,
        memory: memory_usage,
        network: 0.0, // 暂时不实现网络监控
    })
}

#[tauri::command]
async fn get_game_server_status(state: State<'_, AppState>) -> Result<GameServerStatus, String> {
    let config = state.config.lock().map_err(|e| format!("锁定配置失败: {}", e))?.clone();
    let process = state.game_process.lock().map_err(|e| format!("锁定进程失败: {}", e))?;
    let mut process_id = state.game_process_id.lock().map_err(|e| format!("锁定进程ID失败: {}", e))?;
    let mut system = state.system.lock().map_err(|e| format!("锁定系统信息失败: {}", e))?;

    let process_name = config.get_process_name();
    if process_name.is_empty() {
        return Ok(GameServerStatus {
            online: false,
            uptime: "00:00:00".to_string(),
            pid: None,
        });
    }

    println!("开始检查游戏服务器状态 (进程名: {})...", process_name);

    // 方法1: 检查我们记录的进程ID
    if let Some(pid) = *process_id {
        println!("检查记录的进程ID: {}", pid);
        system.refresh_processes();
        if let Some(process_info) = system.process(sysinfo::Pid::from_u32(pid)) {
            println!("找到记录的进程: {} (PID: {})", process_info.name(), pid);
            return Ok(GameServerStatus {
                online: true,
                uptime: "00:00:00".to_string(),
                pid: Some(pid),
            });
        } else {
            println!("记录的进程 (PID: {}) 已不存在，清除记录", pid);
            *process_id = None;
        }
    }

    // 方法2: 使用配置中的进程名搜索
    println!("搜索进程名: {}", process_name);
    if let Some(pid) = find_process_by_name(&mut *system, &process_name) {
        println!("找到{}进程 (PID: {})，更新记录", process_name, pid);
        *process_id = Some(pid);
        return Ok(GameServerStatus {
            online: true,
            uptime: "00:00:00".to_string(),
            pid: Some(pid),
        });
    }

    // 方法3: 检查Child进程句柄
    if let Some(child) = process.as_ref() {
        let pid = child.id();
        println!("检查Child进程句柄 (PID: {})", pid);
        system.refresh_processes();
        if let Some(process_info) = system.process(sysinfo::Pid::from_u32(pid)) {
            println!("Child进程仍然存在: {} (PID: {})", process_info.name(), pid);
            *process_id = Some(pid);
            return Ok(GameServerStatus {
                online: true,
                uptime: "00:00:00".to_string(),
                pid: Some(pid),
            });
        } else {
            println!("Child进程 (PID: {}) 已不存在", pid);
        }
    }

    // 方法4: 使用tasklist命令检查
    println!("使用tasklist命令检查{}进程...", process_name);
    let output = std::process::Command::new("tasklist")
        .args(&["/FI", &format!("IMAGENAME eq {}", process_name)])
        .creation_flags(0x08000000) // CREATE_NO_WINDOW flag
        .output();

    if let Ok(result) = output {
        let output_str = String::from_utf8_lossy(&result.stdout);
        println!("tasklist输出: {}", output_str);

        if output_str.contains(&process_name) {
            for line in output_str.lines() {
                if line.contains(&process_name) {
                    let parts: Vec<&str> = line.split_whitespace().collect();
                    if parts.len() >= 2 {
                        if let Ok(pid) = parts[1].parse::<u32>() {
                            println!("从tasklist中找到{} (PID: {})", process_name, pid);
                            *process_id = Some(pid);
                            return Ok(GameServerStatus {
                                online: true,
                                uptime: "00:00:00".to_string(),
                                pid: Some(pid),
                            });
                        }
                    }
                }
            }
        }
    }

    println!("所有方法都未找到{}进程，返回离线状态", process_name);
    Ok(GameServerStatus {
        online: false,
        uptime: "00:00:00".to_string(),
        pid: None,
    })
}

#[tauri::command]
async fn start_monitoring(state: State<'_, AppState>) -> Result<(), String> {
    let mut is_monitoring = state.is_monitoring.lock().map_err(|e| format!("锁定监控状态失败: {}", e))?;
    *is_monitoring = true;
    println!("监控已启动");
    Ok(())
}

#[tauri::command]
async fn stop_monitoring(state: State<'_, AppState>) -> Result<(), String> {
    let mut is_monitoring = state.is_monitoring.lock().map_err(|e| format!("锁定监控状态失败: {}", e))?;
    *is_monitoring = false;
    println!("监控已停止");
    Ok(())
}

async fn background_monitoring(state: Arc<AppState>) {
    let mut interval = interval(Duration::from_secs(1));

    loop {
        interval.tick().await;

        let is_monitoring = {
            let monitoring = state.is_monitoring.lock().unwrap();
            *monitoring
        };

        if is_monitoring {
            // 这里可以添加定期更新系统信息的逻辑
            if let Ok(mut system) = state.system.lock() {
                system.refresh_all();
            }
        }
    }
}

fn main() {
    let app_state = Arc::new(AppState::new());

    tauri::Builder::default()
        .manage(app_state.as_ref().clone())
        .invoke_handler(tauri::generate_handler![
            save_config,
            load_config,
            start_game_server,
            stop_game_server,
            restart_game_server,
            get_system_metrics,
            get_game_server_status,
            start_monitoring,
            stop_monitoring
        ])
        .setup(|app| {
            let app_state = app.state::<AppState>();
            let app_state_clone = Arc::new(app_state.inner().clone());

            // 在Tauri异步上下文中启动后台监控任务
            tauri::async_runtime::spawn(background_monitoring(app_state_clone.clone()));

            // 启动HTTP监控服务器
            let config = {
                let config_guard = app_state_clone.config.lock().unwrap();
                config_guard.clone()
            };

            let monitoring_state = http_server::MonitoringState {
                system: app_state_clone.system.clone(),
                config: app_state_clone.config.clone(),
                game_server_child: app_state_clone.game_process.clone(),
            };

            let http_port = config.port;
            tauri::async_runtime::spawn(async move {
                println!("正在启动HTTP监控服务器在端口 {}...", http_port);
                if let Err(e) = http_server::start_http_server(monitoring_state, http_port).await {
                    eprintln!("HTTP服务器启动失败: {}", e);
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}