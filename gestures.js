/**
 * Gesture Recognition Module
 * Uses MediaPipe Hands to detect hand gestures and movements
 */

class GestureController {
    constructor(videoElement, onGestureChange) {
        this.video = videoElement;
        this.onGestureChange = onGestureChange;
        
        // Hand tracking state
        this.hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`;
            }
        });
        
        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.5
        });
        
        this.hands.onResults(this.onResults.bind(this));
        
        // Gesture detection state
        this.currentGesture = 'neutral';
        this.previousGesture = 'neutral';
        this.gestureHistory = [];
        this.gestureHistoryLength = 5;
        
        // Hand position tracking
        this.handPosition = { x: 0, y: 0, z: 0 };
        this.previousHandPosition = { x: 0, y: 0, z: 0 };
        this.handVelocity = { x: 0, y: 0, z: 0 };
        
        // Swipe detection
        this.swipeHistory = [];
        this.lastSwipeTime = 0;
        
        // Pinch detection
        this.pinchProgress = 0;
        this.lastPinchTime = 0;
        
        // Templates cycle
        this.templates = ['heart', 'flower', 'saturn', 'fireworks', 'galaxy', 'wave'];
        this.currentTemplateIndex = 0;
        
        // Callbacks
        this.gestureCallbacks = {
            onOpenPalm: null,
            onClosedFist: null,
            onPinch: null,
            onSwipeLeft: null,
            onSwipeRight: null,
            onFastUp: null,
            onHandMove: null
        };
        
        this.camera = null;
        this.isRunning = false;
    }
    
    async start() {
        try {
            this.camera = new Camera(this.video, {
                onFrame: async () => {
                    await this.hands.send({ image: this.video });
                },
                width: 640,
                height: 480
            });
            
            await this.camera.start();
            this.isRunning = true;
            return true;
        } catch (error) {
            console.error('Failed to start camera:', error);
            return false;
        }
    }
    
    stop() {
        if (this.camera) {
            this.camera.stop();
            this.isRunning = false;
        }
    }
    
    onResults(results) {
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];
            
            // Track hand position (use wrist and middle finger base)
            this.previousHandPosition = { ...this.handPosition };
            
            this.handPosition = {
                x: (landmarks[0].x - 0.5) * 2,
                y: -(landmarks[0].y - 0.5) * 2,
                z: landmarks[0].z
            };
            
            // Calculate velocity
            this.handVelocity = {
                x: this.handPosition.x - this.previousHandPosition.x,
                y: this.handPosition.y - this.previousHandPosition.y,
                z: this.handPosition.z - this.previousHandPosition.z
            };
            
            // Detect gesture
            const gesture = this.detectGesture(landmarks);
            
            if (gesture !== this.currentGesture) {
                this.previousGesture = this.currentGesture;
                this.currentGesture = gesture;
                this.gestureHistory.push(gesture);
                
                if (this.gestureHistory.length > this.gestureHistoryLength) {
                    this.gestureHistory.shift();
                }
                
                // Handle gesture transitions
                this.handleGestureChange(gesture);
            }
            
            // Trigger callbacks
            if (this.gestureCallbacks.onHandMove) {
                this.gestureCallbacks.onHandMove(this.handPosition, this.handVelocity);
            }
            
        } else {
            // No hand detected
            if (this.currentGesture !== 'neutral') {
                this.previousGesture = this.currentGesture;
                this.currentGesture = 'neutral';
                this.handleGestureChange('neutral');
            }
        }
    }
    
    detectGesture(landmarks) {
        // MediaPipe hand landmark indices:
        // 0: Wrist
        // 4: Thumb tip
        // 8: Index finger tip
        // 12: Middle finger tip
        // 16: Ring finger tip
        // 20: Pinky tip
        
        const fingerTips = [4, 8, 12, 16, 20];
        const fingerBases = [2, 6, 10, 14, 18];
        
        // Calculate distances from wrist to each fingertip
        const distances = fingerTips.map(tip => {
            const tipPos = landmarks[tip];
            const wristPos = landmarks[0];
            return Math.sqrt(
                Math.pow(tipPos.x - wristPos.x, 2) +
                Math.pow(tipPos.y - wristPos.y, 2) +
                Math.pow(tipPos.z - wristPos.z, 2)
            );
        });
        
        // Calculate extended fingers (fingertip much further than base from wrist)
        const extended = fingerTips.map((tip, i) => {
            const tipPos = landmarks[tip];
            const basePos = landmarks[fingerBases[i]];
            const wristPos = landmarks[0];
            
            const tipDist = Math.sqrt(
                Math.pow(tipPos.x - wristPos.x, 2) +
                Math.pow(tipPos.y - wristPos.y, 2)
            );
            const baseDist = Math.sqrt(
                Math.pow(basePos.x - wristPos.x, 2) +
                Math.pow(basePos.y - wristPos.y, 2)
            );
            
            return tipDist > baseDist * 1.3;
        });
        
        // Detect pinch (thumb and index close together)
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const pinchDist = Math.sqrt(
            Math.pow(thumbTip.x - indexTip.x, 2) +
            Math.pow(thumbTip.y - indexTip.y, 2)
        );
        
        const isPinching = pinchDist < 0.05;
        
        // Count extended fingers
        const extendedCount = extended.filter(e => e).length;
        
        // Determine gesture
        if (isPinching) {
            return 'pinch';
        } else if (extendedCount >= 4) {
            return 'open_palm';
        } else if (extendedCount <= 1) {
            return 'closed_fist';
        } else if (extended[0] && extended[1] && !extended[2] && !extended[3] && !extended[4]) {
            // Index and thumb extended (pointing)
            return 'pointing';
        } else if (extended[0] && !extended[1] && !extended[2] && !extended[3] && extended[4]) {
            // Gun gesture
            return 'gun';
        }
        
        return 'neutral';
    }
    
    handleGestureChange(gesture) {
        const now = Date.now();
        
        switch (gesture) {
            case 'open_palm':
                if (this.gestureCallbacks.onOpenPalm) {
                    this.gestureCallbacks.onOpenPalm();
                }
                break;
                
            case 'closed_fist':
                if (this.gestureCallbacks.onClosedFist) {
                    this.gestureCallbacks.onClosedFist();
                }
                break;
                
            case 'pinch':
                if (now - this.lastPinchTime > 500) {
                    if (this.gestureCallbacks.onPinch) {
                        this.gestureCallbacks.onPinch();
                    }
                    this.lastPinchTime = now;
                }
                break;
        }
        
        // Check for swipe gestures
        this.checkSwipe();
        
        // Check for fast upward motion
        this.checkFastUp();
        
        // Notify listener
        if (this.onGestureChange) {
            this.onGestureChange(gesture, this.handPosition);
        }
    }
    
    checkSwipe() {
        const now = Date.now();
        
        if (now - this.lastSwipeTime < 500) return;
        
        const velocityX = this.handVelocity.x;
        
        // Swipe threshold
        if (Math.abs(velocityX) > 0.08) {
            this.swipeHistory.push({
                direction: velocityX > 0 ? 'right' : 'left',
                time: now
            });
            
            // Keep only recent swipes
            this.swipeHistory = this.swipeHistory.filter(s => now - s.time < 1000);
            
            if (this.swipeHistory.length >= 2) {
                const recentSwipes = this.swipeHistory.slice(-2);
                const directions = recentSwipes.map(s => s.direction);
                
                // Check for consistent direction
                if (directions[0] === directions[1]) {
                    if (directions[0] === 'left') {
                        if (this.gestureCallbacks.onSwipeLeft) {
                            this.gestureCallbacks.onSwipeLeft();
                        }
                        // Cycle template
                        this.currentTemplateIndex = (this.currentTemplateIndex - 1 + this.templates.length) % this.templates.length;
                    } else {
                        if (this.gestureCallbacks.onSwipeRight) {
                            this.gestureCallbacks.onSwipeRight();
                        }
                        // Cycle template
                        this.currentTemplateIndex = (this.currentTemplateIndex + 1) % this.templates.length;
                    }
                    
                    this.lastSwipeTime = now;
                    this.swipeHistory = [];
                    
                    // Return the new template
                    return this.templates[this.currentTemplateIndex];
                }
            }
        }
        
        return null;
    }
    
    checkFastUp() {
        const velocityY = this.handVelocity.y;
        
        // Fast upward motion threshold
        if (velocityY < -0.15) {
            if (this.gestureCallbacks.onFastUp) {
                this.gestureCallbacks.onFastUp();
            }
        }
    }
    
    // Get current template
    getCurrentTemplate() {
        return this.templates[this.currentTemplateIndex];
    }
    
    // Set template by index
    setTemplateIndex(index) {
        this.currentTemplateIndex = index % this.templates.length;
    }
    
    // Set callbacks
    setCallbacks(callbacks) {
        this.gestureCallbacks = { ...this.gestureCallbacks, ...callbacks };
    }
    
    // Get hand position
    getHandPosition() {
        return this.handPosition;
    }
    
    // Get current gesture
    getCurrentGesture() {
        return this.currentGesture;
    }
    
    // Get velocity
    getVelocity() {
        return this.handVelocity;
    }
}
