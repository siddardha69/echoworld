/**
 * ============================================================================
 * ECHOWORLD SIMULATION PLATFORM // MAIN LOGIC ENGINE
 * Handles: State management, 3D Canvas hologram, particle field, sparklines,
 * Web Audio synth, semantic intent parsing, preset templates, and tickers.
 * ============================================================================
 */

// --- SIMULATION INITIAL STATE ---
let worldState = {
    crime: 15,
    economy: 55,
    stability: 70,
    happiness: 65,
    trust: 60
};

let factionRelationships = JSON.parse(localStorage.getItem("ECHOWORLD_FACTIONS")) || {
    citizens_govt: 60, // Civil Trust
    citizens_police: 65, // Police Sat
    businesses_govt: 70, // Regulatory Conf
    businesses_police: 75, // Business Security
    criminals_police: 30, // Alert Level / Hostility (reversed polarity: higher is alert/hostility)
    criminals_citizens: 30  // Terror / Fear Index
};

// Chronos Engine Time
let cycle = 0;
let day = 0;

// Stat historical logs for sparklines (initialize with static starting points for smooth start)
const historyLimit = 20;
let stateHistory = {
    crime: Array(historyLimit).fill(15),
    economy: Array(historyLimit).fill(55),
    stability: Array(historyLimit).fill(70),
    happiness: Array(historyLimit).fill(65),
    trust: Array(historyLimit).fill(60)
};

// Simulation multipliers
let directiveScale = 1; // 1 = District, 2 = Metropolis, 3 = Global

// Audio context states
let audioMuted = true;
let audioCtx = null;
let ambientOsc = null;
let ambientGain = null;

// --- INITIALIZE SYSTEM ON LOAD ---
document.addEventListener("DOMContentLoaded", () => {
    initParticlesCanvas();
    initHologramCanvas();
    initSparklines();
    initEventListeners();
    initApiStatus(); // Load local storage key states
    startSimulationLoop();
    
    // Render Faction Graph nodes and lines at startup
    renderFactionGraph();
    
    // Render Civilization Health Ring and AI insights at startup
    updateCivilizationHealth();
    
    // Renders first empty state indicator in logs
    updateEventCount();
    
    // If news items exist, show the latest dispatch in the newspaper panel at startup
    if (newsArchive && newsArchive.length > 0) {
        const latest = newsArchive[0];
        const newsPanel = document.getElementById("news-panel");
        const headlineNode = document.getElementById("news-headline");
        const summaryNode = document.getElementById("news-summary");
        
        if (newsPanel && headlineNode && summaryNode) {
            newsPanel.classList.remove("hidden");
            headlineNode.textContent = latest.headline;
            summaryNode.textContent = latest.summary;
        }
    }
});

// --- AUDIO SYNTHESIZER (WEB AUDIO API) ---
function initAudio() {
    if (audioCtx) return;
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
        
        // Start soft background synth drone
        startAmbientDrone();
    } catch (e) {
        console.warn("Web Audio API not supported or blocked in this browser.", e);
    }
}

function startAmbientDrone() {
    if (!audioCtx || audioMuted) return;
    
    try {
        // Ambient low-frequency technical hum
        ambientOsc = audioCtx.createOscillator();
        ambientGain = audioCtx.createGain();
        
        // Low pass filter to make the hum very warm and un-obtrusive
        const filter = audioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 90; 
        
        ambientOsc.type = "sawtooth";
        ambientOsc.frequency.setValueAtTime(55, audioCtx.currentTime); // Deep A note
        
        ambientGain.gain.setValueAtTime(0.02, audioCtx.currentTime); // Very soft background level
        
        ambientOsc.connect(filter);
        filter.connect(ambientGain);
        ambientGain.connect(audioCtx.destination);
        
        ambientOsc.start();
    } catch (err) {
        console.error("Failed to start ambient drone", err);
    }
}

function stopAmbientDrone() {
    if (ambientOsc) {
        try {
            ambientOsc.stop();
            ambientOsc.disconnect();
        } catch (e) {}
        ambientOsc = null;
    }
}

// Synthesis for tactile UI clicks
function playSynthClick() {
    if (audioMuted) return;
    initAudio();
    if (!audioCtx || audioCtx.state === 'suspended') return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(1800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(450, audioCtx.currentTime + 0.05);
    
    gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
}

// Synthesis for high-tech execute sequence
function playSynthExecute() {
    if (audioMuted) return;
    initAudio();
    if (!audioCtx || audioCtx.state === 'suspended') return;
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const noise = audioCtx.createOscillator(); // Sub-harmonics
    const gain = audioCtx.createGain();
    
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(1600, now + 0.35);
    
    noise.type = "sawtooth";
    noise.frequency.setValueAtTime(110, now);
    noise.frequency.linearRampToValueAtTime(800, now + 0.3);
    
    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    
    // Filter
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2000, now);
    
    osc.connect(filter);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    noise.start();
    osc.stop(now + 0.42);
    noise.stop(now + 0.42);
}

// Synthesis for critical threat alert
function playSynthAlert() {
    if (audioMuted) return;
    initAudio();
    if (!audioCtx || audioCtx.state === 'suspended') return;
    
    const now = audioCtx.currentTime;
    
    // Double ominous warning beep
    [0, 0.25].forEach((delay) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = "square";
        osc.frequency.setValueAtTime(180, now + delay);
        
        gain.gain.setValueAtTime(0.06, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.18);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start(now + delay);
        osc.stop(now + delay + 0.2);
    });
}


// --- 1. PARTICLES BACKDROP ENGINE ---
function initParticlesCanvas() {
    const canvas = document.getElementById("particles-canvas");
    const ctx = canvas.getContext("2d");
    let particles = [];
    
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);
    
    // Particle Blueprints
    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 1.5 + 0.5;
            this.speedX = Math.random() * 0.2 - 0.1;
            this.speedY = Math.random() * 0.2 - 0.1;
            this.opacity = Math.random() * 0.4 + 0.1;
        }
        
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            
            // Loop boundaries
            if (this.x < 0) this.x = canvas.width;
            if (this.x > canvas.width) this.x = 0;
            if (this.y < 0) this.y = canvas.height;
            if (this.y > canvas.height) this.y = 0;
        }
        
        draw() {
            ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    const count = Math.min(60, Math.floor((canvas.width * canvas.height) / 25000));
    for (let i = 0; i < count; i++) {
        particles.push(new Particle());
    }
    
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw elegant grid lines in background (subtle matrix)
        ctx.strokeStyle = "rgba(255, 255, 255, 0.003)";
        ctx.lineWidth = 0.5;
        
        // Connect nearby particles with thin tech vectors
        for (let i = 0; i < particles.length; i++) {
            particles[i].update();
            particles[i].draw();
            
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < 130) {
                    const alpha = (1 - dist / 130) * 0.08;
                    ctx.strokeStyle = `rgba(0, 242, 254, ${alpha})`;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }
        
        requestAnimationFrame(animate);
    }
    animate();
}


