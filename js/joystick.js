// 조이스틱 제어 시스템
class JoystickController {
    constructor() {
        this.joystickArea = document.getElementById('joystickArea');
        this.joystickKnob = document.getElementById('joystickKnob');
        this.speedSlider = document.getElementById('speedSlider');
        this.speedValue = document.getElementById('speedValue');
        
        this.isDragging = false;
        this.centerX = 0;
        this.centerY = 0;
        this.maxDistance = 0;
        this.currentPosition = { x: 0, y: 0 };
        this.currentDirection = { x: 0, y: 0 };
        
        this.initializeJoystick();
        this.bindEvents();
    }
    
    initializeJoystick() {
        const rect = this.joystickArea.getBoundingClientRect();
        this.centerX = rect.width / 2;
        this.centerY = rect.height / 2;
        this.maxDistance = (rect.width / 2) - (this.joystickKnob.offsetWidth / 2);
        
        // 초기 위치 설정
        this.resetKnobPosition();
    }
    
    bindEvents() {
        // 마우스 이벤트
        this.joystickKnob.addEventListener('mousedown', this.startDrag.bind(this));
        document.addEventListener('mousemove', this.drag.bind(this));
        document.addEventListener('mouseup', this.stopDrag.bind(this));
        
        // 터치 이벤트
        this.joystickKnob.addEventListener('touchstart', this.startDragTouch.bind(this));
        document.addEventListener('touchmove', this.dragTouch.bind(this));
        document.addEventListener('touchend', this.stopDrag.bind(this));
        
        // 방향키 이벤트
        const directionButtons = document.querySelectorAll('.direction-btn');
        directionButtons.forEach(btn => {
            btn.addEventListener('mousedown', this.handleDirectionPress.bind(this));
            btn.addEventListener('mouseup', this.handleDirectionRelease.bind(this));
            btn.addEventListener('touchstart', this.handleDirectionPress.bind(this));
            btn.addEventListener('touchend', this.handleDirectionRelease.bind(this));
        });
        
        // 속도 슬라이더 이벤트
        this.speedSlider.addEventListener('input', this.updateSpeed.bind(this));
        
        // 키보드 이벤트
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        document.addEventListener('keyup', this.handleKeyUp.bind(this));
        
        // 윈도우 리사이즈 이벤트
        window.addEventListener('resize', () => {
            this.initializeJoystick();
        });
    }
    
    startDrag(event) {
        event.preventDefault();
        this.isDragging = true;
        this.joystickKnob.classList.add('dragging');
        document.body.style.userSelect = 'none';
    }
    
    startDragTouch(event) {
        event.preventDefault();
        this.isDragging = true;
        this.joystickKnob.classList.add('dragging');
    }
    
    drag(event) {
        if (!this.isDragging) return;
        
        const rect = this.joystickArea.getBoundingClientRect();
        const x = event.clientX - rect.left - this.centerX;
        const y = event.clientY - rect.top - this.centerY;
        
        this.updateKnobPosition(x, y);
    }
    
    dragTouch(event) {
        if (!this.isDragging) return;
        
        const touch = event.touches[0];
        const rect = this.joystickArea.getBoundingClientRect();
        const x = touch.clientX - rect.left - this.centerX;
        const y = touch.clientY - rect.top - this.centerY;
        
        this.updateKnobPosition(x, y);
    }
    
    updateKnobPosition(x, y) {
        const distance = Math.sqrt(x * x + y * y);
        
        if (distance <= this.maxDistance) {
            this.currentPosition.x = x;
            this.currentPosition.y = y;
        } else {
            const angle = Math.atan2(y, x);
            this.currentPosition.x = Math.cos(angle) * this.maxDistance;
            this.currentPosition.y = Math.sin(angle) * this.maxDistance;
        }
        
        // 노브 위치 업데이트
        this.joystickKnob.style.transform = `translate(${this.centerX + this.currentPosition.x - this.joystickKnob.offsetWidth/2}px, ${this.centerY + this.currentPosition.y - this.joystickKnob.offsetHeight/2}px)`;
        
        // 방향 벡터 계산 (-1 ~ 1 범위)
        this.currentDirection.x = this.currentPosition.x / this.maxDistance;
        this.currentDirection.y = -this.currentPosition.y / this.maxDistance; // Y축 반전
        
        // 로봇 제어 명령 전송
        this.sendMovementCommand();
    }
    
    stopDrag() {
        if (!this.isDragging) return;
        
        this.isDragging = false;
        this.joystickKnob.classList.remove('dragging');
        document.body.style.userSelect = '';
        
        // 조이스틱을 중앙으로 되돌림
        this.resetKnobPosition();
        
        // 정지 명령 전송
        this.sendStopCommand();
    }
    
    resetKnobPosition() {
        this.currentPosition = { x: 0, y: 0 };
        this.currentDirection = { x: 0, y: 0 };
        this.joystickKnob.style.transform = `translate(-50%, -50%)`;
    }
    
