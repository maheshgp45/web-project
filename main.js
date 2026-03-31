/**
 * Main Application
 * Initializes Three.js scene, particle system, gesture recognition, and post-processing
 * With sound-reactive mode and enhanced GPU animations
 */

class ParticleApp {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.videoElement = document.getElementById('webcam');
        this.gestureLabel = document.getElementById('gesture-label');
        this.templateLabel = document.getElementById('template-label');
        this.loadingScreen = document.getElementById('loading');
        
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.composer = null;
        
        this.particleSystem = null;
        this.gestureController = null;
        
        this.clock = new THREE.Clock();
        
        this.isInitialized = false;
        
        // Color animation state
        this.colorHue = 0.6;
        this.colorSpeed = 0.001;
        
        // Camera tracking
        this.cameraTarget = new THREE.Vector3(0, 0, 0);
        this.cameraOffset = new THREE.Vector3(0, 0, 8);
        
        // Template names
        this.templateNames = {
            heart: 'Heart',
            flower: 'Flower',
            saturn: 'Saturn Ring',
            fireworks: 'Fireworks',
            galaxy: 'Galaxy Spiral',
            wave: 'Abstract Wave'
        };
        
        this.currentTemplate = 'heart';
        
        // Audio
        this.audioContext = null;
        this.analyser = null;
        this.audioData = null;
        this.isSoundEnabled = false;
        
