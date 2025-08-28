// 메인 애플리케이션 시스템
class MainApp {
    constructor() {
        this.isInitialized = false;
        this.modules = {};
        
        this.initialize();
    }
    
    async initialize() {
        console.log('Unitree Go2 원격제어 시스템 초기화 중...');
        
        // 필수 모듈들이 로드될 때까지 대기
        await this.waitForModules();
        
        // 애플리케이션 설정
        this.setupGlobalSettings();
        
        // 키보드 단축키 설정
        this.setupKeyboardShortcuts();
        
        // 반응형 레이아웃 설정
        this.setupResponsiveLayout();
        
        // 에러 핸들링 설정
        this.setupErrorHandling();
        
        // PWA 기능 설정
        this.setupPWA();
        
        this.isInitialized = true;
        console.log('시스템 초기화 완료');
        
        // 초기화 완료 알림
        this.showWelcomeMessage();
    }
    
    async waitForModules() {
        const maxWaitTime = 10000; // 10초 대기
        const checkInterval = 100; // 100ms마다 체크
        let waitTime = 0;
        
        return new Promise((resolve, reject) => {
            const checkModules = () => {
                if (window.robotController && window.joystickController) {
                    this.modules.robotController = window.robotController;
                    this.modules.joystickController = window.joystickController;
                    resolve();
                } else if (waitTime >= maxWaitTime) {
                    reject(new Error('모듈 로딩 시간 초과'));
                } else {
                    waitTime += checkInterval;
                    setTimeout(checkModules, checkInterval);
                }
            };
            
            checkModules();
        });
    }
    
    setupGlobalSettings() {
        // 전역 설정
        this.settings = {
            theme: 'dark',
            language: 'ko',
            autoReconnect: true,
            videoQuality: 'high',
            audioEnabled: true,
            notifications: true,
            keyboardControls: true,
            joystickSensitivity: 1.0,
            commandTimeout: 5000
        };
        
        // 로컬 스토리지에서 설정 불러오기
        this.loadSettings();
        
        // 설정 적용
        this.applySettings();
    }
    
    loadSettings() {
        try {
            const savedSettings = localStorage.getItem('go2_settings');
            if (savedSettings) {
                const parsed = JSON.parse(savedSettings);
                this.settings = { ...this.settings, ...parsed };
            }
        } catch (error) {
            console.error('설정 로딩 실패:', error);
        }
    }
    
    saveSettings() {
        try {
            localStorage.setItem('go2_settings', JSON.stringify(this.settings));
        } catch (error) {
            console.error('설정 저장 실패:', error);
        }
    }
    
    applySettings() {
        // 테마 적용
        document.body.className = document.body.className.replace(/theme-\\w+/g, '');
        document.body.classList.add(`theme-${this.settings.theme}`);
        
        // 조이스틱 민감도 적용
        if (this.modules.joystickController) {
            // 조이스틱 민감도 설정 로직
        }
    }
    
    setupKeyboardShortcuts() {
        if (!this.settings.keyboardControls) return;
        
        document.addEventListener('keydown', (event) => {
            // Ctrl/Cmd 키 조합 단축키
            if (event.ctrlKey || event.metaKey) {
                switch (event.key) {
                    case '1':
                        event.preventDefault();
                        this.executeQuickAction('greet');
                        break;
                    case '2':
                        event.preventDefault();
                        this.executeQuickAction('sit');
                        break;
                    case '3':
                        event.preventDefault();
                        this.executeQuickAction('stand');
                        break;
                    case 'c':
                        event.preventDefault();
                        this.modules.robotController.toggleConnection();
                        break;
                    case 'p':
                        event.preventDefault();
                        this.executeQuickAction('photo');
                        break;
                    case 's':
                        event.preventDefault();
                        this.executeQuickAction('stop');
                        break;
                }
            }
            
            // ESC 키로 모든 동작 정지
            if (event.key === 'Escape') {
                this.emergencyStop();
            }
            
            // F11로 전체화면 토글
            if (event.key === 'F11') {
                event.preventDefault();
                this.toggleFullscreen();
            }
        });
    }
    
