// 로봇 제어 시스템
class RobotController {
    constructor() {
        this.isConnected = false;
        this.webrtcConnection = null;
        this.dataChannel = null;
        this.robotStatus = {
            battery: 75,
            mode: '대기',
            position: { x: 0.0, y: 0.0 },
            temperature: 42,
            uptime: 0
        };
        
        this.systemInfo = {
            cpu: 45,
            memory: 62,
            network: {
                latency: 0,
                bandwidth: 0,
                packetLoss: 0
            }
        };
        
        this.commandQueue = [];
        this.lastCommandTime = 0;
        this.commandCooldown = 100; // 100ms 쿨다운
        
        this.initializeUI();
        this.bindControlEvents();
        this.startStatusUpdates();
    }
    
    initializeUI() {
        // 연결 상태 초기화
        this.updateConnectionStatus(false);
        
        // 시스템 정보 초기화
        this.updateSystemInfo();
        
        // 로그 초기화
        this.addLog('시스템', '웹앱 시작됨');
        this.addLog('오류', '로봇과 연결 실패');
        this.addLog('정보', 'WebRTC 초기화 중...');
    }
    
    bindControlEvents() {
        // 제어 버튼 이벤트 바인딩
        const controlButtons = document.querySelectorAll('.control-btn');
        controlButtons.forEach(btn => {
            btn.addEventListener('click', this.handleControlCommand.bind(this));
        });
        
        // 연결 버튼 이벤트
        const connectBtn = document.querySelector('button:has(.fa-plug)');
        if (connectBtn) {
            connectBtn.addEventListener('click', this.toggleConnection.bind(this));
        }
        
        // 비디오 전체화면 기능
        this.initializeVideoControls();
    }
    
    handleControlCommand(event) {
        const button = event.currentTarget;
        const action = button.dataset.action;
        
        if (!action) return;
        
        // 버튼 시각적 피드백
        this.showButtonFeedback(button);
        
        // 명령 실행
        this.executeCommand(action, button);
    }
    
    executeCommand(action, button) {
        // 쿨다운 체크
        const now = Date.now();
        if (now - this.lastCommandTime < this.commandCooldown) {
            this.addLog('경고', '명령 전송이 너무 빠릅니다');
            return;
        }
        
        this.lastCommandTime = now;
        
        const command = {
            type: 'action',
            action: action,
            timestamp: now
        };
        
        // 특별한 처리가 필요한 명령들
        switch (action) {
            case 'speak':
                this.handleSpeakCommand(button);
                break;
            case 'call':
                this.handleCallCommand(button);
                break;
            case 'photo':
                this.handlePhotoCommand(button);
                break;
            case 'aruco':
                this.handleArucoCommand(button);
                break;
            default:
                this.sendCommand(command);
                break;
        }
        
        // 로그 추가
        this.addLog('명령', `${this.getActionName(action)} 실행`);
    }
    
    handleSpeakCommand(button) {
        const text = prompt('로봇이 말할 내용을 입력하세요:');
        if (text && text.trim()) {
            const command = {
                type: 'speak',
                text: text.trim(),
                timestamp: Date.now()
            };
            this.sendCommand(command);
            this.addLog('음성', `"${text}" 재생 요청`);
        }
    }
    
    handleCallCommand(button) {
        if (this.isInCall) {
            this.endCall();
            button.innerHTML = '<i class="fas fa-phone text-lg"></i><span>양방향통화</span>';
            button.classList.remove('bg-red-600', 'hover:bg-red-700');
            button.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
        } else {
            this.startCall();
            button.innerHTML = '<i class="fas fa-phone-slash text-lg"></i><span>통화 종료</span>';
            button.classList.remove('bg-indigo-600', 'hover:bg-indigo-700');
            button.classList.add('bg-red-600', 'hover:bg-red-700');
        }
    }
    
    handlePhotoCommand(button) {
        const command = {
            type: 'capture_photo',
            timestamp: Date.now()
        };
        
        this.sendCommand(command);
        this.showToast('사진을 촬영했습니다', 'success');
        
        // 촬영 효과
        this.showCaptureEffect();
    }
    
