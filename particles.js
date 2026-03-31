/**
 * Particle System Module
 * Handles all particle generation, animation, and template switching
 * With GPU-based animation, noise distortion, and hand attraction
 */

class ParticleSystem {
    constructor(scene, particleCount = 5000) {
        this.scene = scene;
        this.particleCount = particleCount;
        this.currentTemplate = 'heart';
        this.targetTemplate = 'heart';
        this.transitionProgress = 1;
        this.transitionSpeed = 0.02;
        
        // Animation state
        this.expandFactor = 1.0;
        this.targetExpandFactor = 1.0;
        this.colorHue = 0.6;
        this.targetColorHue = 0.6;
        this.colorTransitionSpeed = 0.01;
        
        // GPU Animation parameters
        this.noiseStrength = 0.3;
        this.attractionStrength = 0.5;
        this.trailStrength = 0.0;
        this.glowIntensity = 1.5;
        
        // Hand position for attraction
        this.handPosition = new THREE.Vector3(0, 0, 0);
        
        // Explosion effect
        this.exploding = false;
        this.explosionProgress = 0;
        this.explosionOrigin = new THREE.Vector3(0, 0, 0);
        
        // Sound reactive state
        this.audioLevel = 0;
        this.bassLevel = 0;
        this.trebleLevel = 0;
        this.isSoundReactive = false;
        
        // Particle templates
        this.templates = {
            heart: this.generateHeart.bind(this),
            flower: this.generateFlower.bind(this),
            saturn: this.generateSaturn.bind(this),
            fireworks: this.generateFireworks.bind(this),
            galaxy: this.generateGalaxy.bind(this),
            wave: this.generateWave.bind(this)
        };
        
        // Initialize particle system
        this.initParticles();
    }
    