    setupResponsiveLayout() {
        // 화면 크기 변경 감지
        window.addEventListener('resize', () => {
            this.handleResize();
        });
        
        // 초기 레이아웃 설정
        this.handleResize();
        
        // 디바이스 방향 변경 감지 (모바일)
        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                this.handleResize();
            }, 100);
        });
    }
    
    handleResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        // 모바일 레이아웃 조정
        if (width < 768) {
            document.body.classList.add('mobile-layout');
            this.adjustMobileLayout();
        } else {
            document.body.classList.remove('mobile-layout');
        }
        
        // 조이스틱 크기 조정
        if (this.modules.joystickController) {
            this.modules.joystickController.initializeJoystick();
        }
        
        // 비디오 컨테이너 크기 조정
        this.adjustVideoLayout();
    }
    
    adjustMobileLayout() {
        // 모바일에서 버튼 크기 조정
        const controlButtons = document.querySelectorAll('.control-btn');
        controlButtons.forEach(btn => {
            btn.classList.add('mobile-btn');
        });
        
        // 사이드바를 하단으로 이동
        const sidebar = document.querySelector('.xl\\:col-span-1');
        if (sidebar) {
            sidebar.classList.add('mobile-sidebar');
        }
    }
    
    adjustVideoLayout() {
        const videos = document.querySelectorAll('video');
        videos.forEach(video => {
            // 비디오 비율 유지하면서 크기 조정
            const container = video.parentElement;
            if (container) {
                container.style.aspectRatio = '16/9';
            }
        });
    }
    
    setupErrorHandling() {
        // 전역 에러 핸들러
        window.addEventListener('error', (event) => {
            console.error('전역 에러:', event.error);
            this.handleError(event.error);
        });
        
        // Promise rejection 핸들러
        window.addEventListener('unhandledrejection', (event) => {
            console.error('처리되지 않은 Promise 거부:', event.reason);
            this.handleError(event.reason);
        });
    }
    
    handleError(error) {
        const errorMessage = error.message || '알 수 없는 오류가 발생했습니다';
        
        if (this.modules.robotController) {
            this.modules.robotController.addLog('오류', errorMessage);
        }
        
        // 심각한 에러의 경우 자동 복구 시도
        if (this.isCriticalError(error)) {
            this.attemptRecovery();
        }
    }
    
    isCriticalError(error) {
        const criticalKeywords = ['network', 'connection', 'webrtc', 'timeout'];
        const errorString = error.toString().toLowerCase();
        
        return criticalKeywords.some(keyword => errorString.includes(keyword));
    }
    
    attemptRecovery() {
        console.log('자동 복구 시도 중...');
        
        if (this.modules.robotController) {
            this.modules.robotController.addLog('정보', '시스템 자동 복구 시도 중');
            
            // 연결 재시도
            if (this.settings.autoReconnect && this.modules.robotController.isConnected === false) {
                setTimeout(() => {
                    this.modules.robotController.connect();
                }, 3000);
            }
        }
    }
    
    setupPWA() {
        // 서비스 워커 등록
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('서비스 워커 등록 성공:', registration);
                })
                .catch(error => {
                    console.log('서비스 워커 등록 실패:', error);
                });
        }
        
        // PWA 설치 프롬프트
        let deferredPrompt;
        
        window.addEventListener('beforeinstallprompt', (event) => {
            event.preventDefault();
            deferredPrompt = event;
            
            // 설치 버튼 표시
            this.showInstallButton(deferredPrompt);
        });
        
        // PWA 설치 감지
        window.addEventListener('appinstalled', () => {
            console.log('PWA 설치됨');
            if (this.modules.robotController) {
                this.modules.robotController.addLog('정보', 'PWA가 설치되었습니다');
            }
        });
    }
    
    showInstallButton(deferredPrompt) {
        const installBtn = document.createElement('button');
        installBtn.className = 'fixed bottom-4 left-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg z-50';
        installBtn.innerHTML = '<i class="fas fa-download mr-2"></i>앱 설치';
        
        installBtn.addEventListener('click', async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                
                if (outcome === 'accepted') {
                    console.log('사용자가 PWA 설치를 승인했습니다');
                } else {
                    console.log('사용자가 PWA 설치를 거부했습니다');
                }
                
                deferredPrompt = null;
                installBtn.remove();
            }
        });
        
        document.body.appendChild(installBtn);
        
        // 10초 후 자동으로 숨김
        setTimeout(() => {
            if (installBtn.parentElement) {
                installBtn.remove();
            }
        }, 10000);
    }
    
    executeQuickAction(action) {
        if (this.modules.robotController) {
            this.modules.robotController.executeCommand(action);
        }
    }
    
    emergencyStop() {
        console.log('긴급 정지 활성화');
        
        if (this.modules.robotController) {
            this.modules.robotController.sendCommand({
                type: 'emergency_stop',
                timestamp: Date.now()
            });
            this.modules.robotController.addLog('경고', '긴급 정지 활성화됨');
        }
        
        if (this.modules.joystickController) {
            this.modules.joystickController.sendStopCommand();
        }
        
        // 시각적 피드백
        this.showEmergencyStopEffect();
    }
    
    showEmergencyStopEffect() {
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(239, 68, 68, 0.3);
            z-index: 9999;
            pointer-events: none;
            animation: pulse 0.5s 3;
        `;
        
        document.body.appendChild(overlay);
        
        setTimeout(() => {
            overlay.remove();
        }, 1500);
    }
    
    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log('전체화면 진입 실패:', err);
            });
        } else {
            document.exitFullscreen();
        }
    }
    
    showWelcomeMessage() {
        if (this.modules.robotController) {
            this.modules.robotController.addLog('시스템', 'Unitree Go2 원격제어 시스템 준비 완료');
            this.modules.robotController.addLog('정보', '키보드 단축키: Ctrl+C(연결), Ctrl+P(사진), ESC(긴급정지)');
            
            this.modules.robotController.showToast('시스템이 준비되었습니다', 'success');
        }
    }
    
    // 외부에서 호출할 수 있는 메서드들
    getStatus() {
        return {
            initialized: this.isInitialized,
            settings: this.settings,
            modules: Object.keys(this.modules),
            robotConnected: this.modules.robotController?.isConnected || false
        };
    }
    
    updateSetting(key, value) {
        if (this.settings.hasOwnProperty(key)) {
            this.settings[key] = value;
            this.saveSettings();
            this.applySettings();
            
            if (this.modules.robotController) {
                this.modules.robotController.addLog('설정', `${key} 변경됨: ${value}`);
            }
        }
    }
    
    exportLogs() {
        const logs = document.getElementById('systemLog')?.innerHTML || '';
        const blob = new Blob([logs], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.download = `go2_logs_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.html`;
        a.href = url;
        a.click();
        
        URL.revokeObjectURL(url);
    }
    
    resetSystem() {
        if (confirm('시스템을 초기화하시겠습니까? 모든 설정이 기본값으로 돌아갑니다.')) {
            localStorage.removeItem('go2_settings');
            location.reload();
        }
    }
}

// 디버그용 콘솔 명령어들
window.go2Debug = {
    getStatus: () => window.mainApp?.getStatus(),
    emergencyStop: () => window.mainApp?.emergencyStop(),
    exportLogs: () => window.mainApp?.exportLogs(),
    resetSystem: () => window.mainApp?.resetSystem(),
    connectRobot: () => window.robotController?.connect(),
    disconnectRobot: () => window.robotController?.disconnect(),
    getJoystickState: () => window.joystickController?.getState(),
    
    // 이상 감지 시스템 디버그
    triggerFire: () => window.detectionSystem?.triggerDetection('fire', 0.95),
    triggerIntruder: () => window.detectionSystem?.triggerDetection('intruder', 0.8),
    triggerFallenPerson: () => window.detectionSystem?.triggerDetection('fallenPerson', 0.9),
    triggerAruco: (id = 42) => window.detectionSystem?.triggerAruco(id, 2.0),
    getDetectionStats: () => window.detectionSystem?.getDetectionStats(),
    clearAlerts: () => window.detectionSystem?.clearAllAlerts(),
    
    help: () => {
        console.log(`
사용 가능한 디버그 명령어:

시스템 제어:
- go2Debug.getStatus() : 시스템 상태 확인
- go2Debug.emergencyStop() : 긴급 정지
- go2Debug.exportLogs() : 로그 내보내기
- go2Debug.resetSystem() : 시스템 초기화

로봇 제어:
- go2Debug.connectRobot() : 로봇 연결
- go2Debug.disconnectRobot() : 로봇 연결해제
- go2Debug.getJoystickState() : 조이스틱 상태 확인

이상 감지 테스트:
- go2Debug.triggerFire() : 화재 감지 시뮬레이션
- go2Debug.triggerIntruder() : 침입자 감지 시뮬레이션
- go2Debug.triggerFallenPerson() : 쓰러진 사람 감지 시뮬레이션
- go2Debug.triggerAruco(id) : ArUco 마커 감지 시뮬레이션
- go2Debug.getDetectionStats() : 감지 통계 확인
- go2Debug.clearAlerts() : 모든 알림 제거
        `);
    }
};

// 메인 애플리케이션 초기화
let mainApp;

document.addEventListener('DOMContentLoaded', () => {
    mainApp = new MainApp();
    
    // 전역 접근을 위해 window 객체에 할당
    window.mainApp = mainApp;
    
    // 페이지 언로드 시 정리
    window.addEventListener('beforeunload', () => {
        if (mainApp.modules.robotController?.isConnected) {
            mainApp.modules.robotController.disconnect();
        }
    });
    
    // 개발 모드에서 디버그 도움말 표시
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        console.log('개발 모드 활성화됨. go2Debug.help() 명령어로 디버그 기능을 확인하세요.');
    }
});