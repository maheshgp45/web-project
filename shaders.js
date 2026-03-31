/**
 * Custom WebGL Shaders for Particle System
 * Provides advanced vertex and fragment shaders with GPU-based animations
 */

const ParticleShaders = {
    // Advanced particle shader with noise, trails, and attraction
    advanced: {
        vertexShader: `
            uniform float uTime;
            uniform float uSize;
            uniform vec3 uHandPosition;
            uniform float uAttractionStrength;
            uniform float uNoiseStrength;
            uniform float uTrail;
            uniform float uExplosion;
            uniform vec3 uExplosionOrigin;
            
            attribute float size;
            attribute vec3 customColor;
            attribute float alpha;
            attribute float phase;
            attribute float speed;
            
            varying vec3 vColor;
            varying float vAlpha;
            varying float vPhase;
            
            // Simplex noise functions
            vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
            vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
            
            float snoise(vec3 v) {
                const vec2 C = vec2(1.0/6.0, 1.0/3.0);
                const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
                
                vec3 i = floor(v + dot(v, C.yyy));
                vec3 x0 = v - i + dot(i, C.xxx);
                
                vec3 g = step(x0.yzx, x0.xyz);
                vec3 l = 1.0 - g;
                vec3 i1 = min(g.xyz, l.zxy);
                vec3 i2 = max(g.xyz, l.zxy);
                
                vec3 x1 = x0 - i1 + C.xxx;
                vec3 x2 = x0 - i2 + C.yyy;
                vec3 x3 = x0 - D.yyy;
                
                i = mod289(i);
                vec4 p = permute(permute(permute(
                    i.z + vec4(0.0, i1.z, i2.z, 1.0))
                    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
                
                float n_ = 0.142857142857;
                vec3 ns = n_ * D.wyz - D.xzx;
                
                vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
                
                vec4 x_ = floor(j * ns.z);
                vec4 y_ = floor(j - 7.0 * x_);
                
                vec4 x = x_ *ns.x + ns.yyyy;
                vec4 y = y_ *ns.x + ns.yyyy;
                vec4 h = 1.0 - abs(x) - abs(y);
                
                vec4 b0 = vec4(x.xy, y.xy);
                vec4 b1 = vec4(x.zw, y.zw);
                
                vec4 s0 = floor(b0)*2.0 + 1.0;
                vec4 s1 = floor(b1)*2.0 + 1.0;
                vec4 sh = -step(h, vec4(0.0));
                
                vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
                vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
                
                vec3 p0 = vec3(a0.xy, h.x);
                vec3 p1 = vec3(a0.zw, h.y);
                vec3 p2 = vec3(a1.xy, h.z);
                vec3 p3 = vec3(a1.zw, h.w);
                
                vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
                p0 *= norm.x;
                p1 *= norm.y;
                p2 *= norm.z;
                p3 *= norm.w;
                
                vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
                m = m * m;
                return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
            }
            
            // Fractal Brownian Motion
            float fbm(vec3 p) {
                float value = 0.0;
                float amplitude = 0.5;
                float frequency = 1.0;
                for(int i = 0; i < 4; i++) {
                    value += amplitude * snoise(p * frequency);
                    amplitude *= 0.5;
                    frequency *= 2.0;
                }
                return value;
            }
            
            void main() {
                vColor = customColor;
                vAlpha = alpha;
                vPhase = phase;
                
                vec3 pos = position;
                
                // Noise distortion
                float noiseTime = uTime * 0.5;
                vec3 noisePos = pos * 0.5 + vec3(noiseTime);
                float noise = fbm(noisePos) * uNoiseStrength;
                pos += normalize(pos) * noise;
                
                // Hand attraction
                vec3 toHand = uHandPosition - pos;
                float handDist = length(toHand);
                float attraction = uAttractionStrength / (1.0 + handDist * handDist * 10.0);
                pos += normalize(toHand) * attraction * 0.5;
                
                // Spiral motion
                float spiralAngle = uTime * speed + phase * 6.28;
                float spiralRadius = 0.1 * sin(uTime * 2.0 + phase * 3.14);
                pos.x += cos(spiralAngle) * spiralRadius;
                pos.z += sin(spiralAngle) * spiralRadius;
                
                // Explosion effect
                if (uExplosion > 0.0) {
                    vec3 explodeDir = normalize(pos - uExplosionOrigin);
                    float explodeForce = uExplosion * 2.0 * (1.0 - fract(uExplosion * 0.5));
                    pos += explodeDir * explodeForce;
                }
                
                // Trail effect - offset by velocity
                vec3 trailOffset = vec3(
                    sin(uTime * 3.0 + phase * 10.0) * 0.05,
                    cos(uTime * 2.5 + phase * 8.0) * 0.05,
                    sin(uTime * 2.0 + phase * 6.0) * 0.05
                ) * uTrail;
                pos += trailOffset;
                
                // Pulsing scale
                float pulse = 1.0 + 0.2 * sin(uTime * 4.0 + phase * 6.28);
                
                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                gl_PointSize = size * uSize * pulse * (300.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uGlow;
            
            varying vec3 vColor;
            varying float vAlpha;
            varying float vPhase;
            
            void main() {
                vec2 center = gl_PointCoord - vec2(0.5);
                float dist = length(center);
                
                if (dist > 0.5) discard;
                
                // Multi-layer glow
                float core = 1.0 - smoothstep(0.0, 0.08, dist);
                float inner = 1.0 - smoothstep(0.0, 0.2, dist);
                float middle = 1.0 - smoothstep(0.0, 0.35, dist);
                float outer = 1.0 - smoothstep(0.0, 0.5, dist);
                
                // Color variation based on phase
                vec3 color = vColor;
                float colorShift = sin(vPhase * 6.28 + uTime) * 0.2;
                color += colorShift;
                
                // Glow intensity
                float glow = (core * 2.5 + inner * 1.5 + middle * 0.8 + outer * 0.3) * uGlow;
                
                // Flickering
                float flicker = 0.9 + 0.1 * sin(uTime * 15.0 + vPhase * 50.0);
                
                // Motion blur effect
                float motionBlur = smoothstep(0.5, 0.0, dist);
                
                float finalAlpha = vAlpha * outer * flicker * motionBlur;
                
                gl_FragColor = vec4(color * glow, finalAlpha);
            }
        `
    },

    // Sound-reactive shader
    soundReactive: {
        vertexShader: `
            uniform float uTime;
            uniform float uSize;
            uniform float uAudioLevel;
            uniform float uBass;
            uniform float uTreble;
            uniform vec3 uHandPosition;
            uniform float uAttractionStrength;
            
            attribute float size;
            attribute vec3 customColor;
            attribute float alpha;
            attribute float phase;
            attribute float frequency;
            
            varying vec3 vColor;
            varying float vAlpha;
            varying float vFreq;
            
            void main() {
                vColor = customColor;
                vAlpha = alpha;
                vFreq = frequency;
                
                vec3 pos = position;
                
                // Audio-reactive displacement
                float audioDisp = uAudioLevel * 0.5;
                float bassDisp = uBass * 0.3;
                float trebleDisp = uTreble * 0.2;
                
                // Frequency-based displacement
                pos += normalize(pos) * sin(uTime * 5.0 + frequency * 10.0) * (audioDisp + bassDisp);
                pos.x += sin(uTime * 8.0 + phase * 6.28) * trebleDisp;
                pos.y += cos(uTime * 6.0 + phase * 6.28) * trebleDisp;
                
                // Hand attraction
                vec3 toHand = uHandPosition - pos;
                float handDist = length(toHand);
                float attraction = uAttractionStrength / (1.0 + handDist * 5.0);
                pos += normalize(toHand) * attraction * 0.3;
                
                // Beat pulse
                float beat = 1.0 + uBass * 0.5;
                
                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                gl_PointSize = size * uSize * beat * (300.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uAudioLevel;
            uniform float uHue;
            
            varying vec3 vColor;
            varying float vAlpha;
            varying float vFreq;
            
            vec3 hsv2rgb(vec3 c) {
                vec4 K = vec4(1.0, 2.0/3.0, 1.0/3.0, 3.0);
                vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
                return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
            }
            
            void main() {
                vec2 center = gl_PointCoord - vec2(0.5);
                float dist = length(center);
                
                if (dist > 0.5) discard;
                
                // Rainbow color based on frequency
                float hue = uHue + vFreq * 0.3 + uTime * 0.1;
                vec3 rainbow = hsv2rgb(vec3(fract(hue), 0.9, 1.0));
                
                vec3 color = mix(vColor, rainbow, 0.6);
                
                // Audio-reactive brightness
                float brightness = 1.0 + uAudioLevel * 0.5;
                
                // Glow layers
                float core = 1.0 - smoothstep(0.0, 0.1, dist);
                float glow = 1.0 - smoothstep(0.0, 0.5, dist);
                
                float finalGlow = (core * 2.0 + glow) * brightness;
                float finalAlpha = vAlpha * glow;
                
                gl_FragColor = vec4(color * finalGlow, finalAlpha);
            }
        `
    },

    // Motion trail shader
    trail: {
        vertexShader: `
            uniform float uTime;
            uniform float uSize;
            uniform vec3 uTrailPositions[5];
            uniform float uTrailLength;
            
            attribute float size;
            attribute vec3 customColor;
            attribute float alpha;
            attribute float index;
            
            varying vec3 vColor;
            varying float vAlpha;
            varying float vIndex;
            
            void main() {
                vColor = customColor;
                vAlpha = alpha;
                vIndex = index;
                
                vec3 pos = position;
                
                // Add trail offset based on index
                float trailOffset = index * uTrailLength * 0.02;
                pos += vec3(
                    sin(uTime * 5.0 + index) * trailOffset,
                    cos(uTime * 4.0 + index) * trailOffset,
                    sin(uTime * 3.0 + index * 2.0) * trailOffset
                );
                
                // Swirl effect
                float swirl = uTime * 2.0 + index * 0.5;
                float cx = pos.x * cos(swirl) - pos.z * sin(swirl);
                float cz = pos.x * sin(swirl) + pos.z * cos(swirl);
                pos.x = cx;
                pos.z = cz;
                
                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                
                // Smaller size for trail particles
                float trailSize = 1.0 - index * 0.15;
                gl_PointSize = size * uSize * trailSize * (300.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            varying float vIndex;
            
            void main() {
                vec2 center = gl_PointCoord - vec2(0.5);
                float dist = length(center);
                
                if (dist > 0.5) discard;
                
                // Fade out based on trail index
                float fade = 1.0 - vIndex * 0.2;
                
                float glow = 1.0 - smoothstep(0.0, 0.5, dist);
                
                gl_FragColor = vec4(vColor, vAlpha * glow * fade);
            }
        `
    },

    // Basic point particle shader (fallback)
    basic: {
        vertexShader: `
            attribute float size;
            attribute vec3 customColor;
            attribute float alpha;
            
            varying vec3 vColor;
            varying float vAlpha;
            
            void main() {
                vColor = customColor;
                vAlpha = alpha;
                
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * (300.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            
            void main() {
                float r = distance(gl_PointCoord, vec2(0.5));
                if (r > 0.5) discard;
                
                float glow = 1.0 - smoothstep(0.0, 0.5, r);
                glow = pow(glow, 1.5);
                
                gl_FragColor = vec4(vColor, vAlpha * glow);
            }
        `
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ParticleShaders;
}
