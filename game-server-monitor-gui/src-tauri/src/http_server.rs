use warp::Filter;
use serde_json::json;
use tokio_stream::{wrappers::IntervalStream, StreamExt};
use tokio::time::{interval, Duration};
use futures_util::Stream;
use std::convert::Infallible;
use std::sync::{Arc, Mutex};
use sysinfo::System;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[derive(Clone)]
pub struct MonitoringState {
    pub system: Arc<Mutex<System>>,
    pub config: Arc<Mutex<crate::GameServerConfig>>,
    pub game_server_child: Arc<Mutex<Option<std::process::Child>>>,
}

impl MonitoringState {
    pub fn new(config: crate::GameServerConfig) -> Self {
        Self {
            system: Arc::new(Mutex::new(System::new_all())),
            config: Arc::new(Mutex::new(config)),
            game_server_child: Arc::new(Mutex::new(None)),
        }
    }
}

// 获取系统监控数据
fn get_system_metrics(state: &MonitoringState) -> serde_json::Value {
    let mut system = state.system.lock().unwrap();
    let config = state.config.lock().unwrap();

    // 刷新系统信息
    system.refresh_all();

    // CPU使用率
    let cpu_usage = system.global_cpu_info().cpu_usage();
    let cpu_count = system.cpus().len();

    // 内存信息
    let total_memory = system.total_memory();
    let used_memory = system.used_memory();
    let free_memory = total_memory - used_memory;
    let memory_percentage = (used_memory as f64 / total_memory as f64) * 100.0;

    // 网络信息 (简化版，使用模拟数据)
    let interface_name = "eth0".to_string();
    let upload_speed = (rand::random::<f64>() * 50.0);
    let download_speed = (rand::random::<f64>() * 100.0);
    let total_rx = (rand::random::<u64>() % 1000000000);
    let total_tx = (rand::random::<u64>() % 1000000000);

    // 检查游戏服务器是否在线
    let process_name = config.get_process_name();
    let mut online_count = 0;

    // 检查游戏服务器进程是否运行
    if !process_name.is_empty() {
        for (_, process) in system.processes() {
            if process.name().to_lowercase().contains(&process_name.to_lowercase()) {
                online_count = rand::random::<u32>() % 50 + 1; // 模拟在线人数
                break;
            }
        }
    }

    json!({
        "timestamp": chrono::Utc::now().timestamp_millis(),
        "cpu": {
            "usage": cpu_usage,
            "cores": cpu_count
        },
        "memory": {
            "total": total_memory,
            "used": used_memory,
            "free": free_memory,
            "percentage": memory_percentage
        },
        "network": {
            "interface": interface_name,
            "upload": upload_speed,
            "download": download_speed,
            "totalRx": total_rx,
            "totalTx": total_tx
        },
        "online": online_count
    })
}

// 服务器控制请求结构
#[derive(serde::Deserialize)]
struct ServerControlRequest {
    action: String, // "start", "stop", "restart"
}

// 服务器控制处理函数
async fn handle_server_control(
    request: ServerControlRequest,
    state: MonitoringState,
) -> Result<impl warp::Reply, warp::Rejection> {
    let (exe_path, working_dir, process_name) = {
        let config = state.config.lock().unwrap();
        (
            config.game_exe_path.clone(),
            config.working_dir.clone(),
            config.get_process_name(),
        )
    };

    let result = match request.action.as_str() {
        "start" => start_game_server(&exe_path, &working_dir, &state),
        "stop" => stop_game_server(&process_name, &state),
        "restart" => {
            // 先停止再启动
            let _ = stop_game_server(&process_name, &state);
            tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
            start_game_server(&exe_path, &working_dir, &state)
        }
        _ => Err("未知操作".to_string()),
    };

    let response = match result {
        Ok(message) => json!({
            "code": 0,
            "message": message,
            "timestamp": chrono::Utc::now().timestamp_millis()
        }),
        Err(error) => json!({
            "code": 1,
            "message": error,
            "timestamp": chrono::Utc::now().timestamp_millis()
        }),
    };

    Ok(warp::reply::json(&response))
}

