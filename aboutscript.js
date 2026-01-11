document.addEventListener("DOMContentLoaded", () => {
    gsap.registerPlugin(ScrollTrigger, SplitText);

    // 1. Initialize Lenis Smooth Scroll
    const lenis = new Lenis();
    let scrollVelocity = 0;

    lenis.on("scroll", (e) => {
        scrollVelocity = Math.abs(e.velocity) * 0.1;
        ScrollTrigger.update();
    });

    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    // 2. Setup Text Splitting
    const textBlocks = gsap.utils.toArray(".copy-block p");
    const splitInstances = textBlocks.map((block) =>
        new SplitText(block, { type: "words" })
    );

    // Initial state: Block 1 is visible (0), Blocks 2 & 3 are hidden below (100)
    gsap.set(splitInstances[1].words, { yPercent: 100 });
    gsap.set(splitInstances[2].words, { yPercent: 100 });

    const overlapCount = 3;

    const getWordProgress = (phaseProgress, wordIndex, totalWords) => {
        const totalLength = 1 + overlapCount / totalWords;
        const scale = 1 / totalLength;
        const startTime = (wordIndex / totalWords) * scale;
        const endTime = startTime + (overlapCount / totalWords) * scale;
        const duration = endTime - startTime;

        if (phaseProgress <= startTime) return 0;
        if (phaseProgress >= endTime) return 1;
        return (phaseProgress - startTime) / duration;
    };

    const animateBlock = (outBlock, inBlock, phaseProgress) => {
        // Current block moves UP and OUT
        outBlock.words.forEach((word, i) => {
            const progress = getWordProgress(phaseProgress, i, outBlock.words.length);
            gsap.set(word, { yPercent: -progress * 100 });
        });

        // Next block moves UP and IN
        inBlock.words.forEach((word, i) => {
            const progress = getWordProgress(phaseProgress, i, inBlock.words.length);
            gsap.set(word, { yPercent: 100 - (progress * 100) });
        });
    };

    // 3. Marquee Infinite Loop Logic
    const marqueeTrack = document.querySelector(".marquee-track");
    const items = gsap.utils.toArray(".marquee-item");
    
    // Duplicate items for seamless looping
    items.forEach((item) => {
        const clone = item.cloneNode(true);
        marqueeTrack.appendChild(clone);
    });

    let marqueePosition = 0;
    gsap.ticker.add(() => {
        const baseSpeed = 0.4; // Speed when not scrolling
        const currentSpeed = baseSpeed + scrollVelocity;
        
        marqueePosition -= currentSpeed;

        const trackWidth = marqueeTrack.scrollWidth / 2;
        if (Math.abs(marqueePosition) >= trackWidth) {
            marqueePosition = 0;
        }

        gsap.set(marqueeTrack, { x: marqueePosition });
        
        // Decay the scroll velocity boost
        scrollVelocity *= 0.92;
    });

    // 4. Main Scroll Animation
    ScrollTrigger.create({
        trigger: ".container",
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
            const progress = self.progress;

            // Update top progress bar
            gsap.set(".scroll-indicator", { "--progress": progress });

            if (progress <= 0.5) {
                // Section 1 to 2
                const phase1 = progress / 0.5;
                animateBlock(splitInstances[0], splitInstances[1], phase1);
                gsap.set(splitInstances[2].words, { yPercent: 100 });
            } else {
                // Section 2 to 3
                const phase2 = (progress - 0.5) / 0.5;
                gsap.set(splitInstances[0].words, { yPercent: -100 });
                animateBlock(splitInstances[1], splitInstances[2], phase2);
            }
        },
    });
});