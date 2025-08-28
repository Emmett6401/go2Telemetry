// 이상 감지 및 ArUco 마커 감지 시스템
class DetectionSystem {
    constructor() {
        this.isEnabled = true;
        this.sensitivity = 'medium';
        this.alertMethod = 'all';
        
        this.detectionStats = {
            totalDetections: 0,
            fallenPerson: 0,
            intruder: 0,
            fire: 0,
            aruco: 0
        };
        
        this.currentDetections = {
            fallenPerson: false,
            intruder: false,
            fire: false,
            aruco: null
        };
        
        this.alerts = [];
        this.maxAlerts = 10;
        
        this.lastDetectionTime = null;
        
        this.initializeUI();
        this.bindEvents();
        this.startSimulation();
    }
    
    initializeUI() {
        // 감지 토글 이벤트
        const autoToggle = document.getElementById('autoDetectionToggle');
        if (autoToggle) {
            autoToggle.addEventListener('change', (e) => {
                this.isEnabled = e.target.checked;
                this.updateDetectionStatus();
            });
        }
        
        // 민감도 설정
        const sensitivitySelect = document.getElementById('detectionSensitivity');
        if (sensitivitySelect) {
            sensitivitySelect.addEventListener('change', (e) => {
                this.sensitivity = e.target.value;
                console.log('Detection sensitivity changed to:', this.sensitivity);
            });
        }
        
        // 알림 방식 설정
        const alertMethodSelect = document.getElementById('alertMethod');
        if (alertMethodSelect) {
            alertMethodSelect.addEventListener('change', (e) => {
                this.alertMethod = e.target.value;
                console.log('Alert method changed to:', this.alertMethod);
            });
        }
        
        // ArUco 마커로 이동 버튼
        const navigateBtn = document.getElementById('navigateToMarker');
        if (navigateBtn) {
            navigateBtn.addEventListener('click', () => {
                this.navigateToMarker();
            });
        }
    }
    
    bindEvents() {
        // 외부에서 감지 이벤트를 받을 수 있도록 전역 이벤트 리스너 추가
        window.addEventListener('detectionEvent', (event) => {
            this.handleDetectionEvent(event.detail);
        });
        
        // ArUco 마커 감지 이벤트
        window.addEventListener('arucoDetected', (event) => {
            this.handleArucoDetection(event.detail);
        });
    }
    
    handleDetectionEvent(detection) {
        if (!this.isEnabled) return;
        
        const { type, confidence, location, timestamp } = detection;
        
        // 민감도에 따른 필터링
        const minConfidence = this.getMinConfidence();
        if (confidence < minConfidence) return;
        
        this.currentDetections[type] = true;
        this.detectionStats[type]++;
        this.detectionStats.totalDetections++;
        this.lastDetectionTime = timestamp || Date.now();
        
        // UI 업데이트
        this.updateDetectionUI(type, true);
        
        // 알림 생성
        this.createAlert(type, confidence, location);
        
        // 로그 추가
        if (window.robotController) {
            window.robotController.addLog('감지', `${this.getDetectionName(type)} 감지됨 (신뢰도: ${Math.round(confidence * 100)}%)`);
        }
        
        // 자동 대응 처리
        this.handleAutoResponse(type, location);
        
        // 일정 시간 후 상태 초기화 (쓰러진 사람과 화재는 지속적 감지)
        if (type === 'intruder') {
            setTimeout(() => {
                this.currentDetections[type] = false;
                this.updateDetectionUI(type, false);
            }, 10000); // 10초 후 초기화
        }
    }
    
    handleArucoDetection(markerData) {
        const { id, position, rotation, distance, corners } = markerData;
        
        this.currentDetections.aruco = markerData;
        this.detectionStats.aruco++;
        this.detectionStats.totalDetections++;
        this.lastDetectionTime = Date.now();
        
        // ArUco UI 업데이트
        this.updateArucoUI(markerData);
        
        // 알림 생성
        this.createArucoAlert(markerData);
        
        // 로그 추가
        if (window.robotController) {
            window.robotController.addLog('ArUco', `마커 ID ${id} 감지됨 (거리: ${distance.toFixed(1)}m)`);
        }
    }
    
    getMinConfidence() {
        switch (this.sensitivity) {
            case 'low': return 0.8;
            case 'medium': return 0.6;
            case 'high': return 0.4;
            default: return 0.6;
        }
    }
    
    updateDetectionUI(type, isDetected) {
        const statusElement = document.getElementById(`${type}Status`);
        const textElement = document.getElementById(`${type}Text`);
        
        if (statusElement && textElement) {
            if (isDetected) {
                statusElement.className = 'w-3 h-3 bg-red-500 rounded-full animate-pulse';
                textElement.textContent = '감지됨';
                textElement.className = 'text-xs text-red-600 font-medium';
            } else {
                statusElement.className = 'w-3 h-3 bg-green-500 rounded-full';
                textElement.textContent = '정상';
                textElement.className = 'text-xs text-gray-600';
            }
        }
        
        this.updateStatistics();
    }
    