    handleDirectionPress(event) {
        const direction = event.target.closest('.direction-btn')?.dataset.direction;
        if (!direction) return;
        
        event.target.closest('.direction-btn').classList.add('active');
        
        switch (direction) {
            case 'forward':
                this.currentDirection = { x: 0, y: 1 };
                break;
            case 'backward':
                this.currentDirection = { x: 0, y: -1 };
                break;
            case 'left':
                this.currentDirection = { x: -1, y: 0 };
                break;
            case 'right':
                this.currentDirection = { x: 1, y: 0 };
                break;
            case 'stop':
                this.currentDirection = { x: 0, y: 0 };
                this.sendStopCommand();
                return;
        }
        
        this.sendMovementCommand();
    }
    
    handleDirectionRelease(event) {
        const btn = event.target.closest('.direction-btn');
        if (btn) {
            btn.classList.remove('active');
        }
        
        if (event.target.closest('.direction-btn')?.dataset.direction !== 'stop') {
            this.currentDirection = { x: 0, y: 0 };
            this.sendStopCommand();
        }
    }
    
    handleKeyDown(event) {
        // 키보드 방향키 지원
        switch (event.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                event.preventDefault();
                this.currentDirection = { x: 0, y: 1 };
                this.sendMovementCommand();
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                event.preventDefault();
                this.currentDirection = { x: 0, y: -1 };
                this.sendMovementCommand();
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                event.preventDefault();
                this.currentDirection = { x: -1, y: 0 };
                this.sendMovementCommand();
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                event.preventDefault();
                this.currentDirection = { x: 1, y: 0 };
                this.sendMovementCommand();
                break;
            case ' ':
                event.preventDefault();
                this.sendStopCommand();
                break;
        }
    }
    
    handleKeyUp(event) {
        switch (event.key) {
            case 'ArrowUp':
            case 'ArrowDown':
            case 'ArrowLeft':
            case 'ArrowRight':
            case 'w':
            case 'W':
            case 's':
            case 'S':
            case 'a':
            case 'A':
            case 'd':
            case 'D':
                this.currentDirection = { x: 0, y: 0 };
                this.sendStopCommand();
                break;
        }
    }
    
    updateSpeed() {
        const speed = this.speedSlider.value;
        this.speedValue.textContent = speed + '%';
        
        // 속도가 변경되었을 때 현재 방향으로 다시 명령 전송
        if (this.currentDirection.x !== 0 || this.currentDirection.y !== 0) {
            this.sendMovementCommand();
        }
    }
    
    sendMovementCommand() {
        const speed = parseInt(this.speedSlider.value) / 100;
        
        const command = {
            type: 'movement',
            direction: {
                x: this.currentDirection.x * speed,
                y: this.currentDirection.y * speed
            },
            speed: speed,
            timestamp: Date.now()
        };
        
        // 실제 WebRTC 또는 WebSocket 연결을 통해 로봇에 명령 전송
        console.log('Movement Command:', command);
        
        // 시각적 피드백
        this.showDirectionFeedback(command.direction);
        
        // 로봇 제어 시스템에 명령 전달
        if (window.robotController) {
            window.robotController.sendCommand(command);
        }
    }
    
    sendStopCommand() {
        const command = {
            type: 'stop',
            timestamp: Date.now()
        };
        
        console.log('Stop Command:', command);
        
        // 시각적 피드백 제거
        this.clearDirectionFeedback();
        
        // 로봇 제어 시스템에 명령 전달
        if (window.robotController) {
            window.robotController.sendCommand(command);
        }
    }
    
    showDirectionFeedback(direction) {
        // 조이스틱 영역에 방향 표시
        this.joystickArea.style.boxShadow = `inset 0 4px 8px rgba(0, 0, 0, 0.15), 0 0 20px rgba(59, 130, 246, ${Math.abs(direction.x) + Math.abs(direction.y)})`;
    }
    
    clearDirectionFeedback() {
        this.joystickArea.style.boxShadow = 'inset 0 4px 8px rgba(0, 0, 0, 0.15)';
    }
    
    // 외부에서 조이스틱을 비활성화/활성화하는 메서드
    setEnabled(enabled) {
        if (enabled) {
            this.joystickArea.style.opacity = '1';
            this.joystickArea.style.pointerEvents = 'auto';
        } else {
            this.joystickArea.style.opacity = '0.5';
            this.joystickArea.style.pointerEvents = 'none';
            this.sendStopCommand();
        }
    }
    
    // 현재 조이스틱 상태 반환
    getState() {
        return {
            position: { ...this.currentPosition },
            direction: { ...this.currentDirection },
            speed: parseInt(this.speedSlider.value) / 100,
            isDragging: this.isDragging
        };
    }
}

// 전역 변수로 조이스틱 컨트롤러 초기화
let joystickController;

document.addEventListener('DOMContentLoaded', () => {
    joystickController = new JoystickController();
    
    // 전역 접근을 위해 window 객체에 할당
    window.joystickController = joystickController;
});