// --- 2. HOLOGRAPHIC 3D CIVILIZATION VISUALIZER ---
function initHologramCanvas() {
    const canvas = document.getElementById("hologram-canvas");
    const ctx = canvas.getContext("2d");
    
    function resize() {
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
    }
    resize();
    window.addEventListener("resize", resize);
    
    // Generate 3D Sphere Points
    let points = [];
    const numLatitudes = 10;
    const numLongitudes = 16;
    const radius = 100;
    
    for (let i = 0; i <= numLatitudes; i++) {
        const theta = (i * Math.PI) / numLatitudes; // latitude angle
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
        
        for (let j = 0; j < numLongitudes; j++) {
            const phi = (j * 2 * Math.PI) / numLongitudes; // longitude angle
            const sinPhi = Math.sin(phi);
            const cosPhi = Math.cos(phi);
            
            const x = radius * sinTheta * cosPhi;
            const y = radius * sinTheta * sinPhi;
            const z = radius * cosTheta;
            
            points.push({ x, y, z });
        }
    }
    
    let angleX = 0.005;
    let angleY = 0.005;
    
    // Animation loops
    function renderGlobe() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        
        // Dynamically adjust coloring & speed depending on simulation values
        let colorTheme = "rgba(0, 242, 254, "; // cyan base
        let speedMultiplier = 1;
        
        if (worldState.crime > 70 || worldState.stability < 30) {
            colorTheme = "rgba(255, 42, 95, "; // ominous crimson
            speedMultiplier = 2.5; // frantic rotation
        } else if (worldState.economy > 80) {
            colorTheme = "rgba(255, 210, 105, "; // quantum gold
            speedMultiplier = 1.3;
        } else if (worldState.happiness > 80) {
            colorTheme = "rgba(248, 87, 166, "; // bio-pink
            speedMultiplier = 0.8; // calm rotation
        }
        
        // Modify angles
        angleX += 0.002 * speedMultiplier;
        angleY += 0.003 * speedMultiplier;
        
        const cosX = Math.cos(angleX);
        const sinX = Math.sin(angleX);
        const cosY = Math.cos(angleY);
        const sinY = Math.sin(angleY);
        
        // Project points and store them
        let projected = [];
        points.forEach((p) => {
            // Rotate on Y axis
            let x1 = p.x * cosY - p.z * sinY;
            let z1 = p.x * sinY + p.z * cosY;
            
            // Rotate on X axis
            let y2 = p.y * cosX - z1 * sinX;
            let z2 = p.y * sinX + z1 * cosX;
            
            // Perspective projection
            const fov = 350;
            const distance = 250;
            const scale = fov / (distance + z2);
            
            const px = cx + x1 * scale;
            const py = cy + y2 * scale;
            
            projected.push({ x: px, y: py, z: z2 });
        });
        
        // Draw dynamic grid lines
        ctx.lineWidth = 0.45;
        
        // 1. Draw Latitudes (horizontal circular loops)
        for (let i = 0; i <= numLatitudes; i++) {
            ctx.beginPath();
            const startIdx = i * numLongitudes;
            
            // Subtle pulse alpha based on depth (z)
            for (let j = 0; j <= numLongitudes; j++) {
                const idx = startIdx + (j % numLongitudes);
                const pt = projected[idx];
                
                // Opacity fades with depth to create realistic 3D feel
                const zAlpha = Math.max(0.08, (pt.z + radius) / (2 * radius));
                ctx.strokeStyle = colorTheme + `${zAlpha * 0.35})`;
                
                if (j === 0) {
                    ctx.moveTo(pt.x, pt.y);
                } else {
                    ctx.lineTo(pt.x, pt.y);
                }
            }
            ctx.stroke();
        }
        
        // 2. Draw Longitudes (vertical segments connecting poles)
        ctx.beginPath();
        for (let j = 0; j < numLongitudes; j++) {
            ctx.beginPath();
            for (let i = 0; i <= numLatitudes; i++) {
                const idx = i * numLongitudes + j;
                const pt = projected[idx];
                
                const zAlpha = Math.max(0.08, (pt.z + radius) / (2 * radius));
                ctx.strokeStyle = colorTheme + `${zAlpha * 0.25})`;
                
                if (i === 0) {
                    ctx.moveTo(pt.x, pt.y);
                } else {
                    ctx.lineTo(pt.x, pt.y);
                }
            }
            ctx.stroke();
        }
        
        // 3. Draw cyber node dots at coordinate junctions
        projected.forEach((pt) => {
            if (pt.z > -30) { // Render only front-facing nodes to look extremely neat
                const nodeSize = 1.5 * (150 / (250 + pt.z));
                const zAlpha = Math.max(0.1, (pt.z + radius) / (2 * radius));
                ctx.fillStyle = colorTheme + `${zAlpha * 0.85})`;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, nodeSize, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // 4. Ambient center glow
        const glowRad = radius * 0.8;
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, glowRad);
        grad.addColorStop(0, colorTheme + "0.1)");
        grad.addColorStop(1, colorTheme + "0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, glowRad, 0, Math.PI * 2);
        ctx.fill();
        
        requestAnimationFrame(renderGlobe);
    }
    renderGlobe();
}


// --- 3. DYNAMIC METRIC SPARKLINE TELEMETRY ---
function initSparklines() {
    const charts = [
        { id: "spark-crime", key: "crime", color: "#ff2a5f" },
        { id: "spark-economy", key: "economy", color: "#ffd269" },
        { id: "spark-stability", key: "stability", color: "#00f2fe" },
        { id: "spark-happiness", key: "happiness", color: "#f857a6" },
        { id: "spark-trust", key: "trust", color: "#a18cd1" }
    ];
    
    charts.forEach((chart) => {
        const canvas = document.getElementById(chart.id);
        if (!canvas) return;
        
        // Set canvas resolutions
        const dpr = window.devicePixelRatio || 1;
        canvas.width = 140 * dpr;
        canvas.height = 38 * dpr;
        
        drawSparkline(canvas, stateHistory[chart.key], chart.color);
    });
}

function drawSparkline(canvas, dataPoints, colorHex) {
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    
    // Scale context back to normal coordinates
    ctx.resetTransform();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    
    if (dataPoints.length < 2) return;
    
    // Curve drawing bounds
    const paddingX = 4;
    const paddingY = 4;
    const stepX = (w - paddingX * 2) / (dataPoints.length - 1);
    
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    
    // Generate smooth curve coordinates
    const coordinates = dataPoints.map((val, idx) => {
        const cx = paddingX + idx * stepX;
        // Map 0-100 values into canvas height limits (inverted Y coords)
        const cy = h - paddingY - (val / 100) * (h - paddingY * 2);
        return { x: cx, y: cy };
    });
    
    // Draw Area Underneath Curve (Gradient flow)
    ctx.beginPath();
    ctx.moveTo(coordinates[0].x, h);
    coordinates.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(coordinates[coordinates.length - 1].x, h);
    ctx.closePath();
    
    const areaGrad = ctx.createLinearGradient(0, 0, 0, h);
    areaGrad.addColorStop(0, hexToRgba(colorHex, 0.12));
    areaGrad.addColorStop(1, hexToRgba(colorHex, 0.0));
    ctx.fillStyle = areaGrad;
    ctx.fill();
    
    // Draw Stroke Outline
    ctx.beginPath();
    ctx.moveTo(coordinates[0].x, coordinates[0].y);
    
    // Render with smooth quad bezier lines
    for (let i = 0; i < coordinates.length - 1; i++) {
        const pt1 = coordinates[i];
        const pt2 = coordinates[i + 1];
        const midX = (pt1.x + pt2.x) / 2;
        const midY = (pt1.y + pt2.y) / 2;
        ctx.quadraticCurveTo(pt1.x, pt1.y, midX, midY);
    }
    // Connect to the final point
    ctx.lineTo(coordinates[coordinates.length - 1].x, coordinates[coordinates.length - 1].y);
    
    ctx.strokeStyle = colorHex;
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 4;
    ctx.stroke();
    ctx.shadowBlur = 0; // reset shadow glow
    
    // Draw glowing pulsing indicator node at the latest data point
    const lastPt = coordinates[coordinates.length - 1];
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(lastPt.x, lastPt.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
}

function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Update all sparkline assets
function triggerSparklineUpdate(metricKey) {
    const canvasMap = {
        crime: "spark-crime",
        economy: "spark-economy",
        stability: "spark-stability",
        happiness: "spark-happiness",
        trust: "spark-trust"
    };
    const colorMap = {
        crime: "#ff2a5f",
        economy: "#ffd269",
        stability: "#00f2fe",
        happiness: "#f857a6",
        trust: "#a18cd1"
    };
    
    const canvas = document.getElementById(canvasMap[metricKey]);
    if (canvas) {
        drawSparkline(canvas, stateHistory[metricKey], colorMap[metricKey]);
    }
}


// --- 4. COGNITIVE DIRECTIVE INTERFACE (LOCAL SIM ENGINE) ---

// Precise keyword action lookup
const exactActions = {
    "burn shop": { crime: 15, economy: -10, stability: -8, happiness: -5, trust: -5, category: "chaos", msg: "Outpost Sector-3 storefront vandalized. Arson reported by structural patrols." },
    "donate food": { crime: -2, economy: -3, stability: 3, happiness: 10, trust: 5, category: "social", msg: "Supplies distributed in lower districts. Citizen mood climbs significantly." },
    "rob bank": { crime: 20, economy: -15, stability: -10, happiness: -5, trust: -8, category: "chaos", msg: "Subterranean financial node compromised. Security force integrity questioned." },
    "start business": { crime: -3, economy: 15, stability: 5, happiness: 5, trust: 5, category: "economy", msg: "Micro-corporation charter approved. Decentralized commerce index spikes." },
    "kill mayor": { crime: 30, economy: -15, stability: -30, happiness: -15, trust: -20, category: "chaos", msg: "EXECUTIVE DIRECTIVE ASSASSINATION. Executive administration collapsed. Anarchy state imminent." },
    "hold festival": { crime: -2, economy: -4, stability: 5, happiness: 15, trust: 8, category: "social", msg: "Digital light festival launched. Colony cohesion metrics glowing." },
    "enforce curfew": { crime: -15, economy: -8, stability: 15, happiness: -10, trust: -5, category: "system", msg: "Grid sector lockdowns instituted. Security patrols patrolling actively." }
};

// Generic semantic keyword matches
const semanticKeywords = [
    { words: ["kill", "murder", "assassinate", "kidnap", "death", "execute"], crime: 30, economy: -15, stability: -30, happiness: -15, trust: -20, category: "chaos", msg: "Severe physical anomaly. Administrative structures compromised." },
    { words: ["burn", "destroy", "sabotage", "bomb", "arson", "vandalize", "hack", "cyberattack"], crime: 15, economy: -10, stability: -8, happiness: -5, trust: -5, category: "chaos", msg: "Critical infrastructure disruption reported in grid quadrant 4." },
    { words: ["rob", "steal", "heist", "loot", "embezzle", "theft"], crime: 20, economy: -15, stability: -10, happiness: -5, trust: -8, category: "chaos", msg: "Illegal asset reallocation. Sector authorities tracking telemetry." },
    { words: ["donate", "feed", "help", "give", "charity", "aid", "heal", "welfare"], crime: -2, economy: -3, stability: 3, happiness: 10, trust: 5, category: "social", msg: "Cognitive relief packages deployed to sub-outpost populations." },
    { words: ["business", "trade", "shop", "invest", "economy", "market", "build", "sell", "buy"], crime: -3, economy: 15, stability: 5, happiness: 5, trust: 5, category: "economy", msg: "Commercial data nodes integrated. Financial liquidity ascending." },
    { words: ["protest", "riot", "strike", "rebel", "rally", "uprising"], crime: 8, economy: -6, stability: -14, happiness: -2, trust: 6, category: "social", msg: "Public aggregations observed. Demands logged in local cache." },
    { words: ["police", "curfew", "arrest", "crackdown", "cops", "enforce", "jail"], crime: -12, economy: -8, stability: 14, happiness: -10, trust: -6, category: "system", msg: "Security forces deployed at 110% load density in urban nodes." },
    { words: ["festival", "celebrate", "concert", "party", "holiday", "music"], crime: -2, economy: -3, stability: 4, happiness: 15, trust: 6, category: "social", msg: "Civic community event active. Morale sensors spiking high." },
    { words: ["tax", "levy"], crime: -1, economy: -4, stability: 2, happiness: -8, trust: -6, category: "economy", msg: "Administrative transaction tax rate adapted. Wealth indexes affected." }
];

function processDirective() {
    const textarea = document.getElementById("action-input");
    const inputVal = textarea.value.trim();
    
    if (!inputVal) {
        shakeInput();
        return;
    }
    
    // Play cyber charges synth sound
    playSynthExecute();
    
    // If live Gemini API Key is loaded, run live AI projection
    if (geminiApiKey) {
        runGeminiProjection(inputVal);
    } else {
        // Run traditional local rule-based simulation engine
        runLocalProjection(inputVal);
    }
    
    // Clear command input box
    textarea.value = "";
    updateCharCounter();
}

function runLocalProjection(inputVal) {
    const formattedInput = inputVal.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, "");
    let impact = null;
    let description = "";
    let category = "system";
    
    // Default consequence structures
    let immediateConsequences = ["Simulated local shockwaves detected."];
    let longTermConsequences = ["Downstream telemetry metrics adjusting."];
    
    // Ensure consequence forecast panel is visible in offline mode
    const forecastPanel = document.getElementById("consequence-panel");
    const storyNode = document.getElementById("forecast-story");
    const immediateList = document.getElementById("forecast-immediate");
    const longtermList = document.getElementById("forecast-longterm");
    if (forecastPanel) forecastPanel.classList.remove("hidden");
    
    // 1. Exact Match Search
    if (exactActions[formattedInput]) {
        impact = { ...exactActions[formattedInput] }; // shallow copy to avoid mutating presets
        description = impact.msg;
        category = impact.category;
        
        // Build detailed static consequence payloads based on formattedInput
        if (formattedInput === "burn shop") {
            immediateConsequences = ["Storefront engulfed in flames", "Sub-outpost citizens panic", "Local power disruption"];
            longTermConsequences = ["District insurance rates rise", "Vandalism patrols doubled", "Supply chain bottleneck"];
        } else if (formattedInput === "donate food") {
            immediateConsequences = ["Ration boxes distributed", "Colony morale ascending", "Riot probability decreases"];
            longTermConsequences = ["Civilian cohesion stabilized", "Malnutrition cases reduced", "Local authorities cheered"];
        } else if (formattedInput === "rob bank") {
            immediateConsequences = ["Vault network compromised", "Armed alarms triggered", "Sub-level sector secure alert"];
            longTermConsequences = ["Financial credit downgraded", "Investments flee quadrant", "Cops implement sector scans"];
        } else if (formattedInput === "start business") {
            immediateConsequences = ["Micro-retailer charter approved", "Local trade node active", "Unemployment metric decreases"];
            longTermConsequences = ["Colony wealth distribution rises", "Citizen trust climbing", "Tech commerce networks grow"];
        } else if (formattedInput === "kill mayor") {
            immediateConsequences = ["Executive office assassinated", "Grid quadrants locked down", "Severe social outcry"];
            longTermConsequences = ["Administrative structure collapses", "Secessionist factions mobilize", "Civil war threat imminent"];
        } else if (formattedInput === "hold festival") {
            immediateConsequences = ["Digital projection show online", "Outpost sector crowd clusters", "Joy signals recorded"];
            longTermConsequences = ["Civic solidarity indices spike", "Tourism commerce climbing", "Colony cohesion stabilized"];
        } else if (formattedInput === "enforce curfew") {
            immediateConsequences = ["Sub-quadrant lockdown active", "Grid patrols walking blocks", "Minor citizen murmurs"];
            longTermConsequences = ["Crime index drops sharply", "Civil liberties restricted", "Resident paranoia increases"];
        }
    } else {
        // 2. Keyword Search
        for (let rule of semanticKeywords) {
            const matches = rule.words.some(word => formattedInput.includes(word));
            if (matches) {
                impact = { ...rule };
                description = rule.msg + ` [Echo Source: "${inputVal}"]`;
                category = rule.category;
                
                // Generic bullet assignments
                immediateConsequences = ["Core variables ripple.", `${rule.category.toUpperCase()} sensors active.`];
                longTermConsequences = ["System parameters adjusted.", "Civic indices shift slowly."];
                break;
            }
        }
    }
    
    // 3. Fallback (randomized echo generation)
    if (!impact) {
        category = "system";
        description = `Unclassified echo: "${inputVal}" registered. Dynamic wave ripples processed.`;
        
        // Minor random adjustments
        const randomFactor = () => Math.floor(Math.random() * 9) - 4; // -4 to +4
        impact = {
            crime: randomFactor(),
            economy: randomFactor(),
            stability: randomFactor(),
            happiness: randomFactor(),
            trust: randomFactor()
        };
        
        immediateConsequences = ["Anomalous noise echo registered.", "Dynamic ripples deployed."];
        longTermConsequences = ["Chronos cycles absorbing echoes.", "Variance buffers shifting."];
    }
    
    // CHECK CUMULATIVE CONTEXT (Offline cumulative memory modeling)
    let burnCount = 0;
    let robCount = 0;
    
    // Count occurrences of keywords in last 5 memory entries
    memoryTimeline.slice(0, 5).forEach(m => {
        const act = m.action.toLowerCase();
        if (act.includes("burn") || act.includes("arson") || act.includes("destroy")) burnCount++;
        if (act.includes("rob") || act.includes("steal") || act.includes("heist")) robCount++;
    });
    
    if (burnCount >= 1 && (formattedInput.includes("burn") || formattedInput.includes("arson") || formattedInput.includes("destroy"))) {
        // Compound negative impacts!
        impact.economy = (impact.economy || 0) - 8;
        impact.stability = (impact.stability || 0) - 8;
        impact.happiness = (impact.happiness || 0) - 5;
        description += " [CUMULATIVE CASCADING DISASTER: Repeating structural arson has triggered accelerated economic instability!]";
        
        immediateConsequences.unshift("Arson compounding triggers panic");
        longTermConsequences.unshift("Economic infrastructure decay accelerates");
    }
    
    if (robCount >= 1 && (formattedInput.includes("rob") || formattedInput.includes("steal") || formattedInput.includes("heist"))) {
        // Compound trust/economic decay!
        impact.economy = (impact.economy || 0) - 6;
        impact.trust = (impact.trust || 0) - 8;
        description += " [CUMULATIVE CASCADING DISASTER: Repeating cyber-thefts have deeply eroded colony financial trust!]";
        
        immediateConsequences.unshift("Financial node strain compounding");
        longTermConsequences.unshift("Credit ratings drop to bottom tier");
    }
    
    const timelinePayload = {
        action: inputVal,
        story: description,
        immediate: immediateConsequences,
        longTerm: longTermConsequences
    };
    
    // Apply changes with Reach Multipliers and save to Timeline Payload
    applyStateImpacts(impact, description, category, timelinePayload);
    
    // Generate news dispatch
    let newsHeadline = "BREAKING: Civilization Directives Send Shockwaves Across Sectors";
    let newsSummary = `Simulation sensors recorded severe energy pulses following the release of a new directive. Local administration blocks are monitoring telemetry variables closely as the colony adjusts.`;
    
    if (formattedInput === "burn shop") {
        newsHeadline = "BREAKING: Local Market Destroyed In Massive Fire";
        newsSummary = "A devastating three-alarm structural blaze has consumed the central shopping quadrant tonight. Panic erupted as black plumes filled the domes, forcing emergency security patrols to barricade the sector.";
    } else if (formattedInput === "donate food") {
        newsHeadline = "BREAKING: Outpost Welfare Networks Deploy Emergency Nutrition Supplies";
        newsSummary = "Lines of sub-level colony citizens formed today as regional welfare networks authorized large-scale caloric cube drops, significantly easing food instability across depressed quadrants.";
    } else if (formattedInput === "rob bank") {
        newsHeadline = "BREAKING: High-Sec Capital Reserves Breached In Cyber Heist";
        newsSummary = "Central financial nodes are locked down after a severe quantum network intrusion bypassed security mainframes. Colony credit indexes are fluctuating wildly tonight.";
    } else if (formattedInput === "start business") {
        newsHeadline = "BREAKING: Commerce Sub-Cores Certify New Tech Retail Grid";
        newsSummary = "Outpost authorities approved micro-venture licenses today, launching commerce systems and providing new employment vacancies to dozens of sub-grid technicians.";
    } else if (formattedInput === "kill mayor") {
        newsHeadline = "BREAKING: Executive Leader Assassinated In Severe Security Breach";
        newsSummary = "Colony administrators have declared a district-wide state of emergency following the assassination of the regional Mayor. Grid sirens are wailing as secessionist factions organize.";
    } else if (formattedInput === "hold festival") {
        newsHeadline = "BREAKING: Grand Cyber Light Festival Draws Millions In Colony Squares";
        newsSummary = "A spectacular display of animated digital holographic projections filled the colony plaza tonight, bringing a rare surge of civic unity and celebration to citizens.";
    } else if (formattedInput === "enforce curfew") {
        newsHeadline = "BREAKING: Security Forces Impose Strict Night Lockdowns";
        newsSummary = "Civil security units patrols are walking colony streets to enforce immediate night lockdowns. The administration cites rising stability threats, prompting silent civic resentment.";
    } else if (formattedInput.includes("protest") || formattedInput.includes("rebel") || formattedInput.includes("march")) {
        newsHeadline = "BREAKING: Citizens Protest Against Government Policies";
        newsSummary = "Clashes erupted in central plazas today as massive crowds assembled to demand administrative transparency and civil liberties, leading to physical standoffs with security drones.";
    } else {
        // Semantic keywords custom matching news template
        for (let rule of semanticKeywords) {
            const matches = rule.words.some(word => formattedInput.includes(word));
            if (matches) {
                if (rule.category === 'chaos') {
                    newsHeadline = `BREAKING: Chaotic Instability Disrupts Outpost Peace`;
                    newsSummary = `A sudden incident of civic unrest has sent shockwaves through colony grids. Regional sirens have been activated and resident security alerts remain elevated.`;
                } else if (rule.category === 'economy') {
                    newsHeadline = `BREAKING: Economic Policy Changes Trigger Colony Index Shifting`;
                    newsSummary = `Financial centers are adjusting to direct regulatory changes. Trade activity indices fluctuate as major investors react to shifts in local business policies.`;
                } else if (rule.category === 'social') {
                    newsHeadline = `BREAKING: Civic Solidarity Initiatives Deployed Across Sectors`;
                    newsSummary = `A rare surge of community outreach has united local districts today. Community leaders reported high resident participation and ascending colony morale.`;
                }
                break;
            }
        }
    }
    
    // Check if cumulative chaotic cascades occurred to overwrite with a compounded header!
    if (burnCount >= 1 && (formattedInput.includes("burn") || formattedInput.includes("arson") || formattedInput.includes("destroy"))) {
        newsHeadline = "BREAKING: APOCALYPTIC FIRES SPREAD OUT OF CONTROL";
        newsSummary = "Multiple structural fires have overwhelmed colony suppression grid cells. A state of general anarchy has been declared as fire stations run out of resources and residents flee.";
    }
    if (robCount >= 1 && (formattedInput.includes("rob") || formattedInput.includes("steal") || formattedInput.includes("heist"))) {
        newsHeadline = "BREAKING: FINANCIAL SYSTEM DECLARED INSOLVENT AFTER HEISTS";
        newsSummary = "Repeated quantum credit thefts have completely crashed local banks. Severe financial panics are underway as colony executives freeze civilian accounts indefinitely.";
    }
    
    // Populate offline consequence display
    if (storyNode) storyNode.textContent = `"${description}"`;
    
    if (immediateList) {
        immediateList.innerHTML = "";
        immediateConsequences.forEach(item => {
            const li = document.createElement("li");
            li.textContent = item;
            immediateList.appendChild(li);
        });
    }
    
    if (longtermList) {
        longtermList.innerHTML = "";
        longTermConsequences.forEach(item => {
            const li = document.createElement("li");
            li.textContent = item;
            longtermList.appendChild(li);
        });
    }
    
    // Generate explainable causal pathway chains for offline matchers
    let localCausalChains = [];
    
    if (formattedInput === "burn shop") {
        localCausalChains = [
            {
                metric: "CRIME",
                delta: `+${15 * directiveScale}%`,
                steps: ["Shop burned", "Citizens panic", "Police resources diverted", "Opportunistic theft rises"]
            },
            {
                metric: "ECONOMY",
                delta: `-${10 * directiveScale}%`,
                steps: ["Shop burned", "Local retail assets lost", "Insurance premiums spike", "District business investments frozen"]
            }
        ];
    } else if (formattedInput === "donate food") {
        localCausalChains = [
            {
                metric: "HAPPINESS",
                delta: `+${10 * directiveScale}%`,
                steps: ["Food donated", "Outpost hunger relieved", "Civilian anxiety decreases", "Resident happiness index climbs"]
            },
            {
                metric: "TRUST",
                delta: `+${5 * directiveScale}%`,
                steps: ["Food donated", "Government emergency systems succeed", "Civic stability indicators normalize", "Citizen trust rises"]
            }
        ];
    } else if (formattedInput === "rob bank") {
        localCausalChains = [
            {
                metric: "CRIME",
                delta: `+${20 * directiveScale}%`,
                steps: ["Bank vaults compromised", "Cyber alarm triggers", "Outpost authority alerts active", "Armed security patrols double"]
            },
            {
                metric: "ECONOMY",
                delta: `-${15 * directiveScale}%`,
                steps: ["Bank vaults compromised", "Financial credit reserves locked down", "Colony credit score drops", "Business capital markets freeze"]
            }
        ];
    } else if (formattedInput === "start business") {
        localCausalChains = [
            {
                metric: "ECONOMY",
                delta: `+${12 * directiveScale}%`,
                steps: ["New merchant approved", "Trade traffic increases", "Colony employment numbers rise", "Sector cash velocity increases"]
            },
            {
                metric: "TRUST",
                delta: `+${8 * directiveScale}%`,
                steps: ["New merchant approved", "Administration streamlines regulations", "Private sectors gain confidence", "Citizen trust stabilizes"]
            }
        ];
    } else if (formattedInput === "kill mayor") {
        localCausalChains = [
            {
                metric: "STABILITY",
                delta: `-${25 * directiveScale}%`,
                steps: ["Mayor assassinated", "District security grid fails", "Factions riot in public squares", "Colony order breaks down"]
            }
        ];
    } else if (formattedInput === "hold festival") {
        localCausalChains = [
            {
                metric: "HAPPINESS",
                delta: `+${15 * directiveScale}%`,
                steps: ["Digital holographic displays active", "Families cluster in colony parks", "Social isolation index falls", "Colony morale climbs"]
            }
        ];
    } else if (formattedInput === "enforce curfew") {
        localCausalChains = [
            {
                metric: "STABILITY",
                delta: `+${10 * directiveScale}%`,
                steps: ["Dusk-to-dawn lockouts active", "Vandalism attempts neutralized", "Grid cameras lock onto suspects", "Public order stabilized"]
            },
            {
                metric: "HAPPINESS",
                delta: `-${12 * directiveScale}%`,
                steps: ["Dusk-to-dawn lockouts active", "Social gatherings restricted", "Paranoia surges in outposts", "Citizen happiness decays"]
            }
        ];
    } else {
        // Fallback computed chains based on actual non-zero impact adjustments
        const fallbackChains = [];
        const keys = ["crime", "economy", "stability", "happiness", "trust"];
        keys.forEach(k => {
            const val = impact[k];
            if (val && val !== 0) {
                const scaledVal = val * directiveScale;
                const sign = scaledVal > 0 ? "+" : "";
                fallbackChains.push({
                    metric: k.toUpperCase(),
                    delta: `${sign}${scaledVal}%`,
                    steps: [
                        `Directive "${inputVal}" processed`,
                        `Telemetry filters calculate change in ${k.toUpperCase()}`,
                        `Colony system factors balance out`
                    ]
                });
            }
        });
        localCausalChains = fallbackChains.length > 0 ? fallbackChains : [
            {
                metric: "SYSTEM RIPPLE",
                delta: "MODIFIED",
                steps: ["Directives deployed", "Quantum signals alter colony data", "Telemetry registers immediate adjustments", "Chronos variables balance out"]
            }
        ];
    }
    
    renderCausalChains(localCausalChains);
    
    publishNewsDispatch(newsHeadline, newsSummary, inputVal);
}

function applyStateImpacts(impacts, message, category, timelinePayload = null) {
    let changeSummary = [];
    
    // Process stats
    const keys = ["crime", "economy", "stability", "happiness", "trust"];
    
    keys.forEach((key) => {
        if (impacts[key]) {
            const delta = impacts[key] * directiveScale;
            if (delta === 0) return;
            
            const prevVal = worldState[key];
            let newVal = prevVal + delta;
            
            // Boundary clamping (0 - 100%)
            newVal = Math.max(0, Math.min(100, newVal));
            worldState[key] = newVal;
            
            // Push history buffer
            stateHistory[key].shift();
            stateHistory[key].push(newVal);
            
            // Format feed details
            const deltaString = delta > 0 ? `▲ ${delta}%` : `▼ ${Math.abs(delta)}%`;
            changeSummary.push({ key: key.toUpperCase(), delta: deltaString, isPos: delta > 0 });
            
            // Render numerical updates with neon flashes on UI cards
            triggerUiCardPulse(key, delta);
        }
    });
    
    // Add logs to Event Feed terminal
    pushEventLog(message, category, changeSummary);
    
    // Redraw sparklines immediately to match changes
    initSparklines();
    
    // Check if warning audio synthesizers should trigger (extreme low values)
    checkCriticalThreats();

    // Store in Persistent memory timeline inside localStorage
    if (timelinePayload) {
        // Update and redraw Faction Relationships dynamically
        updateFactionRelationships(timelinePayload.action);
        
        const memoryObj = {
            action: timelinePayload.action,
            timestamp: new Date().toISOString(),
            story: timelinePayload.story || message,
            immediate: timelinePayload.immediate || [],
            longTerm: timelinePayload.longTerm || [],
            metrics: { ...impacts },
            worldState: { ...worldState } // Capture state AFTER impact
        };
        memoryTimeline.unshift(memoryObj);
        
        // Cap history to 60 events to prevent massive local cache bloat
        if (memoryTimeline.length > 60) memoryTimeline.pop();
        
        localStorage.setItem("ECHOWORLD_TIMELINE", JSON.stringify(memoryTimeline));
    }
    
    // Dynamically recalculate civilization health index and AI diagnostics
    updateCivilizationHealth();
}

// UI card animation ripples
function triggerUiCardPulse(metricKey, delta) {
    const card = document.getElementById(`card-${metricKey}`);
    const deltaSpan = document.getElementById(`delta-${metricKey}`);
    const valueSpan = document.getElementById(`val-${metricKey}`);
    
    if (!card || !deltaSpan || !valueSpan) return;
    
    // Update value displays
    valueSpan.textContent = `${worldState[metricKey]}%`;
    
    // Format dynamic delta indicator
    deltaSpan.textContent = delta > 0 ? `+${delta}%` : `${delta}%`;
    deltaSpan.className = "stat-delta " + (delta > 0 ? "up" : "down");
    
    // Flash card backdrop
    const animationClass = delta > 0 ? "flash-pos" : "flash-neg";
    card.classList.remove("flash-pos", "flash-neg");
    void card.offsetWidth; // Trigger DOM reflow to restart animation sequence
    card.classList.add(animationClass);
    
    // Reset delta elements opacity after delays
    setTimeout(() => {
        deltaSpan.classList.remove("up", "down");
    }, 2500);
    
    // Evaluate status descriptions (e.g. CRITICAL, STABLE, PROSPEROUS)
    updateCardStatusLabel(metricKey);
}

function updateCardStatusLabel(metricKey) {
    const label = document.getElementById(`state-${metricKey}`);
    if (!label) return;
    
    const val = worldState[metricKey];
    let txt = "NOMINAL";
    
    if (metricKey === "crime") {
        if (val < 15) txt = "SECURED";
        else if (val < 40) txt = "STABLE";
        else if (val < 70) txt = "HAZARDOUS";
        else txt = "CRITICAL";
    } else if (metricKey === "economy") {
        if (val > 80) txt = "PROSPEROUS";
        else if (val > 50) txt = "NOMINAL";
        else if (val > 25) txt = "STAGNANT";
        else txt = "DEPRESSED";
    } else if (metricKey === "stability") {
        if (val > 80) txt = "SECURE";
        else if (val > 55) txt = "STABLE";
        else if (val > 30) txt = "VOLATILE";
        else txt = "ANARCHY";
    } else if (metricKey === "happiness") {
        if (val > 80) txt = "ECSTATIC";
        else if (val > 50) txt = "SATISFIED";
        else if (val > 30) txt = "ESTRANGED";
        else txt = "MUTINOUS";
    } else if (metricKey === "trust") {
        if (val > 80) txt = "UNIFIED";
        else if (val > 55) txt = "FAVORABLE";
        else if (val > 30) txt = "SKEPTICAL";
        else txt = "MUTINY";
    }
    
    label.textContent = txt;
}

function checkCriticalThreats() {
    // If Crime goes above 80%, or Happiness/Stability/Trust drops under 20%
    if (worldState.crime > 80 || worldState.stability < 20 || worldState.happiness < 20 || worldState.trust < 20) {
        playSynthAlert();
        
        // Glitch diagnostic overlays on holographic panel
        const integrityReadout = document.getElementById("readout-integrity");
        if (integrityReadout) {
            integrityReadout.classList.add("danger-alert");
            integrityReadout.textContent = "THREAT DETECTED";
            
            setTimeout(() => {
                integrityReadout.classList.remove("danger-alert");
                integrityReadout.textContent = `${(50 + Math.random() * 45).toFixed(2)}%`;
            }, 3000);
        }
    }
}


// --- 5. EVENT FEED TERMINAL WRITER ---
function pushEventLog(msg, category, impacts = []) {
    const feed = document.getElementById("feed-container");
    const emptyState = feed.querySelector(".feed-empty-state");
    
    if (emptyState) {
        feed.innerHTML = ""; // Wipe empty message structures
    }
    
    const now = new Date();
    const timeString = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    
    // Create element structure
    const logItem = document.createElement("div");
    logItem.className = `log-item ${category}`;
    
    let impactHtml = "";
    if (impacts.length > 0) {
        impactHtml = `<div class="log-impacts">`;
        impacts.forEach(imp => {
            const classVal = imp.isPos ? 'pos' : 'neg';
            impactHtml += `<span class="impact-chip ${classVal}">${imp.key} ${imp.delta}</span>`;
        });
        impactHtml += `</div>`;
    }
    
    logItem.innerHTML = `
        <div class="log-meta">
            <span class="log-time">[${timeString}]</span>
            <span class="log-badge">${category}</span>
        </div>
        <div class="log-msg">${msg}</div>
        ${impactHtml}
    `;
    
    // Insert at top of logs (most recent first)
    feed.insertBefore(logItem, feed.firstChild);
    
    updateEventCount();
}

function updateEventCount() {
    const countLabel = document.getElementById("log-count");
    const feed = document.getElementById("feed-container");
    const logs = feed.querySelectorAll(".log-item");
    countLabel.textContent = `${logs.length} ${logs.length === 1 ? 'EVENT' : 'EVENTS'}`;
}

function shakeInput() {
    const textarea = document.getElementById("action-input");
    textarea.classList.add("shake-error");
    setTimeout(() => textarea.classList.remove("shake-error"), 400);
}


// --- 6. CHRONOS CYCLE & BACKGROUND SIMULATION ENGINE ---
function startSimulationLoop() {
    // Standard background loop: Every 8 seconds stats tick and drift organically
    setInterval(() => {
        cycle++;
        day += Math.floor(Math.random() * 4) + 1;
        
        // Update header ticks
        document.getElementById("cycle-display").textContent = `CYCLE ${String(cycle).padStart(2, '0')} // DAY ${String(day).padStart(3, '0')}`;
        
        // Organic Civilization drifting logic based on dynamic feedback loops
        processBackgroundDrift();
        
        // Update diagnostic readout calculations in holographic core
        updateDiagnostics();
        
    }, 8000);
}

function processBackgroundDrift() {
    let drift = { crime: 0, economy: 0, stability: 0, happiness: 0, trust: 0 };
    
    // Loop Feedback Rules
    if (worldState.crime > 50) {
        drift.stability -= 1;
        drift.happiness -= 1.5;
    }
    if (worldState.economy < 30) {
        drift.happiness -= 1.5;
        drift.trust -= 1;
    } else if (worldState.economy > 75) {
        drift.happiness += 1;
        drift.stability += 0.5;
    }
    if (worldState.happiness > 70) {
        drift.trust += 0.5;
        drift.crime -= 0.5;
    }
    if (worldState.stability < 30) {
        drift.crime += 2.0; // breakdown of order
        drift.trust -= 1.5;
    }
    
    // Micro drifts to feel organically alive
    drift.crime += Math.random() > 0.5 ? 0.5 : -0.5;
    drift.economy += Math.random() > 0.6 ? 0.5 : -0.5;
    
    applyStateImpacts(drift, "Civilization drift processed. Chronos feedback loops compiled.", "system");
}

function updateDiagnostics() {
    // Recalculate system core stats for overlay text
    const integrity = (100 - (worldState.crime * 0.4) - (100 - worldState.stability) * 0.3 - (100 - worldState.trust) * 0.3).toFixed(2);
    document.getElementById("readout-integrity").textContent = `${integrity}%`;
    
    const cognitionNode = document.getElementById("readout-cognition");
    if (worldState.stability < 30) {
        cognitionNode.textContent = "VOLATILE";
        cognitionNode.style.color = "var(--color-crime)";
    } else if (worldState.economy > 80 && worldState.happiness > 80) {
        cognitionNode.textContent = "SYNCHRONIZED";
        cognitionNode.style.color = "#00ff66";
    } else {
        cognitionNode.textContent = "NOMINAL";
        cognitionNode.style.color = "var(--color-stability)";
    }
}


// --- 7. CIVILIZATION INITIAL PRESETS ---
const presets = {
    reset: { crime: 15, economy: 55, stability: 70, happiness: 65, trust: 60, msg: "CIVILIZATION DECK RESET: Normalization parameters deployed." },
    utopia: { crime: 2, economy: 95, stability: 98, happiness: 95, trust: 92, msg: "UTOPIAN PROTOCOL INITIALIZED: Citizen tranquility matrix at 99.9% index density." },
    anarchy: { crime: 88, economy: 10, stability: 5, happiness: 12, trust: 15, msg: "ANARCHY DECK ACTIVE: System law algorithms terminated. Social disruption threshold reached." },
    collapse: { crime: 45, economy: 8, stability: 32, happiness: 15, trust: 20, msg: "DEPRESSION SCENARIO MOUNTED: Commercial pipelines offline. Cognitive reserves depleted." }
};

function loadPreset(presetKey) {
    const data = presets[presetKey];
    if (!data) return;
    
    // Direct state mutation
    worldState.crime = data.crime;
    worldState.economy = data.economy;
    worldState.stability = data.stability;
    worldState.happiness = data.happiness;
    worldState.trust = data.trust;
    
    // Wipe history arrays and populate with matching values
    Object.keys(stateHistory).forEach((key) => {
        stateHistory[key] = Array(historyLimit).fill(worldState[key]);
    });
    
    // Play quick alert beep
    playSynthAlert();
    
    // Render UI refreshes
    const keys = ["crime", "economy", "stability", "happiness", "trust"];
    keys.forEach((key) => {
        triggerUiCardPulse(key, 0); // delta 0 to trigger card redrawing without deltas
    });
    
    pushEventLog(data.msg, "system");
    initSparklines();
}


// --- 8. UI EVENT LISTENERS ---
function initEventListeners() {
    
    // Textarea auto-characters counter & focus glow
    const textarea = document.getElementById("action-input");
    const charCounter = document.getElementById("char-counter");
    
    textarea.addEventListener("input", updateCharCounter);
    
    // Execute action on button click
    const execBtn = document.getElementById("execute-btn");
    execBtn.addEventListener("click", () => {
        processDirective();
    });
    
    // Enter key triggers action execute (Shift + Enter goes next line)
    textarea.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            processDirective();
        }
    });
    
    // Preset Szenario Clicks
    document.getElementById("preset-reset").addEventListener("click", () => loadPreset("reset"));
    document.getElementById("preset-utopia").addEventListener("click", () => loadPreset("utopia"));
    document.getElementById("preset-anarchy").addEventListener("click", () => loadPreset("anarchy"));
    document.getElementById("preset-collapse").addEventListener("click", () => loadPreset("collapse"));
    
    // Chips clicks
    const chips = document.querySelectorAll(".suggestion-chip");
    chips.forEach((chip) => {
        chip.addEventListener("click", () => {
            playSynthClick();
            textarea.value = chip.getAttribute("data-action");
            updateCharCounter();
            textarea.focus();
        });
    });
    
    // Scale Slider updates
    const slider = document.getElementById("scale-slider");
    const scaleVal = document.getElementById("scale-value");
    const ticks = document.querySelectorAll(".slider-ticks .tick");
    
    slider.addEventListener("input", (e) => {
        directiveScale = parseInt(e.target.value);
        playSynthClick();
        
        // Update descriptions
        const scaleLabels = ["LOCAL DISTRICT (x1.0)", "METROPOLIS SECTOR (x2.0)", "GLOBAL ALLIANCE (x3.0)"];
        scaleVal.textContent = scaleLabels[directiveScale - 1];
        
        // Update tick visual styles
        ticks.forEach((tick, idx) => {
            if (idx + 1 === directiveScale) tick.classList.add("active");
            else tick.classList.remove("active");
        });
    });
    
    // Support clicking on the slider ticks themselves
    ticks.forEach((tick) => {
        tick.addEventListener("click", () => {
            const val = parseInt(tick.getAttribute("data-val"));
            slider.value = val;
            slider.dispatchEvent(new Event("input"));
        });
    });
    
    // Clear logs button click
    document.getElementById("clear-feed-btn").addEventListener("click", () => {
        playSynthClick();
        const feed = document.getElementById("feed-container");
        feed.innerHTML = `
            <div class="feed-empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <line x1="22" y1="12" x2="2" y2="12"></line>
                    <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path>
                    <polyline points="10 10 12 12 14 10"></polyline>
                </svg>
                <p>NO ACTIVE RIPPLES YET</p>
                <span>Input a directive above to release an echo into the civilization simulation structure.</span>
            </div>
        `;
        updateEventCount();
    });
    
    // Mute/Unmute Audio Contexts
    const muteBtn = document.getElementById("mute-btn");
    const iconOn = muteBtn.querySelector(".audio-icon.on");
    const iconOff = muteBtn.querySelector(".audio-icon.off");
    
    muteBtn.addEventListener("click", () => {
        audioMuted = !audioMuted;
        
        if (audioMuted) {
            iconOn.classList.add("hidden");
            iconOff.classList.remove("hidden");
            stopAmbientDrone();
        } else {
            iconOn.classList.remove("hidden");
            iconOff.classList.add("hidden");
            
            // Resume suspended context (browsers require user click gesture)
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume();
            } else {
                initAudio();
            }
            playSynthClick();
        }
    });
    
    // Dynamic synth click on generic buttons to increase cyber tactile experience!
    document.querySelectorAll("button").forEach(btn => {
        btn.addEventListener("click", () => {
            // execute button plays its own specialized synth sound, presets play alert
            if (btn.id !== "execute-btn" && !btn.classList.contains("preset-btn")) {
                playSynthClick();
            }
        });
    });
    
    // Initialize audio context silently on the very first user interaction anywhere
    document.body.addEventListener("click", () => {
        if (!audioMuted && (!audioCtx || audioCtx.state === 'suspended')) {
            initAudio();
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
        }
    }, { once: true });

    // --- API Setup Modal Event Listeners ---
    const apiBtn = document.getElementById("api-status-btn");
    const apiModal = document.getElementById("api-modal");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const saveApiBtn = document.getElementById("save-api-btn");
    const toggleVisibilityBtn = document.getElementById("toggle-key-visibility");
    const apiKeyInput = document.getElementById("api-key-input");
    const apiModelSelect = document.getElementById("api-model-select");

    if (apiBtn && apiModal) {
        apiBtn.addEventListener("click", () => {
            playSynthClick();
            if (apiKeyInput) apiKeyInput.value = geminiApiKey;
            if (apiModelSelect) apiModelSelect.value = geminiModel;
            apiModal.classList.remove("hidden");
            if (apiKeyInput) apiKeyInput.focus();
        });
    }

    if (closeModalBtn && apiModal) {
        closeModalBtn.addEventListener("click", () => {
            playSynthClick();
            apiModal.classList.add("hidden");
        });
        
        apiModal.addEventListener("click", (e) => {
            if (e.target === apiModal) {
                playSynthClick();
                apiModal.classList.add("hidden");
            }
        });
    }

    if (toggleVisibilityBtn && apiKeyInput) {
        toggleVisibilityBtn.addEventListener("click", () => {
            playSynthClick();
            const isPassword = apiKeyInput.getAttribute("type") === "password";
            apiKeyInput.setAttribute("type", isPassword ? "text" : "password");
            toggleVisibilityBtn.textContent = isPassword ? "🙈" : "👁️";
        });
    }

    if (saveApiBtn && apiKeyInput && apiModelSelect && apiModal) {
        saveApiBtn.addEventListener("click", () => {
            playSynthClick();
            geminiApiKey = apiKeyInput.value.trim();
            geminiModel = apiModelSelect.value;
            
            localStorage.setItem("ECHOWORLD_GEMINI_KEY", geminiApiKey);
            localStorage.setItem("ECHOWORLD_MODEL", geminiModel);
            
            updateApiStatusBadge();
            apiModal.classList.add("hidden");
            
            if (geminiApiKey) {
                pushEventLog("Gemini AI Core initialized successfully. Quantum projections online.", "system");
            } else {
                pushEventLog("Gemini AI Core offline. Local rule-based modeling restored.", "system");
            }
        });
    }

    // --- Memory Timeline Overlay Controllers ---
    const viewTimelineBtn = document.getElementById("view-timeline-btn");
    const closeTimelineBtn = document.getElementById("close-timeline-btn");
    const timelinePage = document.getElementById("timeline-page");
    const clearTimelineBtn = document.getElementById("clear-timeline-btn");

    if (viewTimelineBtn && timelinePage) {
        viewTimelineBtn.addEventListener("click", () => {
            playSynthClick();
            populateTimelineTree();
            timelinePage.classList.remove("hidden");
        });
    }

    if (closeTimelineBtn && timelinePage) {
        closeTimelineBtn.addEventListener("click", () => {
            playSynthClick();
            timelinePage.classList.add("hidden");
        });
        
        timelinePage.addEventListener("click", (e) => {
            if (e.target === timelinePage) {
                playSynthClick();
                timelinePage.classList.add("hidden");
            }
        });
    }

    if (clearTimelineBtn && timelinePage) {
        clearTimelineBtn.addEventListener("click", () => {
            playSynthAlert(); // ominous cyber sound for purge
            if (confirm("WARNING: Purging the Memory Matrix and News Archive is irreversible. Do you wish to continue?")) {
                memoryTimeline = [];
                newsArchive = [];
                factionRelationships = {
                    citizens_govt: 60,
                    citizens_police: 65,
                    businesses_govt: 70,
                    businesses_police: 75,
                    criminals_police: 30,
                    criminals_citizens: 30
                };
                
                localStorage.removeItem("ECHOWORLD_TIMELINE");
                localStorage.removeItem("ECHOWORLD_NEWS");
                localStorage.removeItem("ECHOWORLD_FACTIONS");
                
                populateTimelineTree();
                renderFactionGraph();
                
                // Hide and reset newspaper panel
                const newsPanel = document.getElementById("news-panel");
                if (newsPanel) newsPanel.classList.add("hidden");
                
                pushEventLog("Civilization timeline, news archive, and faction relationships purged. Local chronology reset.", "system");
            }
        });
    }

    // --- AI News Network Newspaper Toggle Controller ---
    const toggleNewsBtn = document.getElementById("toggle-news-archive-btn");
    const newsLatestView = document.getElementById("news-latest-view");
    const newsArchiveView = document.getElementById("news-archive-view");
    
    if (toggleNewsBtn && newsLatestView && newsArchiveView) {
        toggleNewsBtn.addEventListener("click", () => {
            playSynthClick();
            const isArchive = newsArchiveView.classList.contains("hidden");
            
            if (isArchive) {
                populateNewsArchive();
                newsLatestView.classList.add("hidden");
                newsArchiveView.classList.remove("hidden");
                toggleNewsBtn.textContent = "VIEW LATEST";
            } else {
                newsLatestView.classList.remove("hidden");
                newsArchiveView.classList.add("hidden");
                toggleNewsBtn.textContent = "VIEW ARCHIVE";
            }
        });
    }

    // --- Middle Panel Tab Controller (3D Core vs. Faction Relationships) ---
    const tabOrbital = document.getElementById("tab-orbital");
    const tabFactions = document.getElementById("tab-factions");
    const orbitalContainer = document.getElementById("orbital-container");
    const factionsContainer = document.getElementById("factions-container");
    
    if (tabOrbital && tabFactions && orbitalContainer && factionsContainer) {
        tabOrbital.addEventListener("click", () => {
            playSynthClick();
            tabOrbital.classList.add("active");
            tabFactions.classList.remove("active");
            orbitalContainer.classList.remove("hidden");
            factionsContainer.classList.add("hidden");
        });
        
        tabFactions.addEventListener("click", () => {
            playSynthClick();
            tabFactions.classList.add("active");
            tabOrbital.classList.remove("active");
            orbitalContainer.classList.add("hidden");
            factionsContainer.classList.remove("hidden");
            
            // Draw latest faction states on view activation
            renderFactionGraph();
        });
    }
}