// 获取服务器状态
async fn handle_server_status(
    state: MonitoringState,
) -> Result<impl warp::Reply, warp::Rejection> {
    let config = state.config.lock().unwrap();
    let process_name = config.process_name.clone();
    let exe_path = config.game_exe_path.clone();
    drop(config);

    // 检查进程是否运行
    let (is_running, pid, uptime) = check_process_running(&process_name);

    let response = json!({
        "success": true,
        "data": {
            "name": "游戏服务器",
            "isRunning": is_running,
            "pid": pid,
            "uptime": uptime,
            "exePath": exe_path,
            "processName": process_name,
            "lastCheck": chrono::Utc::now().to_rfc3339()
        }
    });

    Ok(warp::reply::json(&response))
}

// 启动游戏服务器
fn start_game_server(exe_path: &str, working_dir: &str, state: &MonitoringState) -> Result<String, String> {
    if exe_path.is_empty() {
        return Err("游戏服务器路径未配置".to_string());
    }

    // 检查文件是否存在
    if !std::path::Path::new(exe_path).exists() {
        return Err(format!("游戏服务器文件不存在: {}", exe_path));
    }

    println!("HTTP API: 启动游戏服务器: {} (工作目录: {})", exe_path, if working_dir.is_empty() { "使用exe父目录" } else { working_dir });

    // 启动进程 - 与桌面版本保持一致的逻辑
    let mut command = std::process::Command::new(exe_path);

    // 设置工作目录：如果未配置则使用exe的父目录
    let work_dir = if working_dir.is_empty() {
        std::path::Path::new(exe_path).parent().ok_or("无法获取exe父目录")?.to_str().ok_or("路径包含非法字符")?
    } else {
        working_dir
    };
    command.current_dir(work_dir);

    match command.spawn() {
        Ok(child) => {
            let pid = child.id();

            // 存储进程句柄，改进错误处理
            match state.game_server_child.lock() {
                Ok(mut game_process) => {
                    *game_process = Some(child);
                    println!("HTTP API: 游戏服务器已启动, PID: {}", pid);
                    Ok(format!("游戏服务器已启动, PID: {}", pid))
                }
                Err(e) => {
                    println!("HTTP API: 警告 - 无法保存进程句柄: {}", e);
                    // 仍然返回成功，因为进程已经启动了
                    Ok(format!("游戏服务器已启动, PID: {} (但无法保存句柄)", pid))
                }
            }
        }
        Err(e) => {
            let error_msg = format!("启动游戏服务器失败: {}", e);
            println!("HTTP API: {}", error_msg);
            Err(error_msg)
        }
    }
}

// 停止游戏服务器
fn stop_game_server(process_name: &str, state: &MonitoringState) -> Result<String, String> {
    if process_name.is_empty() {
        return Err("进程名称未配置".to_string());
    }

    // 尝试通过进程名终止
    let mut system = sysinfo::System::new_all();
    system.refresh_processes();

    for (_, process) in system.processes() {
        if process.name().to_lowercase().contains(&process_name.to_lowercase()) {
            // 使用taskkill命令强制终止进程
            let mut command = std::process::Command::new("taskkill");
            command.args(&["/F", "/IM", process_name]);

            #[cfg(windows)]
            command.creation_flags(0x08000000); // CREATE_NO_WINDOW

            let output = command.output();

            match output {
                Ok(result) => {
                    if result.status.success() {
                        // 清理存储的进程句柄
                        if let Ok(mut game_process) = state.game_server_child.lock() {
                            *game_process = None;
                        }
                        return Ok("游戏服务器已停止".to_string());
                    } else {
                        return Err("停止游戏服务器失败".to_string());
                    }
                }
                Err(e) => return Err(format!("执行停止命令失败: {}", e)),
            }
        }
    }

    Err("未找到运行中的游戏服务器进程".to_string())
}

// SSE事件流
fn create_sse_stream(
    state: MonitoringState,
) -> impl Stream<Item = Result<impl warp::Reply, Infallible>> + Send {
    let interval = interval(Duration::from_secs(1));
    IntervalStream::new(interval).map(move |_| {
        let metrics = get_system_metrics(&state);
        let event = format!("event: metrics\ndata: {}\n\n", metrics);
        Ok(warp::reply::html(event))
    })
}