    updateArucoUI(markerData) {
        const statusElement = document.getElementById('arucoStatus');
        const textElement = document.getElementById('arucoText');
        const infoContainer = document.getElementById('arucoInfo');
        const detailsContainer = document.getElementById('markerDetails');
        
        if (markerData) {
            // 상태 표시 업데이트
            if (statusElement) {
                statusElement.className = 'w-3 h-3 bg-blue-500 rounded-full animate-pulse';
            }
            if (textElement) {
                textElement.textContent = `ID: ${markerData.id}`;
                textElement.className = 'text-xs text-blue-600 font-medium';
            }
            
            // 상세 정보 표시
            if (infoContainer) {
                infoContainer.innerHTML = `
                    <div class="text-sm text-green-600 text-center py-2 font-medium">
                        <i class="fas fa-check-circle mr-1"></i>
                        마커가 감지되었습니다
                    </div>
                `;
            }
            
            // 마커 세부 정보 업데이트
            if (detailsContainer) {
                detailsContainer.classList.remove('hidden');
                
                document.getElementById('markerId').textContent = markerData.id;
                document.getElementById('markerPosition').textContent = 
                    `${markerData.position.x.toFixed(1)}, ${markerData.position.y.toFixed(1)}`;
                document.getElementById('markerRotation').textContent = 
                    `${markerData.rotation.toFixed(1)}°`;
                document.getElementById('markerDistance').textContent = 
                    `${markerData.distance.toFixed(1)} m`;
            }
        } else {
            // 마커 감지 안됨
            if (statusElement) {
                statusElement.className = 'w-3 h-3 bg-gray-400 rounded-full';
            }
            if (textElement) {
                textElement.textContent = '대기';
                textElement.className = 'text-xs text-gray-600';
            }
            if (infoContainer) {
                infoContainer.innerHTML = `
                    <div class="text-sm text-gray-500 text-center py-2">
                        마커가 감지되지 않았습니다
                    </div>
                `;
            }
            if (detailsContainer) {
                detailsContainer.classList.add('hidden');
            }
        }
        
        this.updateStatistics();
    }
    
    updateStatistics() {
        const totalElement = document.getElementById('totalDetections');
        const lastElement = document.getElementById('lastDetection');
        
        if (totalElement) {
            totalElement.textContent = this.detectionStats.totalDetections;
        }
        
        if (lastElement && this.lastDetectionTime) {
            const timeAgo = this.getTimeAgo(this.lastDetectionTime);
            lastElement.textContent = timeAgo;
        }
    }
    
    createAlert(type, confidence, location) {
        const alert = {
            id: Date.now(),
            type: type,
            message: this.getAlertMessage(type, confidence),
            confidence: confidence,
            location: location,
            timestamp: Date.now(),
            severity: this.getAlertSeverity(type)
        };
        
        this.alerts.unshift(alert);
        
        // 최대 알림 수 제한
        if (this.alerts.length > this.maxAlerts) {
            this.alerts = this.alerts.slice(0, this.maxAlerts);
        }
        
        this.updateAlertsUI();
        this.showAlert(alert);
    }
    
    createArucoAlert(markerData) {
        const alert = {
            id: Date.now(),
            type: 'aruco',
            message: `ArUco 마커 ID ${markerData.id} 감지 (거리: ${markerData.distance.toFixed(1)}m)`,
            markerData: markerData,
            timestamp: Date.now(),
            severity: 'info'
        };
        
        this.alerts.unshift(alert);
        
        if (this.alerts.length > this.maxAlerts) {
            this.alerts = this.alerts.slice(0, this.maxAlerts);
        }
        
        this.updateAlertsUI();
        this.showAlert(alert);
    }
    