function updateCharCounter() {
    const textarea = document.getElementById("action-input");
    const counter = document.getElementById("char-counter");
    
    // Cap inputs length to 120 chars
    if (textarea.value.length > 120) {
        textarea.value = textarea.value.substring(0, 120);
    }
    
    counter.textContent = `${textarea.value.length}/120`;
}


// ============================================================================
// --- GEMINI AI CORRELATOR & QUANTUM FORECAST CORE ---
// ============================================================================

let geminiApiKey = localStorage.getItem("ECHOWORLD_GEMINI_KEY") || "";
let geminiModel = localStorage.getItem("ECHOWORLD_MODEL") || "gemini-1.5-flash";
let memoryTimeline = JSON.parse(localStorage.getItem("ECHOWORLD_TIMELINE")) || [];
let newsArchive = JSON.parse(localStorage.getItem("ECHOWORLD_NEWS")) || [];

function initApiStatus() {
    const apiKeyInput = document.getElementById("api-key-input");
    const apiModelSelect = document.getElementById("api-model-select");
    
    if (apiKeyInput) apiKeyInput.value = geminiApiKey;
    if (apiModelSelect) apiModelSelect.value = geminiModel;
    
    updateApiStatusBadge();
}

function updateApiStatusBadge() {
    const apiBtn = document.getElementById("api-status-btn");
    if (!apiBtn) return;
    
    const lbl = apiBtn.querySelector(".api-lbl");
    
    if (geminiApiKey) {
        apiBtn.className = "api-status-badge online";
        if (lbl) lbl.textContent = "AI ACTIVE";
    } else {
        apiBtn.className = "api-status-badge offline";
        if (lbl) lbl.textContent = "AI OFFLINE";
    }
}