    initParticles() {
        // Create BufferGeometry
        this.geometry = new THREE.BufferGeometry();
        
        // Allocate arrays
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        const alphas = new Float32Array(this.particleCount);
        const phases = new Float32Array(this.particleCount);
        const speeds = new Float32Array(this.particleCount);
        const frequencies = new Float32Array(this.particleCount);
        
        // Store original positions for transitions
        this.originalPositions = new Float32Array(this.particleCount * 3);
        this.targetPositions = new Float32Array(this.particleCount * 3);
        
        // Initialize with heart template
        this.generateHeart(positions, colors, sizes, alphas, phases, speeds, frequencies);
        this.originalPositions.set(positions);
        this.targetPositions.set(positions);
        
        // Set attributes
        this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.geometry.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
        this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        this.geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
        this.geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));
        this.geometry.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));
        this.geometry.setAttribute('frequency', new THREE.BufferAttribute(frequencies, 1));
        
        // Create material with advanced shader
        this.material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uSize: { value: 1.0 },
                uHue: { value: this.colorHue },
                uHandPosition: { value: this.handPosition },
                uAttractionStrength: { value: this.attractionStrength },
                uNoiseStrength: { value: this.noiseStrength },
                uTrail: { value: this.trailStrength },
                uGlow: { value: this.glowIntensity },
                uExplosion: { value: 0 },
                uExplosionOrigin: { value: this.explosionOrigin },
                uAudioLevel: { value: 0 },
                uBass: { value: 0 },
                uTreble: { value: 0 }
            },
            vertexShader: ParticleShaders.advanced.vertexShader,
            fragmentShader: ParticleShaders.advanced.fragmentShader,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        
        // Create points
        this.points = new THREE.Points(this.geometry, this.material);
        this.scene.add(this.points);
    }
    
    // Generate heart shape particles
    generateHeart(positions, colors, sizes, alphas, phases, speeds, frequencies) {
        for (let i = 0; i < this.particleCount; i++) {
            const t = (i / this.particleCount) * Math.PI * 2;
            
            // Heart parametric equations
            const scale = 2.0;
            const x = scale * 16 * Math.pow(Math.sin(t), 3);
            const y = scale * (13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t));
            const z = (Math.random() - 0.5) * 0.5;
            
            positions[i * 3] = x * 0.08;
            positions[i * 3 + 1] = y * 0.08;
            positions[i * 3 + 2] = z;
            
            // HSL color based on position
            const hue = 0.95 + (x + 2) * 0.02;
            const color = new THREE.Color().setHSL(hue % 1, 1.0, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            sizes[i] = Math.random() * 3 + 2;
            alphas[i] = Math.random() * 0.5 + 0.5;
            phases[i] = Math.random();
            speeds[i] = Math.random() * 0.5 + 0.5;
            frequencies[i] = Math.random();
        }
    }
    
    // Generate flower shape particles
    generateFlower(positions, colors, sizes, alphas, phases, speeds, frequencies) {
        const petals = 6;
        for (let i = 0; i < this.particleCount; i++) {
            const layer = Math.floor(i / (this.particleCount / 3));
            const t = (i % (this.particleCount / 3)) / (this.particleCount / 3) * Math.PI * 2;
            
            const petalOffset = layer * 0.5;
            const radius = 1.5 + layer * 0.3;
            
            const petal = Math.cos(petals * t) * 0.3 + 1;
            const x = radius * Math.cos(t) * petal;
            const y = radius * Math.sin(t) * petal;
            const z = Math.sin(t * petals) * 0.3 + layer * 0.2;
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            
            const hue = 0.85 + layer * 0.05;
            const color = new THREE.Color().setHSL(hue, 1.0, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            sizes[i] = Math.random() * 4 + 2;
            alphas[i] = Math.random() * 0.5 + 0.5;
            phases[i] = Math.random();
            speeds[i] = Math.random() * 0.5 + 0.5;
            frequencies[i] = Math.random();
        }
    }
    
    // Generate Saturn ring shape
    generateSaturn(positions, colors, sizes, alphas, phases, speeds, frequencies) {
        for (let i = 0; i < this.particleCount; i++) {
            const t = (i / this.particleCount) * Math.PI * 2;
            const layer = Math.floor(i / (this.particleCount / 5));
            
            const baseRadius = 2.0;
            const ringWidth = 0.1 + layer * 0.15;
            const radius = baseRadius + layer * 0.4 + (Math.random() - 0.5) * ringWidth;
            
            const x = radius * Math.cos(t);
            const y = (Math.random() - 0.5) * ringWidth * 2;
            const z = radius * Math.sin(t);
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            
            const hue = 0.08 + layer * 0.02;
            const color = new THREE.Color().setHSL(hue, 1.0, 0.5 + layer * 0.1);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            sizes[i] = Math.random() * 3 + 1.5;
            alphas[i] = Math.random() * 0.4 + 0.6;
            phases[i] = Math.random();
            speeds[i] = Math.random() * 0.3 + 0.2;
            frequencies[i] = Math.random();
        }
        
        // Add central sphere particles
        const centerCount = Math.floor(this.particleCount * 0.1);
        for (let i = 0; i < centerCount; i++) {
            const idx = this.particleCount - 1 - i;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const r = Math.random() * 0.8;
            
            positions[idx * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[idx * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[idx * 3 + 2] = r * Math.cos(phi);
            
            colors[idx * 3] = 1.0;
            colors[idx * 3 + 1] = 0.9;
            colors[idx * 3 + 2] = 0.7;
            
            sizes[idx] = Math.random() * 5 + 3;
            alphas[idx] = 0.9;
            phases[idx] = Math.random();
            speeds[idx] = 0;
            frequencies[idx] = 0;
        }
    }
    
    // Generate fireworks burst
    generateFireworks(positions, colors, sizes, alphas, phases, speeds, frequencies) {
        const burstCenters = [
            { x: 0, y: 0, z: 0 },
            { x: 1.5, y: 1, z: 0.5 },
            { x: -1.2, y: -0.5, z: -0.5 },
            { x: 0.5, y: -1.2, z: 1 }
        ];
        
        const particlesPerBurst = Math.floor(this.particleCount / burstCenters.length);
        
        for (let i = 0; i < this.particleCount; i++) {
            const burstIdx = Math.min(Math.floor(i / particlesPerBurst), burstCenters.length - 1);
            const center = burstCenters[burstIdx];
            
            const t = (i % particlesPerBurst) / particlesPerBurst * Math.PI * 2;
            const r = Math.random() * 2 + 0.5;
            const spread = Math.random() * 0.5;
            
            const x = center.x + r * Math.cos(t) * (1 + spread);
            const y = center.y + r * Math.sin(t) * (1 + spread) + Math.random() * 1.5;
            const z = center.z + (Math.random() - 0.5) * 2;
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            
            const hue = (burstIdx / burstCenters.length + Math.random() * 0.1) % 1;
            const color = new THREE.Color().setHSL(hue, 1.0, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            sizes[i] = Math.random() * 4 + 2;
            alphas[i] = Math.random() * 0.5 + 0.5;
            phases[i] = Math.random();
            speeds[i] = Math.random() * 2 + 1;
            frequencies[i] = Math.random();
        }
    }
    
    // Generate galaxy spiral
    generateGalaxy(positions, colors, sizes, alphas, phases, speeds, frequencies) {
        const arms = 2;
        for (let i = 0; i < this.particleCount; i++) {
            const arm = i % arms;
            const t = (i / this.particleCount) * Math.PI * 8 + (arm * Math.PI);
            const radius = 0.2 + (i / this.particleCount) * 3;
            
            const spiralAngle = t * 0.5;
            
            const x = radius * Math.cos(spiralAngle) + (Math.random() - 0.5) * 0.3;
            const y = (Math.random() - 0.5) * 0.5;
            const z = radius * Math.sin(spiralAngle) + (Math.random() - 0.5) * 0.3;
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            
            const dist = radius / 3;
            const hue = 0.55 + dist * 0.15;
            const color = new THREE.Color().setHSL(hue, 0.9, 0.5 + dist * 0.15);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            sizes[i] = Math.random() * 3 + 1;
            alphas[i] = Math.random() * 0.6 + 0.4;
            phases[i] = Math.random();
            speeds[i] = Math.random() * 0.4 + 0.3;
            frequencies[i] = radius / 3;
        }
        
        // Add bright core
        const coreCount = Math.floor(this.particleCount * 0.15);
        for (let i = 0; i < coreCount; i++) {
            const idx = this.particleCount - 1 - i;
            const r = Math.random() * 0.5;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            positions[idx * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[idx * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[idx * 3 + 2] = r * Math.cos(phi);
            
            colors[idx * 3] = 1.0;
            colors[idx * 3 + 1] = 0.95;
            colors[idx * 3 + 2] = 0.8;
            
            sizes[idx] = Math.random() * 4 + 2;
            alphas[idx] = 0.9;
            phases[idx] = Math.random();
            speeds[idx] = 0;
            frequencies[idx] = 0;
        }
    }
    
    // Generate abstract wave field
    generateWave(positions, colors, sizes, alphas, phases, speeds, frequencies) {
        for (let i = 0; i < this.particleCount; i++) {
            const row = Math.floor(i / 50);
            const col = i % 50;
            
            const x = (col - 25) * 0.15;
            const y = (row - 50) * 0.08;
            
            const wave = Math.sin(x * 2 + y * 0.5) * 0.5;
            const z = wave;
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            
            const hue = 0.5 + (x + 4) * 0.05;
            const color = new THREE.Color().setHSL(hue % 1, 1.0, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            sizes[i] = Math.random() * 3 + 1.5;
            alphas[i] = Math.random() * 0.5 + 0.5;
            phases[i] = Math.random();
            speeds[i] = Math.random() * 0.6 + 0.4;
            frequencies[i] = Math.abs(wave);
        }
    }
    
    // Switch to a new template
    switchTemplate(templateName) {
        if (this.templates[templateName] && templateName !== this.currentTemplate) {
            this.currentTemplate = templateName;
            this.transitionProgress = 0;
            
            // Generate new target positions
            const positions = this.geometry.attributes.position.array;
            const colors = this.geometry.attributes.customColor.array;
            const sizes = this.geometry.attributes.size.array;
            const alphas = this.geometry.attributes.alpha.array;
            const phases = this.geometry.attributes.phase.array;
            const speeds = this.geometry.attributes.speed.array;
            const frequencies = this.geometry.attributes.frequency.array;
            
            // Store current as original
            this.originalPositions.set(positions);
            
            // Generate new target with easing
            this.templates[templateName](
                this.targetPositions,
                colors,
                sizes,
                alphas,
                phases,
                speeds,
                frequencies
            );
            
            // Update attributes
            this.geometry.attributes.customColor.needsUpdate = true;
            this.geometry.attributes.size.needsUpdate = true;
            this.geometry.attributes.alpha.needsUpdate = true;
            this.geometry.attributes.phase.needsUpdate = true;
            this.geometry.attributes.speed.needsUpdate = true;
            this.geometry.attributes.frequency.needsUpdate = true;
        }
    }
    
    // Trigger explosion effect
    triggerExplosion() {
        this.exploding = true;
        this.explosionProgress = 0;
        this.explosionOrigin.set(
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 2
        );
    }
    
    // Set hand position for attraction
    setHandPosition(x, y, z) {
        this.handPosition.set(x, y, z);
    }
    
    // Enable/disable motion trails
    setTrailStrength(strength) {
        this.trailStrength = strength;
    }
    
    // Set noise distortion
    setNoiseStrength(strength) {
        this.noiseStrength = strength;
    }
    
    // Set attraction strength
    setAttractionStrength(strength) {
        this.attractionStrength = strength;
    }
    
    // Enable sound reactive mode
    enableSoundReactive(enabled) {
        this.isSoundReactive = enabled;
        if (enabled) {
            this.material.vertexShader = ParticleShaders.soundReactive.vertexShader;
            this.material.fragmentShader = ParticleShaders.soundReactive.fragmentShader;
        } else {
            this.material.vertexShader = ParticleShaders.advanced.vertexShader;
            this.material.fragmentShader = ParticleShaders.advanced.fragmentShader;
        }
        this.material.needsUpdate = true;
    }
    
    // Update audio levels for sound reactive mode
    updateAudioLevels(level, bass, treble) {
        this.audioLevel = level;
        this.bassLevel = bass;
        this.trebleLevel = treble;
    }
    
    // Update particle system
    update(deltaTime, time) {
        // Update shader uniforms
        this.material.uniforms.uTime.value = time;
        this.material.uniforms.uHue.value = this.colorHue;
        this.material.uniforms.uHandPosition.value = this.handPosition;
        this.material.uniforms.uAttractionStrength.value = this.attractionStrength;
        this.material.uniforms.uNoiseStrength.value = this.noiseStrength;
        this.material.uniforms.uTrail.value = this.trailStrength;
        this.material.uniforms.uGlow.value = this.glowIntensity;
        
        // Handle template transition with easing
        if (this.transitionProgress < 1) {
            this.transitionProgress += this.transitionSpeed;
            const t = this.easeInOutCubic(Math.min(this.transitionProgress, 1));
            
            const positions = this.geometry.attributes.position.array;
            
            for (let i = 0; i < this.particleCount; i++) {
                const idx = i * 3;
                positions[idx] = this.originalPositions[idx] * (1 - t) + this.targetPositions[idx] * t;
                positions[idx + 1] = this.originalPositions[idx + 1] * (1 - t) + this.targetPositions[idx + 1] * t;
                positions[idx + 2] = this.originalPositions[idx + 2] * (1 - t) + this.targetPositions[idx + 2] * t;
            }
            
            this.geometry.attributes.position.needsUpdate = true;
        }
        
        // Smooth expand/compress
        this.expandFactor += (this.targetExpandFactor - this.expandFactor) * 0.1;
        
        // Apply expand/compress via shader uniform
        this.material.uniforms.uSize.value = this.expandFactor;
        
        // Smooth color transition
        this.colorHue += (this.targetColorHue - this.colorHue) * this.colorTransitionSpeed;
        
        // Handle explosion
        if (this.exploding) {
            this.explosionProgress += deltaTime * 2;
            this.material.uniforms.uExplosion.value = Math.sin(this.explosionProgress * 3) * Math.exp(-this.explosionProgress * 0.5);
            this.material.uniforms.uExplosionOrigin.value = this.explosionOrigin;
            
            if (this.explosionProgress > 3) {
                this.exploding = false;
                this.material.uniforms.uExplosion.value = 0;
            }
        }
        
        // Update sound reactive uniforms
        if (this.isSoundReactive) {
            this.material.uniforms.uAudioLevel.value = this.audioLevel;
            this.material.uniforms.uBass.value = this.bassLevel;
            this.material.uniforms.uTreble.value = this.trebleLevel;
        }
        
        // Apply color hue shift
        const colors = this.geometry.attributes.customColor.array;
        const originalHue = this.getBaseHue();
        
        for (let i = 0; i < this.particleCount; i++) {
            const baseColor = new THREE.Color(
                colors[i * 3],
                colors[i * 3 + 1],
                colors[i * 3 + 2]
            );
            
            const hsl = {};
            baseColor.getHSL(hsl);
            
            const hueShift = (this.colorHue - originalHue + 1) % 1;
            hsl.h = (hsl.h + hueShift) % 1;
            
            const newColor = new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l);
            colors[i * 3] = newColor.r;
            colors[i * 3 + 1] = newColor.g;
            colors[i * 3 + 2] = newColor.b;
        }
        
        this.geometry.attributes.customColor.needsUpdate = true;
    }
    
    getBaseHue() {
        switch(this.currentTemplate) {
            case 'heart': return 0.95;
            case 'flower': return 0.85;
            case 'saturn': return 0.08;
            case 'fireworks': return 0.0;
            case 'galaxy': return 0.55;
            case 'wave': return 0.5;
            default: return 0.6;
        }
    }
    
    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
    
    // Get available templates
    getTemplates() {
        return Object.keys(this.templates);
    }
    
    // Set current template directly
    setTemplate(templateName) {
        if (this.templates[templateName]) {
            this.currentTemplate = templateName;
            this.transitionProgress = 1;
            
            const positions = this.geometry.attributes.position.array;
            this.templates[templateName](
                positions,
                this.geometry.attributes.customColor.array,
                this.geometry.attributes.size.array,
                this.geometry.attributes.alpha.array,
                this.geometry.attributes.phase.array,
                this.geometry.attributes.speed.array,
                this.geometry.attributes.frequency.array
            );
            
            this.geometry.attributes.position.set(positions);
            this.geometry.attributes.position.needsUpdate = true;
            this.geometry.attributes.customColor.needsUpdate = true;
            this.geometry.attributes.size.needsUpdate = true;
            this.geometry.attributes.alpha.needsUpdate = true;
            this.geometry.attributes.phase.needsUpdate = true;
            this.geometry.attributes.speed.needsUpdate = true;
            this.geometry.attributes.frequency.needsUpdate = true;
            
            this.targetPositions.set(positions);
            this.originalPositions.set(positions);
        }
    }
    
    // Cleanup
    dispose() {
        this.geometry.dispose();
        this.material.dispose();
        this.scene.remove(this.points);
    }
}

// Make ParticleShaders available globally
window.ParticleShaders = ParticleShaders;
