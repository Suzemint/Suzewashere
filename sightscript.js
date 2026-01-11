import collection from "./collection.js";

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

document.addEventListener("DOMContentLoaded", () => {
    gsap.registerPlugin(SplitText);
    
    // Disable GSAP lag smoothing for precise timing
    gsap.ticker.lagSmoothing(false);

    const gallery = document.querySelector(".gallery");
    const galleryContainer = document.querySelector(".gallery-container");
    const titleContainer = document.querySelector(".title-container"); 
    const body = document.body; // Reference the body for fade

    const cards = [];
    const transformState = [];

    let currentTitle = null;
    let isPreviewActive = false;
    let isTransitioning = false;
    // REMOVED: isIntroActive = true; 

    const config = {
        imageCount: 25,
        radius: 275,
        sensitivity: 500,
        effectFalloff: 250,
        cardMoveAmount: 50,
        lerpFactor: 0.15,
        isMobile: window.innerWidth < 1000,
        // Adjusted vertical shift factor to lower the zoomed preview
        previewVerticalShift: 0.95, 
    };


    const parallaxState = {
        targetX: 0,
        targetY: 0,
        targetZ: 0,
        currentX: 0,
        currentY: 0,
        currentZ: 0,
    };

    // --- CARD CREATION LOOP ---
    for (let i = 0; i < config.imageCount; i++) {
        const angle = (i / config.imageCount) * Math.PI * 2;
        const x = config.radius * Math.cos(angle);
        const y = config.radius * Math.sin(angle);
        
        const cardIndex = i % collection.length; 

        const card = document.createElement("div");
        card.className = "card";
        card.dataset.index = i;
        card.dataset.title = collection[cardIndex].title;

        const img = document.createElement("img");
        
        img.src = collection[cardIndex].img;
        img.alt = collection[cardIndex].title; 
        
        card.appendChild(img);


        // Initial GSAP SET: Cards start in their final wheel position
        gsap.set(card, {
            x,
            y,
            rotation: (angle * 180) / Math.PI + 90, 
            transformPerspective: 800,
            transformOrigin: "center center",
            force3D: true, 
        });
        
        // Ensure body starts visible if not using intro animation fade
        gsap.set(body, { opacity: 1 });


        gallery.appendChild(card);
        cards.push(card);
        transformState.push({
            currentRotation: 0,
            targetRotation: 0,
            currentX: 0,
            targetX: 0,
            currentY: 0,
            targetY: 0,
            currentScale: 1,
            targetScale: 1,
            angle,
        });
    }
    // --- END CARD CREATION LOOP ---

    // REMOVED: The entire introAnimation() function.
    // ...

    function togglePreview(index) {
        // REMOVED: if (isIntroActive) return; 

        isPreviewActive = true;
        isTransitioning = true;

        const angle = transformState[index].angle;
        const targetPosition = (Math.PI * 3) / 2;
        let rotationRadians = targetPosition - angle;

        if (rotationRadians > Math.PI) rotationRadians -= Math.PI * 2;
        else if (rotationRadians < -Math.PI) rotationRadians += Math.PI * 2;

        transformState.forEach((state) => {
            state.currentRotation = state.targetRotation = 0;
            state.currentScale = state.targetScale = 1;
            state.currentX = state.targetX = state.currentY = state.targetY = 0;
        });

        // Increased zoom scale
        const zoomScale = 5.0; 
        
        // Calculate yShift using the larger zoomScale and adjusted factor
        const yShift = config.radius * zoomScale * config.previewVerticalShift; 
        
        gsap.to(gallery, {
            onStart: () => {
                cards.forEach((card, i) => {
                    gsap.to(card, {
                        x: config.radius * Math.cos(transformState[i].angle),
                        y: config.radius * Math.sin(transformState[i].angle),
                        rotationY: 0,
                        scale: 1,
                        duration: 1.25,
                        ease: "power4.out",
                    });
                });
            },
            scale: zoomScale,
            y: yShift,
            x: 0,                       
            rotation: (rotationRadians * 180) / Math.PI,
            duration: 2,
            ease: "power4.inOut",
            onComplete: () => (isTransitioning = false),
        });

        gsap.to(parallaxState, {
            currentX: 0,
            currentY: 0,
            currentZ: 0,
            duration: 0.5,
            ease: "power2.out" ,
            onUpdate: () => {
                gsap.set(galleryContainer, {
                    rotateX: parallaxState.currentX,
                    rotateY: parallaxState.currentY,
                    rotateZ: parallaxState.currentZ,
                    transformOrigin: "center center",
                });
            },
        });

        const titleText = cards[index].dataset.title;
        const p = document.createElement("p");
        p.textContent = titleText;
        titleContainer.appendChild(p);
        currentTitle = p;

        const TitleSplitText = new SplitText(p, {
            type: "words",
            wordsClass: "word",
        });
        const words = TitleSplitText.words;

        gsap.set(words, {y: "125%" });
        gsap.to(words, {
            y: "0%",
            duration: 0.75,
            delay: 1.25,
            stagger: 0.1,
            ease: "power4.out",
        });
    }

    function resetGallery() {
        if (isTransitioning /* REMOVED: || isIntroActive */) return; 

        isTransitioning = true;

        if (currentTitle) {
            const words = currentTitle.querySelectorAll(".word");
            gsap.to(words, {
                y: "-125%",
                duration: 0.75,
                delay: 0.5,
                stagger: 0.1,
                ease: "power4.out",
                onComplete: () => {
                    currentTitle.remove();
                    currentTitle = null;
                },
            });
        }

        const viewportWidth = window.innerWidth;
        let galleryScale = 1;

        if (viewportWidth < 768) {
            galleryScale = 0.6;
        } else if (viewportWidth < 1200) {
            galleryScale = 0.8;
        }


        gsap.to(gallery, {
            scale: galleryScale,
            y: 0,
            x: 0,
            rotation: 0,
            duration: 2.5,
            ease: "power4.inOut",
            onComplete: () => {
                isPreviewActive = isTransitioning = false;
                Object.assign(parallaxState, {
                    targetX: 0,
                    targetY: 0,
                    targetZ: 0,
                    currentX: 0,
                    currentY: 0,
                    currentZ: 0,
                });
            },
        });


    }

    function handleResize() {
        const viewportWidth = window.innerWidth;
        config.isMobile = viewportWidth < 1000;

        let galleryScale = 1;

        if (viewportWidth < 760) {
            galleryScale = 0.6;
        } else if (viewportWidth < 1200) {
            galleryScale = 0.8;
        }

        gsap.set(gallery, {
            scale: galleryScale,
        });

        if (!isPreviewActive /* REMOVED: && !isIntroActive */) { 
            parallaxState.targetX = 0;
            parallaxState.targetY = 0;
            parallaxState.targetZ = 0;
            parallaxState.currentX = 0;
            parallaxState.currentY = 0;
            parallaxState.currentZ = 0;

            transformState.forEach((state) => {
                state.targetRotation = 0;
                state.currentRotation = 0;
                state.targetScale = 1;
                state.currentScale = 1;
                state.targetX = 0;
                state.currentX = 0;
                state.targetY = 0;
                state.currentY = 0;
            });
        }

    }

    window.addEventListener("resize", handleResize);
    handleResize();
    
    // FINAL FIX: Manual Hit-Testing on the document level (Removed intro lock)
    document.addEventListener("click", (e) => {
        // REMOVED: if (isIntroActive) return; 

        // 1. Check for Gallery Reset (Click anywhere else when active)
        if (isPreviewActive && !isTransitioning) {
            if (!e.target.closest('.card') && !e.target.closest('.title-container')) {
                 resetGallery();
            }
            return; 
        }
        
        // 2. Manual 3D Hit-Testing (When gallery is not active)
        if (!isPreviewActive && !isTransitioning) {
            let clickedIndex = -1;
            
            for (let i = 0; i < cards.length; i++) {
                const card = cards[i];
                const rect = card.getBoundingClientRect();

                if (e.clientX >= rect.left && 
                    e.clientX <= rect.right && 
                    e.clientY >= rect.top && 
                    e.clientY <= rect.bottom) {
                    
                    clickedIndex = parseInt(card.dataset.index);
                    break; 
                }
            }
            
            if (clickedIndex !== -1) {
                togglePreview(clickedIndex);
                e.stopPropagation();
            }
        }
    });

    document.addEventListener("mousemove", (e) => {
        if (isPreviewActive || isTransitioning || config.isMobile /* REMOVED: || isIntroActive */) return; 

        const centerX = window.innerWidth /2;
        const centerY = window.innerHeight / 2;
        const percentX = (e.clientX - centerX) / centerX;
        const percentY = (e.clientY - centerY) / centerY;

        parallaxState.targetY = percentX * 15;
        parallaxState.targetX = -percentY *15;
        parallaxState.targetZ = (percentX + percentY) * 5;

        cards.forEach((card, index) => {
            const rect = card.getBoundingClientRect();
            const dx = e.clientX - (rect.left + rect.width / 2);
            const dy = e.clientY - (rect.top + rect.height / 2);
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < config.sensitivity && !config.isMobile) {
                const flipFactor = Math.max(0, 1 - distance / config.effectFalloff);
                const angle = transformState[index].angle;
                const moveAmount = config.cardMoveAmount * flipFactor;

                transformState[index].targetRotation = 180 * flipFactor;
                transformState[index].targetScale = 1 + 0.3 * flipFactor;
                transformState[index].targetX = moveAmount * Math.cos(angle);
                transformState[index].targetY = moveAmount * Math.sin(angle);
            } else {
                transformState[index].targetRotation = 0;
                transformState[index].targetScale = 1;
                transformState[index].targetX = 0;
                transformState[index].targetY = 0;
            }
        });
    });

    function animate() {
        if (!isPreviewActive && !isTransitioning /* REMOVED: && !isIntroActive */) { 
            parallaxState.currentX += 
                (parallaxState.targetX - parallaxState.currentX) * config.lerpFactor;
            parallaxState.currentY +=
                (parallaxState.targetY - parallaxState.currentY) * config.lerpFactor;
            parallaxState.currentZ +=
                (parallaxState.targetZ - parallaxState.currentZ) * config.lerpFactor;


            gsap.set(galleryContainer, {
                rotateX: parallaxState.currentX,
                rotateY: parallaxState.currentY,
                rotationZ: parallaxState.currentZ,
            });

            cards.forEach((card, index) => {
                const state = transformState[index];
    
                state.currentRotation += 
                    (state.targetRotation - state.currentRotation) * config.lerpFactor;
                state.currentScale += 
                    (state.targetScale - state.currentScale) * config.lerpFactor;
                state.currentX += 
                    (state.targetX - state.currentX) * config.lerpFactor;
                state.currentY += 
                    (state.targetY - state.currentY) * config.lerpFactor;

                

                const angle = state.angle;
                const x = config.radius * Math.cos(angle);
                const y = config.radius * Math.sin(angle);

                gsap.set(card, {
                    x: x + state.currentX,
                    y: y + state.currentY,
                    rotationY: state.currentRotation,
                    scale: state.currentScale,
                    rotation: (angle * 180) / Math.PI + 90,
                    transformPerspective: 1000,
                });
            });
        }
        requestAnimationFrame(animate);
    }

    // REPLACED introAnimation() CALL with animate()
    animate(); 
});