async function runGeminiProjection(actionText) {
    const execBtn = document.getElementById("execute-btn");
    const textarea = document.getElementById("action-input");
    const forecastPanel = document.getElementById("consequence-panel");
    const storyNode = document.getElementById("forecast-story");
    const immediateList = document.getElementById("forecast-immediate");
    const longtermList = document.getElementById("forecast-longterm");
    
    // Disable inputs during network simulation projection
    if (execBtn) execBtn.disabled = true;
    if (textarea) textarea.disabled = true;
    
    // Smoothly show forecast panel in high-tech loading state
    if (forecastPanel) {
        forecastPanel.classList.remove("hidden");
        storyNode.innerHTML = `<span class="danger-alert">ANALYZING QUANTUM RIPPLES VIA GEMINI MATRIX...</span>`;
        immediateList.innerHTML = `<li>Scanning timeline variances...</li>`;
        longtermList.innerHTML = `<li>Simulating downstream vectors...</li>`;
    }
    
    try {
        const result = await callGeminiAPI(actionText);
        
        // Update narrative quotes
        storyNode.textContent = `"${result.story}"`;
        
        // Populate immediate list items
        immediateList.innerHTML = "";
        if (Array.isArray(result.immediate)) {
            result.immediate.forEach(item => {
                const li = document.createElement("li");
                li.textContent = item;
                immediateList.appendChild(li);
            });
        } else {
            immediateList.innerHTML = `<li>Consequences successfully deployed.</li>`;
        }
        
        // Populate long-term list items
        longtermList.innerHTML = "";
        if (Array.isArray(result.longTerm)) {
            result.longTerm.forEach(item => {
                const li = document.createElement("li");
                li.textContent = item;
                longtermList.appendChild(li);
            });
        } else {
            longtermList.innerHTML = `<li>No long term anomalies forecast.</li>`;
        }
        
        // Apply numeric delta state impacts
        const metrics = result.metrics || {};
        const parsedMetrics = {
            crime: parseInt(metrics.crime) || 0,
            economy: parseInt(metrics.economy) || 0,
            stability: parseInt(metrics.stability) || 0,
            happiness: parseInt(metrics.happiness) || 0,
            trust: parseInt(metrics.trust) || 0
        };
        
        const category = determineCategory(parsedMetrics);
        const logMsg = `AI Prediction Matrix: "${actionText}". Real-time ripple effects integrated.`;
        
        const timelinePayload = {
            action: actionText,
            story: result.story || logMsg,
            immediate: result.immediate || [],
            longTerm: result.longTerm || []
        };
        
        applyStateImpacts(parsedMetrics, logMsg, category, timelinePayload);
        
        // Publish AI News Network Dispatch
        const headline = result.newsHeadline || `BREAKING: AI Core Processes "${actionText}" Ripple Directive`;
        const summary = result.newsSummary || `Colony neural sensors have logged an immediate executive action directive tonight. Administration spokespersons confirm that systemic telemetry impacts are migrating through regional sectors.`;
        publishNewsDispatch(headline, summary, actionText);
        
        // Render Explainable Causal Pathways Nodes
        if (Array.isArray(result.causalChains) && result.causalChains.length > 0) {
            renderCausalChains(result.causalChains);
        } else {
            // Build auto-computed causal chains from the AI outputs
            const fallbackChains = [];
            const keyNames = Object.keys(parsedMetrics);
            keyNames.forEach(k => {
                const val = parsedMetrics[k];
                if (val !== 0) {
                    const sign = val > 0 ? "+" : "";
                    fallbackChains.push({
                        metric: k.toUpperCase(),
                        delta: `${sign}${val}%`,
                        steps: [
                            `Directive "${actionText}" registered`,
                            `System logs variable shift in ${k.toUpperCase()}`,
                            `Colony structures adjust dynamically`
                        ]
                    });
                }
            });
            renderCausalChains(fallbackChains);
        }
        
    } catch (error) {
        console.error("Gemini projection matrix failed:", error);
        
        // Show high-fidelity diagnostic matrix error fallback message
        storyNode.innerHTML = `<span class="danger-alert">MATRIX ERROR: Connection failed. Restoring local simulations...</span>`;
        immediateList.innerHTML = `<li>System core overriding...</li>`;
        longtermList.innerHTML = `<li>Applying local telemetry variables...</li>`;
        
        // Delay and execute local offline fallback engine automatically
        setTimeout(() => {
            runLocalProjection(actionText);
        }, 1500);
    } finally {
        if (execBtn) execBtn.disabled = false;
        if (textarea) textarea.disabled = false;
    }
}