    updateAlertsUI() {
        const alertsContainer = document.getElementById('alertsContainer');
        if (!alertsContainer) return;
        
        if (this.alerts.length === 0) {
            alertsContainer.innerHTML = `
                <div class="text-sm text-gray-500 text-center py-2">
                    현재 알림이 없습니다
                </div>
            `;
            return;
        }
        
        const alertsHTML = this.alerts.slice(0, 5).map(alert => {
            const timeAgo = this.getTimeAgo(alert.timestamp);
            const severityClass = this.getSeverityClass(alert.severity);
            const icon = this.getAlertIcon(alert.type);
            
            return `
                <div class="bg-white border-l-4 ${severityClass} rounded p-2 shadow-sm">
                    <div class="flex items-start space-x-2">
                        <i class="${icon} text-sm mt-0.5"></i>
                        <div class="flex-1 min-w-0">
                            <div class="text-sm font-medium text-gray-900">${alert.message}</div>
                            <div class="text-xs text-gray-500 mt-1">${timeAgo}</div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        alertsContainer.innerHTML = alertsHTML;
    }
    
    showAlert(alert) {
        // 토스트 알림 표시
        if (this.alertMethod === 'all' || this.alertMethod === 'visual') {
            if (window.robotController) {
                const toastType = alert.severity === 'critical' ? 'error' : 
                                 alert.severity === 'warning' ? 'error' : 'info';
                window.robotController.showToast(alert.message, toastType);
            }
        }
        
        // 음성 알림 (실제 구현에서는 TTS 사용)
        if (this.alertMethod === 'all' || this.alertMethod === 'audio') {
            this.playAlertSound(alert.severity);
        }
        
        // 긴급 상황일 경우 화면 플래시 효과
        if (alert.severity === 'critical') {
            this.showCriticalAlert();
        }
    }
    
    playAlertSound(severity) {
        // 실제 구현에서는 오디오 파일 재생
        console.log(`Playing alert sound for severity: ${severity}`);
        
        // 브라우저 내장 소리 사용 (개발용)
        if (severity === 'critical') {
            // 3번 비프음
            for (let i = 0; i < 3; i++) {
                setTimeout(() => {
                    this.beep(800, 200);
                }, i * 300);
            }
        } else {
            this.beep(600, 200);
        }
    }
    
    beep(frequency = 520, duration = 200) {
        // Web Audio API를 사용한 비프음 생성
        if (typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined') {
            const audioContext = new (AudioContext || webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration / 1000);
        }
    }
    
    showCriticalAlert() {
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(239, 68, 68, 0.2);
            z-index: 9998;
            pointer-events: none;
            animation: criticalFlash 0.5s 4;
        `;
        
        // CSS 애니메이션 추가
        const style = document.createElement('style');
        style.textContent = `
            @keyframes criticalFlash {
                0%, 100% { opacity: 0; }
                50% { opacity: 1; }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(overlay);
        
        setTimeout(() => {
            overlay.remove();
            style.remove();
        }, 2000);
    }
    
    handleAutoResponse(type, location) {
        // 자동 대응 로직
        switch (type) {
            case 'fallenPerson':
                this.handleFallenPersonResponse(location);
                break;
            case 'intruder':
                this.handleIntruderResponse(location);
                break;
            case 'fire':
                this.handleFireResponse(location);
                break;
        }
    }
    
    handleFallenPersonResponse(location) {
        if (window.robotController) {
            window.robotController.addLog('자동대응', '쓰러진 사람 감지 - 응급 프로토콜 시작');
            
            // 자동으로 해당 위치로 이동하고 사진 촬영
            setTimeout(() => {
                if (window.robotController) {
                    window.robotController.executeCommand('photo');
                    window.robotController.addLog('자동대응', '응급상황 사진 촬영 완료');
                }
            }, 2000);
        }
    }
    
    handleIntruderResponse(location) {
        if (window.robotController) {
            window.robotController.addLog('자동대응', '침입자 감지 - 보안 프로토콜 시작');
            
            // 자동으로 사진 촬영 및 추적
            setTimeout(() => {
                if (window.robotController) {
                    window.robotController.executeCommand('photo');
                    window.robotController.addLog('자동대응', '침입자 증거 사진 촬영');
                }
            }, 1000);
        }
    }
    
    handleFireResponse(location) {
        if (window.robotController) {
            window.robotController.addLog('자동대응', '화재 감지 - 화재 대응 프로토콜 시작');
            
            // 즉시 대피 및 알림
            if (window.joystickController) {
                window.joystickController.sendStopCommand();
            }
            
            setTimeout(() => {
                if (window.robotController) {
                    window.robotController.executeCommand('home');
                    window.robotController.addLog('자동대응', '안전 지역으로 대피 중');
                }
            }, 500);
        }
    }
    
    navigateToMarker() {
        if (!this.currentDetections.aruco) {
            if (window.robotController) {
                window.robotController.showToast('감지된 마커가 없습니다', 'error');
            }
            return;
        }
        
        const markerData = this.currentDetections.aruco;
        
        if (window.robotController) {
            window.robotController.addLog('네비게이션', `ArUco 마커 ID ${markerData.id}로 이동 시작`);
            window.robotController.showToast(`마커 ID ${markerData.id}로 이동 중...`, 'info');
        }
        
        // 실제 구현에서는 경로 계획 및 자동 네비게이션 실행
        console.log('Navigating to ArUco marker:', markerData);
    }
    
    // 시뮬레이션 함수들
    startSimulation() {
        // 개발/테스트용 시뮬레이션
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            console.log('Detection simulation started');
            
            // 10초마다 랜덤 이벤트 생성
            setInterval(() => {
                if (Math.random() > 0.7) { // 30% 확률
                    this.generateRandomDetection();
                }
            }, 10000);
            
            // ArUco 마커 시뮬레이션 (20초마다)
            setInterval(() => {
                if (Math.random() > 0.8) { // 20% 확률
                    this.generateRandomAruco();
                }
            }, 20000);
        }
    }
    
    generateRandomDetection() {
        const types = ['fallenPerson', 'intruder', 'fire'];
        const type = types[Math.floor(Math.random() * types.length)];
        
        const detection = {
            type: type,
            confidence: 0.5 + Math.random() * 0.4, // 0.5-0.9
            location: {
                x: Math.random() * 10 - 5, // -5 to 5
                y: Math.random() * 10 - 5
            },
            timestamp: Date.now()
        };
        
        this.handleDetectionEvent(detection);
    }
    
    generateRandomAruco() {
        const markerData = {
            id: Math.floor(Math.random() * 100),
            position: {
                x: Math.random() * 10 - 5,
                y: Math.random() * 10 - 5
            },
            rotation: Math.random() * 360,
            distance: 1 + Math.random() * 5, // 1-6m
            corners: [] // 실제로는 4개 코너 좌표
        };
        
        this.handleArucoDetection(markerData);
        
        // 5초 후 마커 사라짐 시뮬레이션
        setTimeout(() => {
            this.currentDetections.aruco = null;
            this.updateArucoUI(null);
        }, 5000);
    }
    
    // 유틸리티 함수들
    getDetectionName(type) {
        const names = {
            fallenPerson: '쓰러진 사람',
            intruder: '침입자',
            fire: '화재',
            aruco: 'ArUco 마커'
        };
        return names[type] || type;
    }
    
    getAlertMessage(type, confidence) {
        const name = this.getDetectionName(type);
        const conf = Math.round(confidence * 100);
        return `${name} 감지됨 (신뢰도: ${conf}%)`;
    }
    
    getAlertSeverity(type) {
        switch (type) {
            case 'fire': return 'critical';
            case 'fallenPerson': return 'critical';
            case 'intruder': return 'warning';
            default: return 'info';
        }
    }
    
    getSeverityClass(severity) {
        switch (severity) {
            case 'critical': return 'border-red-500';
            case 'warning': return 'border-orange-500';
            case 'info': return 'border-blue-500';
            default: return 'border-gray-300';
        }
    }
    
    getAlertIcon(type) {
        switch (type) {
            case 'fallenPerson': return 'fas fa-user-injured text-red-500';
            case 'intruder': return 'fas fa-user-secret text-orange-500';
            case 'fire': return 'fas fa-fire text-red-500';
            case 'aruco': return 'fas fa-qrcode text-blue-500';
            default: return 'fas fa-exclamation-circle';
        }
    }
    
    getTimeAgo(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;
        
        if (diff < 60000) return '방금 전';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}분 전`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}시간 전`;
        return `${Math.floor(diff / 86400000)}일 전`;
    }
    
    updateDetectionStatus() {
        const message = this.isEnabled ? '이상 감지 시스템 활성화됨' : '이상 감지 시스템 비활성화됨';
        if (window.robotController) {
            window.robotController.addLog('시스템', message);
        }
    }
    
    // 외부에서 호출할 수 있는 메서드들
    clearAllAlerts() {
        this.alerts = [];
        this.updateAlertsUI();
    }
    
    getDetectionStats() {
        return { ...this.detectionStats };
    }
    
    getCurrentDetections() {
        return { ...this.currentDetections };
    }
    
    // 수동으로 감지 이벤트 트리거 (테스트용)
    triggerDetection(type, confidence = 0.8, location = { x: 0, y: 0 }) {
        this.handleDetectionEvent({ type, confidence, location, timestamp: Date.now() });
    }
    
    triggerAruco(id = 42, distance = 2.5) {
        const markerData = {
            id: id,
            position: { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1 },
            rotation: Math.random() * 360,
            distance: distance,
            corners: []
        };
        this.handleArucoDetection(markerData);
    }
}

// 전역 변수로 감지 시스템 초기화
let detectionSystem;

document.addEventListener('DOMContentLoaded', () => {
    detectionSystem = new DetectionSystem();
    
    // 전역 접근을 위해 window 객체에 할당
    window.detectionSystem = detectionSystem;
    
    // 디버그용 전역 함수들
    window.triggerDetection = (type, confidence) => detectionSystem.triggerDetection(type, confidence);
    window.triggerAruco = (id, distance) => detectionSystem.triggerAruco(id, distance);
});