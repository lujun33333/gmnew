const http = require('http');
const os = require('os');

const PORT = 8080;

// 简单的系统监控数据
function getSystemMetrics() {
    const cpus = os.cpus();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();

    return {
        timestamp: Date.now(),
        cpu: {
            usage: Math.random() * 100, // 简化版，实际需要计算
            cores: cpus.length
        },
        memory: {
            total: totalMem,
            used: totalMem - freeMem,
            free: freeMem,
            percentage: ((totalMem - freeMem) / totalMem * 100)
        },
        network: {
            interface: 'eth0',
            upload: Math.random() * 50,
            download: Math.random() * 100,
            totalRx: Math.floor(Math.random() * 1000000000),
            totalTx: Math.floor(Math.random() * 1000000000)
        },
        online: Math.floor(Math.random() * 50) + 1
    };
}

const server = http.createServer((req, res) => {
    // 设置CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-API-Key');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    if (req.url === '/api/sse' && req.method === 'GET') {
        // SSE响应
        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
        });

        // 发送连接确认
        res.write(`event: connected\ndata: ${JSON.stringify({
            message: '监控代理已连接',
            timestamp: Date.now()
        })}\n\n`);

        // 每秒发送监控数据
        const interval = setInterval(() => {
            const metrics = getSystemMetrics();
            res.write(`event: metrics\ndata: ${JSON.stringify(metrics)}\n\n`);
        }, 1000);

        // 客户端断开连接时清理
        req.on('close', () => {
            clearInterval(interval);
            console.log('客户端断开连接');
        });

        console.log('新的SSE连接建立');

    } else if (req.url === '/api/health' && req.method === 'GET') {
        // 健康检查
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', timestamp: Date.now() }));

    } else {
        res.writeHead(404);
        res.end('Not Found');
    }
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`监控代理服务运行在 http://0.0.0.0:${PORT}`);
    console.log(`SSE端点: http://0.0.0.0:${PORT}/api/sse`);
    console.log(`健康检查: http://0.0.0.0:${PORT}/api/health`);
});