async function callGeminiAPI(actionText) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`;
    
    // Compile historical memory context for cascading impact analysis
    let historyContext = "None (Timeline is clean. Standard projection vectors active.)";
    if (memoryTimeline && memoryTimeline.length > 0) {
        historyContext = memoryTimeline.slice(0, 5).map(m => {
            return `- Past Directives: "${m.action}" | Narration Quote: "${m.story}" | Resulting Colony Metrics: Crime: ${m.worldState.crime}%, Economy: ${m.worldState.economy}%, Stability: ${m.worldState.stability}%, Happiness: ${m.worldState.happiness}%, Trust: ${m.worldState.trust}%`;
        }).join("\n");
    }
    
    const systemInstruction = `You are the primary simulator matrix core for EchoWorld, a dark-themed futuristic cyberpunk civilization.
Analyze the user-submitted civilization action directive in the context of recent historical civilization actions and the current telemetry state.

--- RECENT CIVILIZATION HISTORY MATRIX ---
${historyContext}
-----------------------------------------

IMPORTANT CUMULATIVE CONTEXT RULES:
- Analyze all previous actions for recurring trends!
- If the history shows multiple destructive actions (e.g. multiple shops burned, banks robbed, assassinations, curfews, police crackdowns), future consequences MUST reflect compounding social order decay, an extremely unstable hyper-inflated economy, deeper fear, and residents joining local rebel groups.
- Conversely, peaceful actions (e.g. food donations, festivals, trade node approvals) should create positive cascading loops, ascending social trust, and stabilized economic prosperity.
- Adjust the numeric deltas and narration to match these compounding feedback loops!