    handleArucoCommand(button) {
        const command = {
            type: 'scan_aruco',
            timestamp: Date.now()
        };
        
        this.sendCommand(command);
        this.addLog('ArUco', 'ArUco 마커 스캔 시작');
        
        // 시뮬레이션: 2초 후 마커 감지
        setTimeout(() => {
            if (window.detectionSystem && Math.random() > 0.3) {
                // 70% 확률로 마커 감지
                window.detectionSystem.triggerAruco(
                    Math.floor(Math.random() * 100), // 랜덤 ID
                    1 + Math.random() * 4 // 1-5m 거리
                );
            } else {
                this.addLog('ArUco', '주변에서 ArUco 마커를 찾을 수 없습니다');
                this.showToast('ArUco 마커가 감지되지 않았습니다', 'info');
            }
        }, 2000);
    }
    
    showCaptureEffect() {
        const videos = document.querySelectorAll('video');
        videos.forEach(video => {
            const flash = document.createElement('div');
            flash.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: white;
                opacity: 0.8;
                pointer-events: none;
                z-index: 100;
            `;
            
            video.parentElement.appendChild(flash);
            
            setTimeout(() => {
                flash.style.opacity = '0';
                setTimeout(() => {
                    flash.remove();
                }, 200);
            }, 100);
        });
    }
    
    startCall() {
        this.isInCall = true;
        this.addLog('통화', '양방향 통화 시작');
        // WebRTC 오디오 스트림 시작 로직
    }
    
    endCall() {
        this.isInCall = false;
        this.addLog('통화', '양방향 통화 종료');
        // WebRTC 오디오 스트림 종료 로직
    }
    
    sendCommand(command) {
        console.log('Sending command:', command);
        
        if (this.isConnected && this.dataChannel && this.dataChannel.readyState === 'open') {
            try {
                this.dataChannel.send(JSON.stringify(command));
            } catch (error) {
                console.error('Failed to send command:', error);
                this.addLog('오류', '명령 전송 실패');
            }
        } else {
            // 연결이 안된 상태에서는 시뮬레이션
            this.simulateCommandResponse(command);
        }
        
        this.commandQueue.push(command);
        if (this.commandQueue.length > 100) {
            this.commandQueue.shift();
        }
    }
    
    simulateCommandResponse(command) {
        // 실제 로봇이 연결되지 않은 상태에서의 시뮬레이션
        setTimeout(() => {
            switch (command.type) {
                case 'movement':
                    this.robotStatus.mode = '이동 중';
                    break;
                case 'stop':
                    this.robotStatus.mode = '대기';
                    break;
                case 'action':
                    this.robotStatus.mode = `${this.getActionName(command.action)} 중`;
                    setTimeout(() => {
                        this.robotStatus.mode = '대기';
                        this.updateRobotStatus();
                    }, 2000);
                    break;
            }
            this.updateRobotStatus();
        }, 100);
    }
    
    toggleConnection() {
        if (this.isConnected) {
            this.disconnect();
        } else {
            this.connect();
        }
    }
    
    async connect() {
        this.addLog('정보', 'WebRTC 연결 시도 중...');
        
        // 실제 WebRTC 연결 로직을 여기에 구현
        // 현재는 시뮬레이션
        try {
            await this.simulateConnection();
            this.updateConnectionStatus(true);
            this.addLog('성공', '로봇과 연결됨');
            this.showToast('로봇과 연결되었습니다', 'success');
        } catch (error) {
            this.addLog('오류', '연결 실패: ' + error.message);
            this.showToast('연결에 실패했습니다', 'error');
        }
    }
    
    disconnect() {
        if (this.webrtcConnection) {
            this.webrtcConnection.close();
        }
        
        this.updateConnectionStatus(false);
        this.addLog('정보', '로봇 연결 해제됨');
        this.showToast('연결이 해제되었습니다', 'info');
    }
    
    async simulateConnection() {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                // 70% 확률로 연결 성공
                if (Math.random() > 0.3) {
                    this.isConnected = true;
                    this.startVideoStreams();
                    resolve();
                } else {
                    reject(new Error('네트워크 오류'));
                }
            }, 2000);
        });
    }
    
    startVideoStreams() {
        // 비디오 스트림 시뮬레이션
        const rgbVideo = document.getElementById('rgbCamera');
        const lidarVideo = document.getElementById('lidarCamera');
        
        // 실제 구현에서는 WebRTC를 통해 받은 스트림 할당
        // rgbVideo.srcObject = remoteStream;
        // lidarVideo.srcObject = lidarStream;
        
        this.addLog('비디오', 'RGB 카메라 스트림 시작');
        this.addLog('비디오', 'Lidar 영상 스트림 시작');
    }
    
    updateConnectionStatus(connected) {
        const indicator = document.getElementById('connectionIndicator');
        const status = document.getElementById('connectionStatus');
        const connectBtn = document.querySelector('button:has(.fa-plug)');
        
        if (connected) {
            indicator.className = 'w-3 h-3 bg-green-500 rounded-full';
            status.textContent = '연결됨';
            if (connectBtn) {
                connectBtn.innerHTML = '<i class="fas fa-unlink mr-2"></i>연결 해제';
                connectBtn.className = connectBtn.className.replace('bg-blue-600 hover:bg-blue-700', 'bg-red-600 hover:bg-red-700');
            }
        } else {
            indicator.className = 'w-3 h-3 bg-red-500 rounded-full animate-pulse';
            status.textContent = '연결 끊김';
            if (connectBtn) {
                connectBtn.innerHTML = '<i class="fas fa-plug mr-2"></i>연결';
                connectBtn.className = connectBtn.className.replace('bg-red-600 hover:bg-red-700', 'bg-blue-600 hover:bg-blue-700');
            }
        }
        
        this.isConnected = connected;
        
        // 조이스틱 활성화/비활성화
        if (window.joystickController) {
            window.joystickController.setEnabled(connected);
        }
    }
    
    updateRobotStatus() {
        // 배터리 업데이트
        const batteryBar = document.querySelector('.w-12.h-2.bg-gray-600 .h-full.bg-green-500');
        const batteryText = batteryBar?.parentElement.nextElementSibling;
        if (batteryBar && batteryText) {
            batteryBar.style.width = this.robotStatus.battery + '%';
            batteryText.textContent = this.robotStatus.battery + '%';
        }
        
        // 모드 업데이트
        const modeElement = document.querySelector('[data-field="mode"]');
        if (modeElement) {
            modeElement.textContent = this.robotStatus.mode;
        } else {
            // 모드 표시 요소를 찾아서 업데이트
            const modeSpans = document.querySelectorAll('span');
            modeSpans.forEach(span => {
                if (span.previousElementSibling?.textContent?.includes('현재 모드')) {
                    span.textContent = this.robotStatus.mode;
                }
            });
        }
        
        // 위치 업데이트
        const positionSpans = document.querySelectorAll('span');
        positionSpans.forEach(span => {
            if (span.previousElementSibling?.textContent?.includes('위치')) {
                span.textContent = `X: ${this.robotStatus.position.x.toFixed(1)}, Y: ${this.robotStatus.position.y.toFixed(1)}`;
            }
        });
    }
    
    updateSystemInfo() {
        // CPU 사용률 업데이트
        this.updateProgressBar('CPU 사용률', this.systemInfo.cpu);
        
        // 메모리 사용률 업데이트
        this.updateProgressBar('메모리', this.systemInfo.memory);
        
        // 온도 업데이트
        const tempSpans = document.querySelectorAll('span');
        tempSpans.forEach(span => {
            if (span.previousElementSibling?.textContent?.includes('온도')) {
                span.textContent = this.robotStatus.temperature + '°C';
            }
        });
        
        // 업타임 업데이트
        const uptimeSpans = document.querySelectorAll('span');
        uptimeSpans.forEach(span => {
            if (span.previousElementSibling?.textContent?.includes('업타임')) {
                const hours = Math.floor(this.robotStatus.uptime / 3600);
                const minutes = Math.floor((this.robotStatus.uptime % 3600) / 60);
                const seconds = this.robotStatus.uptime % 60;
                span.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        });
    }
    
    updateProgressBar(label, value) {
        const spans = document.querySelectorAll('span');
        spans.forEach(span => {
            if (span.textContent?.includes(label)) {
                const progressBar = span.parentElement?.querySelector('.w-12.h-2 .h-full');
                const valueSpan = span.parentElement?.querySelector('span:last-child');
                if (progressBar && valueSpan) {
                    progressBar.style.width = value + '%';
                    valueSpan.textContent = value + '%';
                }
            }
        });
    }
    
    addLog(type, message) {
        const logContainer = document.getElementById('systemLog');
        if (!logContainer) return;
        
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = document.createElement('div');
        
        let color = 'text-gray-400';
        switch (type) {
            case '오류':
                color = 'text-red-400';
                break;
            case '성공':
                color = 'text-green-400';
                break;
            case '정보':
                color = 'text-blue-400';
                break;
            case '경고':
                color = 'text-yellow-400';
                break;
            case '명령':
                color = 'text-purple-400';
                break;
            case '비디오':
                color = 'text-cyan-400';
                break;
            case '음성':
                color = 'text-pink-400';
                break;
            case '통화':
                color = 'text-indigo-400';
                break;
        }
        
        logEntry.className = color;
        logEntry.textContent = `[${type}] ${message}`;
        
        logContainer.appendChild(logEntry);
        logContainer.scrollTop = logContainer.scrollHeight;
        
        // 로그 최대 100개 유지
        while (logContainer.children.length > 100) {
            logContainer.removeChild(logContainer.firstChild);
        }
    }
    
    showButtonFeedback(button) {
        button.classList.add('loading');
        
        setTimeout(() => {
            button.classList.remove('loading');
            button.classList.add('success');
            
            setTimeout(() => {
                button.classList.remove('success');
            }, 1000);
        }, 500);
    }
    
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease-out reverse';
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 300);
        }, 3000);
    }
    
    getActionName(action) {
        const actionNames = {
            'greet': '인사하기',
            'sit': '앉기',
            'stand': '일어서기',
            'wave': '손흔들기',
            'speak': '말하기',
            'call': '양방향통화',
            'photo': '사진찍기',
            'jump': '뛰기',
            'lie': '엎드려 숨기',
            'home': '제자리로',
            'charge': '충전하기',
            'elevator': '엘리베이터호출',
            'door': '문열기',
            'aruco': 'ArUco 마커읽기',
            'patrol1': '1구역 순찰',
            'patrol2': '2구역 순찰',
            'patrol3': '3구역 순찰',
            'patrol4': '4구역 순찰'
        };
        
        return actionNames[action] || action;
    }
    
    initializeVideoControls() {
        const videos = document.querySelectorAll('video');
        videos.forEach(video => {
            const container = video.parentElement;
            const fullscreenBtn = document.createElement('button');
            fullscreenBtn.className = 'video-fullscreen-btn';
            fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
            fullscreenBtn.addEventListener('click', () => {
                if (video.requestFullscreen) {
                    video.requestFullscreen();
                }
            });
            container.appendChild(fullscreenBtn);
        });
    }
    
    startStatusUpdates() {
        // 1초마다 상태 업데이트
        setInterval(() => {
            // 업타임 증가
            this.robotStatus.uptime++;
            
            // 배터리 시뮬레이션 (천천히 감소)
            if (Math.random() > 0.99) {
                this.robotStatus.battery = Math.max(0, this.robotStatus.battery - 1);
            }
            
            // CPU/메모리 사용률 시뮬레이션
            this.systemInfo.cpu = Math.max(20, Math.min(80, this.systemInfo.cpu + (Math.random() - 0.5) * 10));
            this.systemInfo.memory = Math.max(30, Math.min(90, this.systemInfo.memory + (Math.random() - 0.5) * 5));
            
            // 온도 시뮬레이션
            this.robotStatus.temperature = Math.max(35, Math.min(60, this.robotStatus.temperature + (Math.random() - 0.5) * 2));
            
            this.updateRobotStatus();
            this.updateSystemInfo();
        }, 1000);
    }
}

// 전역 변수로 로봇 컨트롤러 초기화
let robotController;

document.addEventListener('DOMContentLoaded', () => {
    robotController = new RobotController();
    
    // 전역 접근을 위해 window 객체에 할당
    window.robotController = robotController;
});