        // Hand attraction
        this.attractionEnabled = true;
        this.attractionStrength = 0.5;
    }
    
    async init() {
        try {
            // Initialize Three.js
            this.initThreeJS();
            
            // Initialize Particle System
            this.particleSystem = new ParticleSystem(this.scene, 6000);
            
            // Initialize Gesture Controller
            this.gestureController = new GestureController(
                this.videoElement,
                this.onGestureChange.bind(this)
            );
            
            // Set up gesture callbacks
            this.setupGestureCallbacks();
            
            // Start gesture tracking
            const cameraStarted = await this.gestureController.start();
            
            if (!cameraStarted) {
                console.warn('Camera not available, running in demo mode');
            }
            
            // Hide loading screen
            this.loadingScreen.classList.add('hidden');
            
            this.isInitialized = true;
            
            // Start animation loop
            this.animate();
            
            // Add keyboard controls
            this.setupKeyboardControls();
            
            console.log('Application initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize:', error);
            this.loadingScreen.querySelector('p').textContent = 'Error: ' + error.message;
        }
    }
    
    initThreeJS() {
        // Create scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000000);
        this.scene.fog = new THREE.FogExp2(0x000000, 0.02);
        
        // Create camera
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.z = 8;
        
        // Create renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ReinhardToneMapping;
        this.renderer.toneMappingExposure = 1.5;
        
        this.container.appendChild(this.renderer.domElement);
        
        // Add post-processing
        this.initPostProcessing();
        
        // Add ambient light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);
        
        // Add background stars for depth
        this.addBackgroundStars();
        
        // Handle resize
        window.addEventListener('resize', this.onWindowResize.bind(this));
    }
    
    initPostProcessing() {
        if (typeof EffectComposer !== 'undefined') {
            this.composer = new EffectComposer(this.renderer);
            
            const renderPass = new RenderPass(this.scene, this.camera);
            this.composer.addPass(renderPass);
            
            // Bloom pass for glow effect
            const bloomPass = new UnrealBloomPass(
                new THREE.Vector2(window.innerWidth, window.innerHeight),
                1.5,
                0.4,
                0.85
            );
            bloomPass.strength = 2.0;
            bloomPass.radius = 0.5;
            bloomPass.threshold = 0.1;
            this.composer.addPass(bloomPass);
            
            this.bloomPass = bloomPass;
        }
    }
    
    addBackgroundStars() {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 1000;
        const starPositions = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount; i++) {
            starPositions[i * 3] = (Math.random() - 0.5) * 100;
            starPositions[i * 3 + 1] = (Math.random() - 0.5) * 100;
            starPositions[i * 3 + 2] = (Math.random() - 0.5) * 100;
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.1,
            transparent: true,
            opacity: 0.6
        });
        
        const stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(stars);
    }
    
    setupGestureCallbacks() {
        this.gestureController.setCallbacks({
            // Open palm - expand particles
            onOpenPalm: () => {
                console.log('Open Palm - Expanding particles');
                this.particleSystem.targetExpandFactor = 1.8;
                this.particleSystem.setTrailStrength(0.5);
            },
            
            // Closed fist - compress particles
            onClosedFist: () => {
                console.log('Closed Fist - Compressing particles');
                this.particleSystem.targetExpandFactor = 0.4;
                this.particleSystem.setTrailStrength(0.8);
            },
            
            // Pinch - change colors
            onPinch: () => {
                console.log('Pinch - Changing colors');
                this.particleSystem.targetColorHue = Math.random();
                this.colorHue = this.particleSystem.targetColorHue;
            },
            
            // Swipe left - previous template
            onSwipeLeft: () => {
                const template = this.gestureController.getCurrentTemplate();
                console.log('Swipe Left - Template:', template);
                this.currentTemplate = template;
                this.particleSystem.switchTemplate(template);
                this.templateLabel.textContent = this.templateNames[template];
            },
            
            // Swipe right - next template
            onSwipeRight: () => {
                const template = this.gestureController.getCurrentTemplate();
                console.log('Swipe Right - Template:', template);
                this.currentTemplate = template;
                this.particleSystem.switchTemplate(template);
                this.templateLabel.textContent = this.templateNames[template];
            },
            
            // Fast up - fireworks explosion
            onFastUp: () => {
                console.log('Fast Up - Fireworks!');
                this.particleSystem.triggerExplosion();
            },
            
            // Hand movement - update attraction and camera
            onHandMove: (position, velocity) => {
                // Update particle attraction
                if (this.attractionEnabled) {
                    this.particleSystem.setHandPosition(position.x * 3, position.y * 3, position.z * 2);
                }
                
                this.updateCameraTarget(position, velocity);
            }
        });
    }
    
    onGestureChange(gesture, position) {
        const gestureNames = {
            'neutral': 'Detecting...',
            'open_palm': 'Open Palm ✋',
            'closed_fist': 'Closed Fist ✊',
            'pinch': 'Pinch 🤏',
            'pointing': 'Pointing 👆',
            'gun': 'Gun 🤏'
        };
        
        this.gestureLabel.textContent = gestureNames[gesture] || gesture;
        this.gestureLabel.classList.add('gesture-active');
        
        setTimeout(() => {
            this.gestureLabel.classList.remove('gesture-active');
        }, 300);
    }
    
    updateCameraTarget(position, velocity) {
        const targetX = position.x * 2;
        const targetY = position.y * 2;
        
        this.cameraTarget.x += (targetX - this.cameraTarget.x) * 0.05;
        this.cameraTarget.y += (targetY - this.cameraTarget.y) * 0.05;
        
        const rotX = velocity.y * 5;
        const rotY = velocity.x * 5;
        
        this.camera.rotation.x += (-rotX * 0.01 - this.camera.rotation.x * 0.02);
        this.camera.rotation.y += (rotY * 0.01 - this.camera.rotation.y * 0.02);
    }
    
    setupKeyboardControls() {
        document.addEventListener('keydown', (e) => {
            switch(e.key) {
                case '1':
                    this.currentTemplate = 'heart';
                    this.particleSystem.switchTemplate('heart');
                    this.templateLabel.textContent = 'Heart';
                    break;
                case '2':
                    this.currentTemplate = 'flower';
                    this.particleSystem.switchTemplate('flower');
                    this.templateLabel.textContent = 'Flower';
                    break;
                case '3':
                    this.currentTemplate = 'saturn';
                    this.particleSystem.switchTemplate('saturn');
                    this.templateLabel.textContent = 'Saturn Ring';
                    break;
                case '4':
                    this.currentTemplate = 'fireworks';
                    this.particleSystem.switchTemplate('fireworks');
                    this.templateLabel.textContent = 'Fireworks';
                    break;
                case '5':
                    this.currentTemplate = 'galaxy';
                    this.particleSystem.switchTemplate('galaxy');
                    this.templateLabel.textContent = 'Galaxy Spiral';
                    break;
                case '6':
                    this.currentTemplate = 'wave';
                    this.particleSystem.switchTemplate('wave');
                    this.templateLabel.textContent = 'Abstract Wave';
                    break;
                case 's':
                case 'S':
                    this.toggleSound();
                    break;
                case 'a':
                case 'A':
                    this.attractionEnabled = !this.attractionEnabled;
                    console.log('Attraction:', this.attractionEnabled ? 'ON' : 'OFF');
                    break;
                case ' ':
                    this.particleSystem.triggerExplosion();
                    break;
                case 't':
                case 'T':
                    const currentTrail = this.particleSystem.trailStrength;
                    this.particleSystem.setTrailStrength(currentTrail > 0 ? 0 : 1);
                    break;
                case 'n':
                case 'N':
                    const currentNoise = this.particleSystem.noiseStrength;
                    this.particleSystem.setNoiseStrength(currentNoise > 0 ? 0 : 0.5);
                    break;
                case 'ArrowUp':
                    this.particleSystem.targetExpandFactor = Math.min(2.5, this.particleSystem.targetExpandFactor + 0.2);
                    break;
                case 'ArrowDown':
                    this.particleSystem.targetExpandFactor = Math.max(0.3, this.particleSystem.targetExpandFactor - 0.2);
                    break;
            }
        });
    }
    
    async toggleSound() {
        if (!this.isSoundEnabled) {
            try {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                this.analyser = this.audioContext.createAnalyser();
                this.analyser.fftSize = 256;
                this.audioData = new Uint8Array(this.analyser.frequencyBinCount);
                
                // Request microphone access
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const source = this.audioContext.createMediaStreamSource(stream);
                source.connect(this.analyser);
                
                this.particleSystem.enableSoundReactive(true);
                this.isSoundEnabled = true;
                console.log('Sound reactive mode enabled');
                
            } catch (error) {
                console.error('Failed to enable sound:', error);
            }
        } else {
            this.particleSystem.enableSoundReactive(false);
            this.isSoundEnabled = false;
            console.log('Sound reactive mode disabled');
        }
    }
    
    updateAudio() {
        if (this.isSoundEnabled && this.analyser && this.audioData) {
            this.analyser.getByteFrequencyData(this.audioData);
            
            // Calculate audio levels
            let sum = 0;
            let bassSum = 0;
            let trebleSum = 0;
            
            const binCount = this.audioData.length;
            const bassEnd = Math.floor(binCount * 0.15);
            const trebleStart = Math.floor(binCount * 0.5);
            
            for (let i = 0; i < binCount; i++) {
                sum += this.audioData[i];
                if (i < bassEnd) {
                    bassSum += this.audioData[i];
                } else if (i >= trebleStart) {
                    trebleSum += this.audioData[i];
                }
            }
            
            const level = sum / binCount / 255;
            const bass = bassSum / bassEnd / 255;
            const treble = trebleSum / (binCount - trebleStart) / 255;
            
            this.particleSystem.updateAudioLevels(level, bass, treble);
        }
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        
        if (this.composer) {
            this.composer.setSize(window.innerWidth, window.innerHeight);
        }
    }
    
    animate() {
        requestAnimationFrame(this.animate.bind(this));
        
        const deltaTime = this.clock.getDelta();
        const time = this.clock.getElapsedTime();
        
        // Update audio analysis
        this.updateAudio();
        
        // Update particle system
        if (this.particleSystem) {
            this.particleSystem.update(deltaTime, time);
            
            // Auto-animate color when not in pinch mode
            const gesture = this.gestureController?.getCurrentGesture();
            if (gesture !== 'pinch') {
                this.colorHue += this.colorSpeed;
                if (this.colorHue > 1) this.colorHue = 0;
                this.particleSystem.targetColorHue = this.colorHue;
            }
        }
        
        // Return expand factor to normal when no hand detected
        if (this.gestureController) {
            const gesture = this.gestureController.getCurrentGesture();
            if (gesture === 'neutral') {
                this.particleSystem.targetExpandFactor += (1.0 - this.particleSystem.targetExpandFactor) * 0.05;
                this.particleSystem.setTrailStrength(Math.max(0, this.particleSystem.trailStrength - 0.02));
            }
        }
        
        // Update camera position
        this.camera.position.x += (this.cameraTarget.x - this.camera.position.x) * 0.02;
        this.camera.position.y += (this.cameraTarget.y - this.camera.position.y) * 0.02;
        this.camera.position.z = 8;
        
        // Render
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
    }
}

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new ParticleApp();
    app.init();
    
    // Expose to window for debugging
    window.particleApp = app;
});