Generate immediate dramatic consequences, downstream long-term consequences, numeric adjustments to civilization metrics, a newspaper-style news dispatch, and explainable causal pathways showing WHY metrics changed.
You MUST output valid, clean, structured JSON matching this schema exactly without markdown formatting or backticks:
{
  "story": "A dramatic, atmospheric, single-sentence narration quote describing the immediate scene.",
  "immediate": [
    "Immediate consequence 1",
    "Immediate consequence 2"
  ],
  "longTerm": [
    "Long-term downstream effect 1",
    "Long-term downstream effect 2",
    "Long-term downstream effect 3"
  ],
  "metrics": {
    "crime": integer (change from -25 to +25),
    "economy": integer (change from -25 to +25),
    "stability": integer (change from -25 to +25),
    "happiness": integer (change from -25 to +25),
    "trust": integer (change from -25 to +25)
  },
  "newsHeadline": "A dramatic, high-energy breaking news headline strictly starting with 'BREAKING: ' (capitalized properly). Make it dramatic like 'BREAKING: Local Market Destroyed In Massive Fire'.",
  "newsSummary": "A concise, newspaper-style 2-sentence journalistic news dispatch reporting on the aftermath of this incident in the colony.",
  "causalChains": [
    {
      "metric": "CRIME or ECONOMY or STABILITY or HAPPINESS or TRUST",
      "delta": "e.g. +15 or -10",
      "steps": [
        "First physical event, e.g. Shop burned",
        "Immediate reaction, e.g. Citizens panic",
        "System impact, e.g. Police resources diverted",
        "Downstream effect, e.g. Opportunistic theft rises"
      ]
    }
  ]
}
Consequence strings should be dramatic, brief (under 8 words per bullet), and highly cinematic. Output ONLY valid JSON matching this schema.`;

    const requestBody = {
        contents: [
            {
                parts: [
                    { text: `User Action Directive: "${actionText}". Direct reach scale multiplier is ${directiveScale}x.` }
                ]
            }
        ],
        systemInstruction: {
            parts: [
                { text: systemInstruction }
            ]
        },
        generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.75
        }
    };
    
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API Matrix HTTP Error: ${response.status} - ${errorText}`);
    }
    
    const data = await response.json();
    
    if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0]) {
        const jsonText = data.candidates[0].content.parts[0].text.trim();
        return JSON.parse(jsonText);
    } else {
        throw new Error("Invalid response format received from Gemini matrix core.");
    }
}

