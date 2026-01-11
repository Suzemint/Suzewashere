const data = [
    { name: "./videos/vid1.mp4" },
    { name: "./videos/vid2.mp4" },
    { name: "./videos/vid3.mp4" },
    { name: "./videos/vid4.mp4" },
    { name: "./videos/vid5.mp4" },
    { name: "./videos/vid6.mp4" },
    { name: "./videos/vid7.mp4" },
];

const params = {
    rows: 7,
    columns: 7,
    curvature: 5,
    spacing: 10,
    imagewidth: 8,
    imageHeight: 4.5,
    depth: 7.5,
    lookAtRange: 15,
    verticalCurvature: 0.5,
};

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(25, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 40);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0xffffff);
document.body.appendChild(renderer.domElement);

const header = document.querySelector(".header");
const navTrigger = document.querySelector(".nav-trigger-wrapper");

let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
const lookAtTarget = new THREE.Vector3(0, 0, 0);

function createVideoElement(src) {
    const v = document.createElement("video");
    v.src = src; v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = "anonymous";
    v.play().catch(() => {});
    return v;
}

const videoPool = data.map(v => createVideoElement(v.name));

// --- RANDOMIZATION LOGIC ---
function getShuffledIndices() {
    let indices = [];
    const totalSlots = params.rows * params.columns;
    // Fill array with repeated indices of the videoPool
    for (let i = 0; i < totalSlots; i++) {
        indices.push(i % videoPool.length);
    }
    // Fisher-Yates shuffle
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices;
}

function createVideoPlane(row, col, videoIndex) {
    const video = videoPool[videoIndex]; // Use passed index for randomization
    const geometry = new THREE.PlaneGeometry(params.imagewidth, params.imageHeight);
    const videoTexture = new THREE.VideoTexture(video);

    // --- CROP & COVER LOGIC ---
    const updateUVs = () => {
        const videoAspect = video.videoWidth / video.videoHeight;
        const planeAspect = params.imagewidth / params.imageHeight;
        if (videoAspect > planeAspect) {
            videoTexture.repeat.set(planeAspect / videoAspect, 1);
            videoTexture.offset.set((1 - videoTexture.repeat.x) / 2, 0);
        } else {
            videoTexture.repeat.set(1, videoAspect / planeAspect);
            videoTexture.offset.set(0, (1 - videoTexture.repeat.y) / 2);
        }
    };
    if (video.readyState >= 1) updateUVs(); else video.addEventListener('loadedmetadata', updateUVs);

    const mat = new THREE.MeshBasicMaterial({ map: videoTexture });
    const plane = new THREE.Mesh(geometry, mat);
    
    // Position Calculations
    let x = (col - params.columns / 2) * params.spacing;
    let y = (row - params.rows / 2) * params.spacing;
    let z = (x * x) / (params.depth * params.curvature);
    plane.position.set(x, y, z);
    plane.rotation.set((y / ((params.rows * params.spacing) / 2)) * params.verticalCurvature, Math.atan(-2 * (1 / (params.depth * params.curvature)) * x), 0);
    
    plane.userData = { base: { x, y }, factor: Math.random() * 0.5 + 0.5 };
    return plane;
}

let videos = [];
function init() {
    const shuffledMap = getShuffledIndices();
    let indexCounter = 0;

    for (let r = 0; r < params.rows; r++) {
        for (let c = 0; c < params.columns; c++) {
            const videoIndex = shuffledMap[indexCounter];
            const p = createVideoPlane(r, c, videoIndex);
            videos.push(p);
            scene.add(p);
            indexCounter++;
        }
    }
}

document.addEventListener("mousemove", (e) => {
    mouseX = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
    mouseY = (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
});

if (navTrigger) {
    navTrigger.addEventListener("mouseenter", () => { header.style.opacity = "0"; });
    navTrigger.addEventListener("mouseleave", () => {
        header.style.opacity = "1";
        mouseX = 0; mouseY = 0; // Reset tilt when leaving the box
    });
}

window.addEventListener('load', () => {
    // For Concept 1
    const overlay = document.querySelector('.intro-overlay');
    if(overlay) overlay.classList.add('loaded');

    // For Concept 2
    const blur = document.getElementById('blurIntro');
    if(blur) {
        blur.style.opacity = '0';
        setTimeout(() => blur.remove(), 1500);
    }
});

// If using Concept 2, you can fake a loading percentage
let progress = 0;
const interval = setInterval(() => {
    progress += Math.floor(Math.random() * 10) + 1;
    if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
    }
    const el = document.getElementById('loadPercent');
    if(el) el.innerText = progress;
}, 100);

function animate() {
    requestAnimationFrame(animate);
    targetX += (mouseX - targetX) * 0.05;
    targetY += (mouseY - targetY) * 0.05;

    if (header) {
        header.style.transform = `translate(-50%, -50%) rotateX(${-targetY * 20}deg) rotateY(${targetX * 20}deg)`;
    }

    videos.forEach(v => {
        v.position.x = v.userData.base.x + (targetX * v.userData.factor * 4);
        v.position.y = v.userData.base.y + (targetY * v.userData.factor * 4);
    });

    lookAtTarget.set(targetX * 10, -targetY * 10, 0);
    camera.lookAt(lookAtTarget);
    renderer.render(scene, camera);
}

init();
animate();