pub async fn start_http_server(state: MonitoringState, port: u16) -> Result<(), Box<dyn std::error::Error>> {
    // 健康检查接口
    let health = warp::path("api")
        .and(warp::path("health"))
        .and(warp::get())
        .map(|| {
            warp::reply::json(&json!({
                "status": "ok",
                "timestamp": chrono::Utc::now().timestamp_millis()
            }))
        });

    // 游戏服务器控制接口
    let control_state = state.clone();
    let server_control = warp::path("api")
        .and(warp::path("server"))
        .and(warp::path("control"))
        .and(warp::post())
        .and(warp::body::json())
        .and(warp::any().map(move || control_state.clone()))
        .and_then(handle_server_control);

    // 服务器状态获取 (GET)
    let status_state = state.clone();
    let server_status = warp::path("api")
        .and(warp::path("server"))
        .and(warp::path("control"))
        .and(warp::get())
        .and(warp::any().map(move || status_state.clone()))
        .and_then(handle_server_status);

    // SSE接口
    let state_filter = warp::any().map(move || state.clone());
    let sse = warp::path("api")
        .and(warp::path("sse"))
        .and(warp::get())
        .and(state_filter)
        .map(|state: MonitoringState| {
            // 发送初始连接事件
            let connect_event = format!(
                "event: connected\ndata: {}\n\n",
                json!({
                    "message": "监控代理已连接",
                    "timestamp": chrono::Utc::now().timestamp_millis()
                })
            );

            // 创建数据流
            let stream = futures_util::stream::once(async move {
                Ok::<_, Infallible>(connect_event)
            })
            .chain(
                IntervalStream::new(interval(Duration::from_secs(1)))
                    .map(move |_| {
                        let metrics = get_system_metrics(&state);
                        let event = format!("event: metrics\ndata: {}\n\n", metrics);
                        Ok::<_, Infallible>(event)
                    })
            );

            let response = warp::http::Response::builder()
                .status(200)
                .header("Content-Type", "text/event-stream")
                .header("Cache-Control", "no-cache")
                .header("Connection", "keep-alive")
                .header("Access-Control-Allow-Origin", "*")
                .header("Access-Control-Allow-Methods", "GET")
                .header("Access-Control-Allow-Headers", "Cache-Control")
                .body(warp::hyper::Body::wrap_stream(stream))
                .unwrap();
            response
        });

    // CORS处理
    let cors = warp::cors()
        .allow_any_origin()
        .allow_headers(vec!["content-type", "x-api-key"])
        .allow_methods(vec!["GET", "POST", "OPTIONS"]);

    // 组合路由
    let routes = health
        .or(server_control)
        .or(server_status)
        .or(sse)
        .with(cors);

    println!("监控HTTP服务器启动在端口 {}", port);
    println!("健康检查: http://0.0.0.0:{}/api/health", port);
    println!("SSE端点: http://0.0.0.0:{}/api/sse", port);
    println!("服务器控制: http://0.0.0.0:{}/api/server/control", port);

    warp::serve(routes)
        .run(([0, 0, 0, 0], port))
        .await;

    Ok(())
}

// 检查进程是否运行
fn check_process_running(process_name: &str) -> (bool, Option<u32>, u64) {
    if process_name.is_empty() {
        return (false, None, 0);
    }

    // 在Windows上使用tasklist命令检查进程
    #[cfg(windows)]
    {
        use std::process::Command;

        match Command::new("tasklist")
            .arg("/FI")
            .arg(&format!("IMAGENAME eq {}", process_name))
            .arg("/FO")
            .arg("CSV")
            .output()
        {
            Ok(output) => {
                let output_str = String::from_utf8_lossy(&output.stdout);
                let lines: Vec<&str> = output_str.lines().collect();

                // 第一行是标题，第二行开始是进程信息
                if lines.len() > 1 && !lines[1].contains("INFO: No tasks are running") {
                    // 尝试解析PID（CSV格式的第二列）
                    if let Some(second_line) = lines.get(1) {
                        let fields: Vec<&str> = second_line.split(',').collect();
                        if fields.len() >= 2 {
                            let pid_str = fields[1].trim_matches('"');
                            if let Ok(pid) = pid_str.parse::<u32>() {
                                // 简化的运行时间计算，返回一个模拟值
                                // 在实际应用中，可以通过WMI或其他方式获取更精确的运行时间
                                let uptime = 3600; // 1小时的秒数，作为示例
                                return (true, Some(pid), uptime);
                            }
                        }
                    }
                    return (true, None, 0);
                }
            }
            Err(_) => {}
        }
    }

    // 在其他平台上使用ps命令或返回默认值
    #[cfg(not(windows))]
    {
        // Linux/macOS implementation would go here
        // For now, return false as placeholder
    }

    (false, None, 0)
}