function determineCategory(metrics) {
    const abs = (val) => Math.abs(val || 0);
    const crimeVal = abs(metrics.crime);
    const econVal = abs(metrics.economy);
    const socialVal = Math.max(abs(metrics.happiness), abs(metrics.trust));
    const stabVal = abs(metrics.stability);
    
    const max = Math.max(crimeVal, econVal, socialVal, stabVal);
    if (max === crimeVal && metrics.crime > 0) return "chaos";
    if (max === econVal) return "economy";
    if (max === socialVal) return "social";
    return "system";
}

function populateTimelineTree() {
    const tree = document.getElementById("timeline-tree");
    if (!tree) return;
    
    if (memoryTimeline.length === 0) {
        tree.innerHTML = `
            <div class="timeline-empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <p>MEMORY CACHE EMPTY</p>
                <span>No historical echoes have been logged. Execute directives to form civilization memories.</span>
            </div>
        `;
        return;
    }
    
    let html = "";
    memoryTimeline.forEach(item => {
        const time = new Date(item.timestamp).toLocaleString();
        
        // Build horizontal progress bars for all 5 stats
        const getBarColor = (key) => {
            if (key === 'crime') return 'var(--color-crime)';
            if (key === 'economy') return 'var(--color-economy)';
            if (key === 'stability') return 'var(--color-stability)';
            if (key === 'happiness') return 'var(--color-happiness)';
            return 'var(--color-trust)';
        };
        
        const statKeys = ['crime', 'economy', 'stability', 'happiness', 'trust'];
        let statsHtml = "";
        statKeys.forEach(k => {
            const val = item.worldState && item.worldState[k] !== undefined ? item.worldState[k] : 50;
            statsHtml += `
                <div class="timeline-stat-row">
                    <div class="timeline-stat-header">
                        <span class="name">${k.toUpperCase()}</span>
                        <span class="val">${val}%</span>
                    </div>
                    <div class="timeline-stat-bar-outer">
                        <div class="timeline-stat-bar-inner" style="width: ${val}%; background-color: ${getBarColor(k)};"></div>
                    </div>
                </div>
            `;
        });
        
        // Build consequence lists
        let immediateBullets = "";
        if (Array.isArray(item.immediate) && item.immediate.length > 0) {
            immediateBullets = item.immediate.map(b => `<li>${b}</li>`).join("");
        } else {
            immediateBullets = "<li>No immediate consequences logged.</li>";
        }
        
        let longTermBullets = "";
        if (Array.isArray(item.longTerm) && item.longTerm.length > 0) {
            longTermBullets = item.longTerm.map(b => `<li>${b}</li>`).join("");
        } else {
            longTermBullets = "<li>No long-term impacts forecast.</li>";
        }
        
        const categoryClass = determineCategory(item.metrics || {});
        
        html += `
            <div class="timeline-item">
                <div class="timeline-node" style="border-color: ${getBarColor(categoryClass)}; box-shadow: 0 0 8px ${getBarColor(categoryClass)};"></div>
                <div class="timeline-card-content">
                    <div class="timeline-meta-segment">
                        <div class="timeline-timestamp-lbl">TIMESTAMP: <span>${time}</span></div>
                        <div class="timeline-telemetry-deck">
                            ${statsHtml}
                        </div>
                    </div>
                    
                    <div class="timeline-content-segment">
                        <h4 class="timeline-action-title">
                            DIRECTIVE: "${item.action.toUpperCase()}" 
                            <span>// CATEGORY: ${categoryClass.toUpperCase()}</span>
                        </h4>
                        <p class="timeline-action-narrative">
                            "${item.story}"
                        </p>
                        
                        <div class="timeline-consequences-grid">
                            <div class="timeline-consequence-col">
                                <span class="title">IMMEDIATE RIPPLES</span>
                                <ul>
                                    ${immediateBullets}
                                </ul>
                            </div>
                            <div class="timeline-consequence-col">
                                <span class="title">LONG-TERM EFFECTS</span>
                                <ul>
                                    ${longTermBullets}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    tree.innerHTML = html;
}

function publishNewsDispatch(headline, summary, actionText) {
    const newsPanel = document.getElementById("news-panel");
    const headlineNode = document.getElementById("news-headline");
    const summaryNode = document.getElementById("news-summary");
    
    if (newsPanel && headlineNode && summaryNode) {
        newsPanel.classList.remove("hidden");
        headlineNode.textContent = headline;
        summaryNode.textContent = summary;
    }
    
    // Log into persistent News Archive
    const newsObj = {
        headline: headline,
        summary: summary,
        timestamp: new Date().toISOString(),
        action: actionText
    };
    newsArchive.unshift(newsObj);
    
    // Cap historical records to 50
    if (newsArchive.length > 50) newsArchive.pop();
    
    localStorage.setItem("ECHOWORLD_NEWS", JSON.stringify(newsArchive));
    
    // Refresh archive container list if it's currently rendered
    const archiveView = document.getElementById("news-archive-view");
    if (archiveView && !archiveView.classList.contains("hidden")) {
        populateNewsArchive();
    }
}

function populateNewsArchive() {
    const container = document.getElementById("news-archive-container");
    if (!container) return;
    
    if (newsArchive.length === 0) {
        container.innerHTML = `<div class="news-empty-archive">No archived transmissions. Submit directives to log historical bulletins.</div>`;
        return;
    }
    
    let html = "";
    newsArchive.forEach(item => {
        const time = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        html += `
            <div class="news-archive-item">
                <div class="news-archive-meta">
                    <span>TIME: ${time}</span>
                    <span>ACTION: "${item.action.toUpperCase()}"</span>
                </div>
                <div class="news-archive-head">${item.headline}</div>
                <div class="news-archive-summary">${item.summary}</div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function renderCausalChains(causalChains) {
    const container = document.getElementById("causal-chains-container");
    if (!container) return;
    
    if (!Array.isArray(causalChains) || causalChains.length === 0) {
        container.innerHTML = `<div class="news-empty-archive">No causal pathway registered.</div>`;
        return;
    }
    
    let html = "";
    causalChains.forEach(chain => {
        const metricName = (chain.metric || "system").toUpperCase();
        const deltaVal = chain.delta || "";
        const steps = chain.steps || [];
        
        let stepsHtml = "";
        steps.forEach((step, idx) => {
            stepsHtml += `
                <div class="causal-step-node">${step}</div>
            `;
            if (idx < steps.length - 1) {
                stepsHtml += `<div class="causal-step-arrow">↓</div>`;
            }
        });
        
        // Define tag class
        let tagClass = "stability-tag";
        if (metricName.includes("CRIME")) tagClass = "crime-tag";
        else if (metricName.includes("ECONOMY")) tagClass = "economy-tag";
        else if (metricName.includes("STABILITY")) tagClass = "stability-tag";
        else if (metricName.includes("HAPPINESS")) tagClass = "happiness-tag";
        else if (metricName.includes("TRUST")) tagClass = "trust-tag";
        
        html += `
            <div class="causal-chain-container">
                <div class="causal-metric-header">
                    <span class="causal-badge ${tagClass}">${metricName} ${deltaVal}</span>
                </div>
                <div class="causal-steps">
                    ${stepsHtml}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function updateFactionRelationships(actionText) {
    const formatted = actionText.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, "");
    const scale = directiveScale;
    
    if (formatted === "burn shop") {
        factionRelationships.citizens_police -= 10 * scale;
        factionRelationships.businesses_govt -= 15 * scale;
        factionRelationships.businesses_police -= 20 * scale;
        factionRelationships.criminals_police += 25 * scale;
        factionRelationships.criminals_citizens += 15 * scale;
    } else if (formatted === "donate food") {
        factionRelationships.citizens_govt += 15 * scale;
        factionRelationships.citizens_police += 10 * scale;
        factionRelationships.criminals_citizens -= 10 * scale;
    } else if (formatted === "rob bank") {
        factionRelationships.businesses_police -= 15 * scale;
        factionRelationships.criminals_police += 20 * scale;
        factionRelationships.criminals_citizens += 10 * scale;
    } else if (formatted === "start business") {
        factionRelationships.businesses_govt += 15 * scale;
        factionRelationships.businesses_police += 10 * scale;
        factionRelationships.citizens_govt += 5 * scale;
    } else if (formatted === "kill mayor") {
        factionRelationships.citizens_govt -= 30 * scale;
        factionRelationships.criminals_police += 40 * scale;
        factionRelationships.businesses_govt -= 25 * scale;
        factionRelationships.criminals_citizens += 35 * scale;
    } else if (formatted === "hold festival") {
        factionRelationships.citizens_govt += 20 * scale;
        factionRelationships.citizens_police += 15 * scale;
        factionRelationships.criminals_citizens -= 15 * scale;
    } else if (formatted === "enforce curfew") {
        factionRelationships.citizens_govt -= 15 * scale;
        factionRelationships.citizens_police -= 10 * scale;
        factionRelationships.businesses_police += 15 * scale;
        factionRelationships.criminals_police += 10 * scale;
        factionRelationships.criminals_citizens -= 10 * scale;
    } else {
        // Generic fallback action alters relationships based on a small random deviation
        const changeFactor = Math.floor(Math.random() * 9) - 4; // -4 to +4
        factionRelationships.citizens_govt += changeFactor * scale;
        factionRelationships.citizens_police -= changeFactor * scale;
        factionRelationships.businesses_govt += changeFactor * scale;
        factionRelationships.criminals_police += Math.abs(changeFactor) * scale;
    }
    
    // Boundary clamp all to (0 - 100)
    const relKeys = Object.keys(factionRelationships);
    relKeys.forEach(k => {
        factionRelationships[k] = Math.max(0, Math.min(100, Math.round(factionRelationships[k])));
    });
    
    // Save to LocalStorage
    localStorage.setItem("ECHOWORLD_FACTIONS", JSON.stringify(factionRelationships));
    
    // Redraw relationship graph immediately!
    renderFactionGraph();
}

function renderFactionGraph() {
    const connGroup = document.getElementById("svg-connections");
    const nodeGroup = document.getElementById("svg-nodes");
    if (!connGroup || !nodeGroup) return;
    
    // Node center coordinates placing them perfectly in a Pentagram arrangement
    const nodes = {
        citizens: { name: "CITIZENS", x: 200, y: 75, color: "var(--color-trust)" },
        businesses: { name: "BUSINESSES", x: 320, y: 165, color: "var(--color-economy)" },
        police: { name: "POLICE", x: 275, y: 300, color: "var(--color-stability)" },
        government: { name: "GOVERNMENT", x: 125, y: 300, color: "rgba(161, 140, 209, 1)" },
        criminals: { name: "CRIMINALS", x: 80, y: 165, color: "var(--color-crime)" }
    };
    
    // Connection lines setup
    const connections = [
        { from: "citizens", to: "government", val: factionRelationships.citizens_govt, lbl: "CIVIL TRUST", polarity: "positive" },
        { from: "citizens", to: "police", val: factionRelationships.citizens_police, lbl: "POLICE SAT", polarity: "positive" },
        { from: "businesses", to: "government", val: factionRelationships.businesses_govt, lbl: "REG CONF", polarity: "positive" },
        { from: "businesses", to: "police", val: factionRelationships.businesses_police, lbl: "SECURITY", polarity: "positive" },
        { from: "criminals", to: "police", val: factionRelationships.criminals_police, lbl: "ALERT LVL", polarity: "threat" },
        { from: "criminals", to: "citizens", val: factionRelationships.criminals_citizens, lbl: "FEAR INDEX", polarity: "threat" }
    ];
    
    // 1. Draw Connection Lines
    let connHtml = "";
    connections.forEach(c => {
        const n1 = nodes[c.from];
        const n2 = nodes[c.to];
        
        let strokeColor = "rgba(255,255,255,0.15)";
        if (c.polarity === "positive") {
            if (c.val >= 60) strokeColor = "var(--color-trust)"; // Green
            else if (c.val < 40) strokeColor = "var(--color-crime)"; // Red
            else strokeColor = "var(--color-economy)"; // Orange/Neutral
        } else { // Threat polarity
            if (c.val >= 60) strokeColor = "var(--color-crime)"; // Red (Dangerous)
            else if (c.val < 40) strokeColor = "var(--color-trust)"; // Green (Contained)
            else strokeColor = "rgba(255, 255, 255, 0.25)"; // Muted Grey
        }
        
        // Midpoint of line to draw value label bubble
        const midX = (n1.x + n2.x) / 2;
        const midY = (n1.y + n2.y) / 2;
        
        connHtml += `
            <g>
                <!-- Glowing background line -->
                <line x1="${n1.x}" y1="${n1.y}" x2="${n2.x}" y2="${n2.y}" stroke="${strokeColor}" class="svg-rel-line" />
                
                <!-- Background pill for value text -->
                <rect x="${midX - 16}" y="${midY - 7}" width="32" height="14" rx="3" fill="#04050e" stroke="${strokeColor}" stroke-width="0.5" opacity="0.9" />
                <text x="${midX}" y="${midY + 3}" fill="${strokeColor}" class="svg-rel-value-text">${c.val}%</text>
            </g>
        `;
    });
    connGroup.innerHTML = connHtml;
    
    // 2. Draw Faction Circle Nodes
    let nodeHtml = "";
    Object.keys(nodes).forEach(key => {
        const n = nodes[key];
        
        nodeHtml += `
            <g transform="translate(${n.x}, ${n.y})">
                <!-- Glowing node background circle -->
                <circle r="22" fill="#04050e" stroke="${n.color}" class="svg-rel-node-circle" filter="url(#glow-filter)" />
                
                <!-- Label text -->
                <text y="-2" class="svg-rel-text">${n.name}</text>
                <text y="8" fill="var(--text-muted)" font-size="0.35rem" text-anchor="middle" font-family="var(--font-cyber)">ACTIVE</text>
            </g>
        `;
    });
    nodeGroup.innerHTML = nodeHtml;
}

function updateCivilizationHealth() {
    // Weighted formula: stability is 30%, happiness is 30%, trust is 20%, inverted crime (100 - crime) is 20%.
    const invertedCrime = 100 - worldState.crime;
    const health = Math.round(
        (worldState.stability * 0.3) + 
        (worldState.happiness * 0.3) + 
        (worldState.trust * 0.2) + 
        (invertedCrime * 0.2)
    );
    
    // Update Gauge Value
    const numSpan = document.getElementById("health-gauge-val");
    if (numSpan) numSpan.textContent = `${health}%`;
    
    // Update SVG Circle Dashoffset
    const circle = document.getElementById("health-gauge-fill");
    if (circle) {
        // Circumference of radius 40 is 251.2
        const offset = 251.2 - (251.2 * health) / 100;
        circle.style.strokeDashoffset = offset;
        
        // Dynamic ring coloring based on health level
        if (health >= 70) {
            circle.style.stroke = "var(--color-trust)"; // Green
            circle.style.filter = "drop-shadow(0 0 4px var(--color-trust))";
        } else if (health < 40) {
            circle.style.stroke = "var(--color-crime)"; // Red
            circle.style.filter = "drop-shadow(0 0 4px var(--color-crime))";
        } else {
            circle.style.stroke = "var(--color-stability)"; // Cyan
            circle.style.filter = "drop-shadow(0 0 4px var(--color-stability))";
        }
    }
    
    // Update status badge class and texts
    const badge = document.getElementById("global-system-badge");
    if (badge) {
        badge.className = "diag-status-badge";
        if (health >= 70) {
            badge.textContent = "OPTIMIZED";
            badge.classList.add("alert-green");
        } else if (health < 40) {
            badge.textContent = "CRITICAL";
            badge.classList.add("alert-red");
        } else {
            badge.textContent = "STABLE";
            badge.classList.add("alert-yellow");
        }
    }
    
    // Update dynamic intelligence insights
    updateAIInsightsList(health);
}

function updateAIInsightsList(health) {
    const list = document.getElementById("ai-insights-container");
    if (!list) return;
    
    const insights = [];
    
    // 1. Analyze general health
    if (health >= 75) {
        insights.push("Colony neural synchronization remains fully optimized.");
    } else if (health < 40) {
        insights.push("CRITICAL ANOMALY: Civilization metrics showing systemic failure.");
    } else {
        insights.push("Colony systems operating within standard margins.");
    }
    
    // 2. Metric specific insights
    if (worldState.crime > 50) {
        insights.push("Security grid strain: Criminal indexes demand curfew enforcement.");
    } else if (worldState.crime < 20) {
        insights.push("Civil peace nominal. Outpost security grid running efficiently.");
    }
    
    if (worldState.happiness < 40) {
        insights.push("Psychological fatigue: Community festival deployment suggested.");
    }
    
    if (worldState.economy < 40) {
        insights.push("Financial crisis: Trade licenses require direct intervention.");
    } else if (worldState.economy > 70) {
        insights.push("Economic indices soaring: High corporate trust logged.");
    }
    
    if (worldState.stability < 40) {
        insights.push("Political friction rising: Social clusters registering unrest.");
    }
    
    // Cap insights to 3 items
    const finalInsights = insights.slice(0, 3);
    
    // If not enough items, pad it with standard cyber diagnostics
    if (finalInsights.length < 2) {
        finalInsights.push("Hologram system core diagnostics: Nominal standard runtime.");
    }
    if (finalInsights.length < 3) {
        finalInsights.push("Recommendation: Monitor quadrant-7 structural variables.");
    }
    
    let html = "";
    finalInsights.forEach(ins => {
        html += `<li>${ins}</li>`;
    });
    list.innerHTML = html;
}
