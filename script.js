document.addEventListener('DOMContentLoaded', () => {
    // 1. System Default & Dynamic Dark Mode
    const darkModeToggle = document.getElementById('darkModeToggle');
    const mobileDarkModeToggle = document.getElementById('mobileDarkModeToggle');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)');
    const savedTheme = localStorage.getItem('portfolio_theme');

    function applyTheme(isDark) {
        document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';

        if (isDark) {
            document.body.classList.add('dark-mode');
            if (darkModeToggle) darkModeToggle.innerHTML = '<i class="fas fa-sun"></i>';
            if (mobileDarkModeToggle) mobileDarkModeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        } else {
            document.body.classList.remove('dark-mode');
            if (darkModeToggle) darkModeToggle.innerHTML = '<i class="fas fa-moon"></i>';
            if (mobileDarkModeToggle) mobileDarkModeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        }
    }

    // Follow saved preference if explicitly chosen, otherwise strictly adhere to system default
    if (savedTheme) {
        applyTheme(savedTheme === 'dark');
    } else {
        applyTheme(systemPrefersDark.matches);
    }

    // Listen for OS system theme changes in real-time
    systemPrefersDark.addEventListener('change', (e) => {
        if (!localStorage.getItem('portfolio_theme')) {
            applyTheme(e.matches);
        }
    });

    function toggleTheme() {
        const isCurrentlyDark = document.body.classList.contains('dark-mode');
        const newThemeIsDark = !isCurrentlyDark;
        applyTheme(newThemeIsDark);
        localStorage.setItem('portfolio_theme', newThemeIsDark ? 'dark' : 'light');
    }

    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', toggleTheme);
    }
    if (mobileDarkModeToggle) {
        mobileDarkModeToggle.addEventListener('click', toggleTheme);
    }

    // 2. Mobile Navigation Drawer Toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileNavMenu = document.getElementById('mobileNavMenu');

    if (mobileMenuBtn && mobileNavMenu) {
        mobileMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = mobileNavMenu.classList.toggle('is-open');
            mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            mobileMenuBtn.innerHTML = isOpen ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
        });

        // Close mobile drawer when any link inside it is clicked
        mobileNavMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                mobileNavMenu.classList.remove('is-open');
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
                mobileMenuBtn.innerHTML = '<i class="fas fa-bars"></i>';
            });
        });

        // Close mobile menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!mobileNavMenu.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                if (mobileNavMenu.classList.contains('is-open')) {
                    mobileNavMenu.classList.remove('is-open');
                    mobileMenuBtn.setAttribute('aria-expanded', 'false');
                    mobileMenuBtn.innerHTML = '<i class="fas fa-bars"></i>';
                }
            }
        });
    }

    // 3. Smooth reveal for sections
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const sectionObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.section').forEach(section => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(25px)';
        section.style.transition = 'opacity 0.7s ease, transform 0.7s ease';
        sectionObserver.observe(section);
    });

    // 4. Multi-Simulation Hero Engine:
    //    (a) Dispersed Barabási–Albert Preferential Attachment + Reverse Pruning
    //    (b) 2D Ising Model (Metropolis–Hastings with Auto-Sweeping T around T_c ≈ 2.269)
    //    (c) Vicsek Active-Matter Swarm (O(N) Spatial Hash Flocking with Auto-Sweeping Noise η)
    //    Supports swipe gestures, pill/arrow switcher, keyboard arrows, and live floating plot
    const canvas = document.getElementById('networkCanvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        const heroSection = canvas.parentElement;
        const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const TWO_PI = Math.PI * 2;
        const SIM_ORDER = ['vicsek', 'ba', 'ising', 'life'];
        const T_CRITICAL = 2 / Math.log(1 + Math.SQRT2); // ≈ 2.269185

        // UI Elements
        const simPills = Array.from(document.querySelectorAll('.sim-pill'));
        const simPrevBtn = document.getElementById('simPrevBtn');
        const simNextBtn = document.getElementById('simNextBtn');
        const plotWidget = document.getElementById('degreePlotWidget');
        const plotCanvas = document.getElementById('degreePlotCanvas');
        const plotCtx = plotCanvas ? plotCanvas.getContext('2d') : null;
        const plotTitle = document.getElementById('degreePlotTitle');
        const phaseDot = document.getElementById('degreePhaseDot');
        const phaseLabel = document.getElementById('degreePhaseLabel');
        const scaleToggleBtn = document.getElementById('degreeScaleToggle');
        const autoSweepBtn = document.getElementById('simAutoBtn');
        const closeBtn = document.getElementById('degreeCloseBtn');
        const paramRow = document.getElementById('simParamRow');
        const paramLabel = document.getElementById('simParamLabel');
        const paramSlider = document.getElementById('simParamSlider');
        const paramValue = document.getElementById('simParamValue');
        const paramRow2 = document.getElementById('simParamRow2');
        const paramLabel2 = document.getElementById('simParamLabel2');
        const paramSlider2 = document.getElementById('simParamSlider2');
        const paramValue2 = document.getElementById('simParamValue2');
        const perfBtn = document.getElementById('simPerfBtn');
        const plotStatsEl = document.getElementById('degreePlotStats');

        // Shared viewport & loop state
        let activeSim = 'vicsek';
        let width = 0;
        let height = 0;
        let pixelRatio = 1;
        let animationFrameId = null;
        let lastFrameTime = 0;
        let isCanvasVisible = false;
        let isPageVisible = !document.hidden;
        let canvasRect = null;
        let rectDirty = true;
        let resizeTimeout = null;
        let plotResizeTimeout = null;
        let dprMediaQuery = null;
        let plotDirty = true;
        let simSwitchTimeout = null;

        // Low-power / old-CPU heuristic + runtime FPS watchdog
        const hasLowEndHints = Boolean(
            (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
            (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
            (navigator.connection && navigator.connection.saveData)
        );
        let lowPowerPaused = hasLowEndHints;
        let userForcedMotion = false;
        let perfWarmupFrames = 0;
        let perfSlowStreak = 0;
        let perfEmaMs = 16.67;

        function updatePerfUI() {
            if (!perfBtn) return;
            perfBtn.classList.toggle('is-visible', lowPowerPaused && !reducedMotionQuery.matches);
        }

        if (perfBtn) {
            perfBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                lowPowerPaused = false;
                userForcedMotion = true;
                perfWarmupFrames = 0;
                perfSlowStreak = 0;
                perfEmaMs = 16.67;
                updatePerfUI();
                startAnimation();
            });
        }

        const mouse = { x: null, y: null, active: false };

        function updateCanvasRect() {
            if (rectDirty || !canvasRect) {
                canvasRect = canvas.getBoundingClientRect();
                rectDirty = false;
            }
        }

        heroSection.addEventListener('mousemove', (event) => {
            if (!isCanvasVisible || !isPageVisible) return;
            updateCanvasRect();
            mouse.x = event.clientX - canvasRect.left;
            mouse.y = event.clientY - canvasRect.top;
            mouse.active = true;
        }, { passive: true });

        heroSection.addEventListener('mouseleave', () => {
            mouse.active = false;
            mouse.x = null;
            mouse.y = null;
        }, { passive: true });

        // Interactive hero click: BA adds a node; Game of Life paints live cells
        let lifeDrawing = false;
        heroSection.addEventListener('pointerdown', (event) => {
            if (activeSim !== 'life') return;
            if (event.target.closest('.degree-plot-widget, .sim-switcher, .sim-perf-btn, a, button, input, label')) return;
            lifeDrawing = true;
            updateCanvasRect();
            lifePaintAt(event.clientX - canvasRect.left, event.clientY - canvasRect.top);
        });
        heroSection.addEventListener('pointermove', (event) => {
            if (!lifeDrawing || activeSim !== 'life') return;
            updateCanvasRect();
            lifePaintAt(event.clientX - canvasRect.left, event.clientY - canvasRect.top);
        });
        window.addEventListener('pointerup', () => { lifeDrawing = false; });

        heroSection.addEventListener('click', (event) => {
            if (activeSim !== 'ba') return;
            if (event.target.closest('.degree-plot-widget, .sim-switcher, .sim-perf-btn, a, button, input, label, .avatar-glass-frame')) return;
            updateCanvasRect();
            const x = event.clientX - canvasRect.left;
            const y = event.clientY - canvasRect.top;
            if (x >= 12 && x <= width - 12 && y >= 12 && y <= height - 12) {
                baAddInteractiveNode(x, y);
            }
        });

        window.addEventListener('scroll', () => {
            if (isCanvasVisible) rectDirty = true;
        }, { passive: true });

        // =========================================================================
        //  MODE 1: Fixed-Node Preferential Attachment (BA-style) + Reverse Pruning
        //          - Pre-places all nodes with Poisson-like left-corner bias
        //          - Gradually attaches edges via Π(k) ∝ k + 1, then prunes back
        //          - Curved quadratic arcs + node-off-edge clearance reduce overlap
        //          - Click empty hero space to add a node right at the cursor
        // =========================================================================
        const BA_M = 2;
        const BA_SEED_MIN_EDGES = 6;
        const BA_GROW_INTERVAL = 135;
        const BA_GROW_EDGES_PER_STEP = 2;
        const BA_PRUNE_INTERVAL = 115;
        const BA_PRUNE_PER_STEP = 3;
        const BA_HOLD_FULL = 1900;
        const BA_HOLD_SPARSE = 1000;
        const BA_MOUSE_RADIUS = 165;
        const BA_MOUSE_RADIUS_SQ = BA_MOUSE_RADIUS * BA_MOUSE_RADIUS;

        let baMaxNodes = 96;
        let baNodes = [];
        let baEdges = [];
        let baRipples = [];
        let baNextId = 1;
        let baPhase = 'grow';
        let baTimer = 0;
        let baLogLog = false;
        const baBuckets = [[], [], []]; // stores [x1, y1, cx, cy, x2, y2]

        function baComputeMaxNodes() {
            return Math.min(Math.max(Math.floor((width * height) / 9600), 68), 124);
        }

        function baCornerAnchor() {
            const isNarrow = width < 640;
            return {
                x: width * (isNarrow ? 0.24 : 0.20),
                y: height * (isNarrow ? 0.21 : 0.34)
            };
        }

        function baCreateNode(x, y, startAlpha = 1) {
            return {
                id: baNextId++,
                x,
                y,
                vx: (Math.random() - 0.5) * 0.25,
                vy: (Math.random() - 0.5) * 0.25,
                deg: 0,
                alpha: startAlpha,
                removing: false,
                phase: Math.random() * TWO_PI
            };
        }

        function baEdgeExists(a, b) {
            for (let i = 0; i < baEdges.length; i++) {
                const e = baEdges[i];
                if (!e.removing && ((e.a === a && e.b === b) || (e.a === b && e.b === a))) return true;
            }
            return false;
        }

        function baAddEdge(a, b, startAlpha = 0) {
            if (!a || !b || a === b || baEdgeExists(a, b)) return null;
            const edge = { a, b, alpha: startAlpha, removing: false };
            baEdges.push(edge);
            a.deg++;
            b.deg++;
            return edge;
        }

        function baActiveNodes() {
            const out = [];
            for (let i = 0; i < baNodes.length; i++) {
                if (!baNodes[i].removing) out.push(baNodes[i]);
            }
            return out;
        }

        function baActiveEdgeCount() {
            let c = 0;
            for (let i = 0; i < baEdges.length; i++) {
                if (!baEdges[i].removing) c++;
            }
            return c;
        }

        function baTargetEdgeCount() {
            return Math.round(baActiveNodes().length * 1.48);
        }

        function baPickNodePosition(existing, minDist) {
            const anchor = baCornerAnchor();
            const minDistSq = minDist * minDist;
            const margin = 28;
            let bestX = margin + Math.random() * Math.max(width - margin * 2, 10);
            let bestY = margin + Math.random() * Math.max(height - margin * 2, 10);
            let bestClear = -1;

            for (let attempt = 0; attempt < 22; attempt++) {
                let cx, cy;
                if (Math.random() < 0.56) {
                    const angle = Math.random() * TWO_PI;
                    const rScale = Math.pow(Math.random(), 0.72);
                    const spreadX = Math.max(width * 0.34, 150);
                    const spreadY = Math.max(height * 0.44, 130);
                    cx = Math.min(Math.max(anchor.x + Math.cos(angle) * spreadX * rScale, margin), Math.max(width - margin, margin));
                    cy = Math.min(Math.max(anchor.y + Math.sin(angle) * spreadY * rScale, margin), Math.max(height - margin, margin));
                } else {
                    cx = margin + Math.random() * Math.max(width - margin * 2, 10);
                    cy = margin + Math.random() * Math.max(height - margin * 2, 10);
                }

                let minFoundSq = Infinity;
                for (let j = 0; j < existing.length; j++) {
                    const dx = cx - existing[j].x;
                    const dy = cy - existing[j].y;
                    const dSq = dx * dx + dy * dy;
                    if (dSq < minFoundSq) minFoundSq = dSq;
                }
                if (minFoundSq >= minDistSq) return { x: cx, y: cy };
                if (minFoundSq > bestClear) { bestClear = minFoundSq; bestX = cx; bestY = cy; }
            }
            return { x: bestX, y: bestY };
        }

        // Pre-place ALL nodes cleanly spaced across the hero (biased toward left corner)
        function baInitSeed(instant = false) {
            baNodes = [];
            baEdges = [];
            baRipples = [];
            baNextId = 1;
            const targetCount = baMaxNodes;
            const minDist = Math.min(Math.max(Math.sqrt((width * height) / Math.max(targetCount, 1)) * 0.62, 34), 68);

            for (let i = 0; i < targetCount; i++) {
                const pos = baPickNodePosition(baNodes, minDist);
                baNodes.push(baCreateNode(pos.x, pos.y, 1));
            }

            // Connect a tiny initial seed backbone near the left corner so PA hubs start emerging
            const anchor = baCornerAnchor();
            const byDist = baNodes.slice().sort((p, q) => {
                const dp = (p.x - anchor.x) ** 2 + (p.y - anchor.y) ** 2;
                const dq = (q.x - anchor.x) ** 2 + (q.y - anchor.y) ** 2;
                return dp - dq;
            });
            for (let i = 0; i < Math.min(4, byDist.length - 1); i++) {
                baAddEdge(byDist[i], byDist[i + 1], instant ? 1 : 0.7);
            }
            if (byDist.length >= 4) baAddEdge(byDist[0], byDist[3], instant ? 1 : 0.7);

            baPhase = 'grow';
            baTimer = 0;
            plotDirty = true;
            updateWidgetChrome();
        }

        function baEnsureSeed() {
            const active = baActiveNodes();
            if (active.length < 4) {
                baInitSeed(false);
                return;
            }
            if (baActiveEdgeCount() < 3) {
                const anchor = baCornerAnchor();
                active.sort((p, q) =>
                    ((p.x - anchor.x) ** 2 + (p.y - anchor.y) ** 2) -
                    ((q.x - anchor.x) ** 2 + (q.y - anchor.y) ** 2)
                );
                for (let i = 0; i < Math.min(3, active.length - 1); i++) {
                    baAddEdge(active[i], active[i + 1], 0);
                }
            }
            plotDirty = true;
        }

        // Preferential attachment edge addition between ALREADY-PRESENT nodes: Π(i) ∝ k_i + 1
        function baPickWeightedNode(list, excludeSet, maxDistFactor = Infinity) {
            let total = 0;
            for (let i = 0; i < list.length; i++) {
                const n = list[i];
                if (excludeSet.has(n.id)) continue;
                total += (n.deg + 1);
            }
            if (total <= 0) return null;
            let r = Math.random() * total;
            for (let i = 0; i < list.length; i++) {
                const n = list[i];
                if (excludeSet.has(n.id)) continue;
                r -= (n.deg + 1);
                if (r <= 0 && maxDistFactor >= Infinity) return n;
                if (r <= 0) return n;
            }
            for (let i = list.length - 1; i >= 0; i--) {
                if (!excludeSet.has(list[i].id)) return list[i];
            }
            return null;
        }

        function baGrowStep(instant = false) {
            const active = baActiveNodes();
            if (active.length < 2) {
                baInitSeed(instant);
                return false;
            }

            // Pick source node favoring lower-degree unconnected nodes (so isolated dots join the network)
            // then connect it to a target chosen by preferential attachment Π(j) ∝ k_j + 1
            for (let attempt = 0; attempt < 10; attempt++) {
                let src;
                if (attempt < 5 && Math.random() < 0.55) {
                    const zeros = [];
                    for (let i = 0; i < active.length; i++) if (active[i].deg === 0) zeros.push(active[i]);
                    src = zeros.length > 0
                        ? zeros[(Math.random() * zeros.length) | 0]
                        : active[(Math.random() * active.length) | 0];
                } else {
                    src = baPickWeightedNode(active, new Set());
                }
                if (!src) continue;

                const exclude = new Set([src.id]);
                const dst = baPickWeightedNode(active, exclude);
                if (!dst || baEdgeExists(src, dst)) continue;

                baAddEdge(src, dst, instant ? 1 : 0);
                plotDirty = true;
                return true;
            }
            return false;
        }

        // Interactive: click anywhere in empty hero space to add a node right there + attach m=2 PA edges
        function baAddInteractiveNode(x, y) {
            const active = baActiveNodes();
            const newNode = baCreateNode(x, y, 1);
            baNodes.push(newNode);
            baRipples.push({ x, y, r: 4, alpha: 0.85 });

            const exclude = new Set([newNode.id]);
            const m = Math.min(BA_M, active.length);
            for (let k = 0; k < m; k++) {
                const target = baPickWeightedNode(active, exclude);
                if (target) {
                    exclude.add(target.id);
                    baAddEdge(newNode, target, 0.25);
                }
            }
            plotDirty = true;
            baRender();
            renderObservablePlot(true);
        }

        function baPruneStep() {
            const activeEdges = [];
            let totalWeight = 0;
            for (let i = 0; i < baEdges.length; i++) {
                const e = baEdges[i];
                if (e.removing) continue;
                activeEdges.push(e);
                totalWeight += Math.max(e.a.deg + e.b.deg, 1);
            }
            if (activeEdges.length <= BA_SEED_MIN_EDGES) return false;

            let pick = null;
            let r = Math.random() * totalWeight;
            for (let i = 0; i < activeEdges.length; i++) {
                r -= Math.max(activeEdges[i].a.deg + activeEdges[i].b.deg, 1);
                if (r <= 0) { pick = activeEdges[i]; break; }
            }
            if (!pick) pick = activeEdges[activeEdges.length - 1];

            pick.removing = true;
            pick.a.deg = Math.max(0, pick.a.deg - 1);
            pick.b.deg = Math.max(0, pick.b.deg - 1);
            plotDirty = true;
            return true;
        }

        function baStep(elapsedMs, dt, timeSec) {
            baTimer += elapsedMs;
            if (baPhase === 'grow') {
                if (baTimer >= BA_GROW_INTERVAL) {
                    baTimer -= BA_GROW_INTERVAL;
                    const targetEdges = baTargetEdgeCount();
                    if (baActiveEdgeCount() >= targetEdges) {
                        baPhase = 'hold-full'; baTimer = 0; updateWidgetChrome();
                    } else {
                        for (let s = 0; s < BA_GROW_EDGES_PER_STEP; s++) {
                            if (baActiveEdgeCount() >= targetEdges) break;
                            baGrowStep(false);
                        }
                    }
                }
            } else if (baPhase === 'hold-full') {
                if (baTimer >= BA_HOLD_FULL) {
                    baPhase = 'prune'; baTimer = 0; updateWidgetChrome();
                }
            } else if (baPhase === 'prune') {
                if (baTimer >= BA_PRUNE_INTERVAL) {
                    baTimer -= BA_PRUNE_INTERVAL;
                    let pruned = false;
                    for (let i = 0; i < BA_PRUNE_PER_STEP; i++) {
                        if (baPruneStep()) pruned = true;
                        else break;
                    }
                    if (!pruned || baActiveEdgeCount() <= BA_SEED_MIN_EDGES) {
                        baPhase = 'hold-sparse'; baTimer = 0; updateWidgetChrome();
                    }
                }
            } else if (baTimer >= BA_HOLD_SPARSE) {
                baEnsureSeed();
                baPhase = 'grow'; baTimer = 0; updateWidgetChrome();
            }

            // Animate click ripples
            for (let i = baRipples.length - 1; i >= 0; i--) {
                baRipples[i].r += 1.9 * dt;
                baRipples[i].alpha -= 0.032 * dt;
                if (baRipples[i].alpha <= 0) baRipples.splice(i, 1);
            }

            baStepPhysics(dt, timeSec);
        }

        function baStepPhysics(dt, timeSec) {
            const len = baNodes.length;
            const anchor = baCornerAnchor();
            const repDist = Math.min(Math.max(Math.min(width, height) * 0.3, 170), 270);
            const repDistSq = repDist * repDist;
            const idealLen = Math.min(Math.max(Math.min(width, height) * 0.21, 115), 185);
            const margin = 24;

            for (let i = 0; i < len; i++) {
                const a = baNodes[i];
                // Gentle pull toward the left-corner anchor (stronger for hubs so they visibly frame the corner)
                const hubPull = 0.000055 + 0.000022 * Math.min(a.deg, 10);
                a.vx += (anchor.x - a.x) * hubPull * dt;
                a.vy += (anchor.y - a.y) * hubPull * dt;
                a.vx += Math.cos(timeSec * 0.5 + a.phase) * 0.01 * dt;
                a.vy += Math.sin(timeSec * 0.44 + a.phase * 1.25) * 0.01 * dt;

                for (let j = i + 1; j < len; j++) {
                    const b = baNodes[j];
                    const dx = b.x - a.x;
                    if (dx > repDist || dx < -repDist) continue;
                    const dy = b.y - a.y;
                    if (dy > repDist || dy < -repDist) continue;
                    const distSq = dx * dx + dy * dy;
                    if (distSq > 0.1 && distSq < repDistSq) {
                        const dist = Math.sqrt(distSq);
                        const hubScale = 1 + 0.12 * Math.min(a.deg + b.deg, 14);
                        const push = ((repDist - dist) / repDist) * 0.22 * hubScale * dt;
                        const fx = (dx / dist) * push;
                        const fy = (dy / dist) * push;
                        a.vx -= fx; a.vy -= fy;
                        b.vx += fx; b.vy += fy;
                    }
                }
            }

            for (let i = 0; i < baEdges.length; i++) {
                const e = baEdges[i];
                if (e.removing) continue;
                const ax = e.a.x, ay = e.a.y;
                const dx = e.b.x - ax;
                const dy = e.b.y - ay;
                const distSq = dx * dx + dy * dy;
                if (distSq < 0.01) continue;
                const dist = Math.sqrt(distSq);
                // Very mild spring so pre-placed nodes settle gently without collapsing on top of each other
                const pull = (dist - idealLen) * 0.00032 * dt;
                const fx = (dx / dist) * pull;
                const fy = (dy / dist) * pull;
                e.a.vx += fx; e.a.vy += fy;
                e.b.vx -= fx; e.b.vy -= fy;

                // Keep unconnected nodes clear of the middle of an edge segment
                const mx = (ax + e.b.x) * 0.5;
                const my = (ay + e.b.y) * 0.5;
                const invLenSq = 1 / distSq;
                for (let k = 0; k < len; k++) {
                    const n = baNodes[k];
                    if (n === e.a || n === e.b) continue;
                    const mdx = n.x - mx;
                    const mdy = n.y - my;
                    if (Math.abs(mdx) > dist * 0.55 + 22 || Math.abs(mdy) > dist * 0.55 + 22) continue;
                    const t = Math.max(0.12, Math.min(0.88, ((n.x - ax) * dx + (n.y - ay) * dy) * invLenSq));
                    const px = ax + dx * t;
                    const py = ay + dy * t;
                    const ndx = n.x - px;
                    const ndy = n.y - py;
                    const ndSq = ndx * ndx + ndy * ndy;
                    if (ndSq > 0.5 && ndSq < 34 * 34) {
                        const nd = Math.sqrt(ndSq);
                        const push = ((34 - nd) / 34) * 0.2 * dt;
                        n.vx += (ndx / nd) * push;
                        n.vy += (ndy / nd) * push;
                    }
                }
            }

            if (mouse.active) {
                for (let i = 0; i < len; i++) {
                    const n = baNodes[i];
                    const dx = mouse.x - n.x;
                    const dy = mouse.y - n.y;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < BA_MOUSE_RADIUS_SQ && distSq > 0.1) {
                        const dist = Math.sqrt(distSq);
                        const push = ((BA_MOUSE_RADIUS - dist) / BA_MOUSE_RADIUS) * 0.55 * dt;
                        n.vx -= (dx / dist) * push;
                        n.vy -= (dy / dist) * push;
                    }
                }
            }

            const damping = Math.pow(0.9, dt);
            for (let i = baNodes.length - 1; i >= 0; i--) {
                const n = baNodes[i];
                n.vx *= damping; n.vy *= damping;
                n.x += n.vx * dt; n.y += n.vy * dt;
                if (n.x < margin) { n.x = margin; n.vx = Math.abs(n.vx) * 0.45; }
                else if (n.x > width - margin) { n.x = width - margin; n.vx = -Math.abs(n.vx) * 0.45; }
                if (n.y < margin) { n.y = margin; n.vy = Math.abs(n.vy) * 0.45; }
                else if (n.y > height - margin) { n.y = height - margin; n.vy = -Math.abs(n.vy) * 0.45; }

                if (n.removing) {
                    n.alpha -= 0.045 * dt;
                    if (n.alpha <= 0) baNodes.splice(i, 1);
                } else if (n.alpha < 1) {
                    n.alpha = Math.min(1, n.alpha + 0.055 * dt);
                }
            }

            for (let i = baEdges.length - 1; i >= 0; i--) {
                const e = baEdges[i];
                if (e.removing) {
                    e.alpha -= 0.055 * dt;
                    if (e.alpha <= 0) baEdges.splice(i, 1);
                } else if (e.alpha < 1) {
                    e.alpha = Math.min(1, e.alpha + 0.06 * dt);
                }
            }
        }

        function baRender() {
            ctx.clearRect(0, 0, width, height);
            const isDark = document.body.classList.contains('dark-mode');
            const isPruning = baPhase === 'prune';
            const edgeRgb = isDark ? '147, 197, 253' : '37, 99, 235';
            const pruneRgb = isDark ? '251, 191, 36' : '217, 119, 6';

            baBuckets[0].length = 0;
            baBuckets[1].length = 0;
            baBuckets[2].length = 0;

            for (let i = 0; i < baEdges.length; i++) {
                const e = baEdges[i];
                const visAlpha = e.alpha * Math.min(e.a.alpha, e.b.alpha);
                if (visAlpha <= 0.02) continue;

                const maxDeg = e.a.deg > e.b.deg ? e.a.deg : e.b.deg;
                if (e.removing || visAlpha < 0.55) baBuckets[0].push(e.a.x, e.a.y, e.b.x, e.b.y);
                else if (maxDeg >= 5) baBuckets[2].push(e.a.x, e.a.y, e.b.x, e.b.y);
                else baBuckets[1].push(e.a.x, e.a.y, e.b.x, e.b.y);
            }

            const styles = [
                { lw: 0.85, color: isPruning ? `rgba(${pruneRgb}, 0.24)` : `rgba(${edgeRgb}, 0.11)` },
                { lw: 1, color: `rgba(${edgeRgb}, ${isDark ? 0.2 : 0.16})` },
                { lw: 1.2, color: `rgba(${edgeRgb}, ${isDark ? 0.3 : 0.25})` }
            ];
            for (let b = 0; b < 3; b++) {
                const coords = baBuckets[b];
                if (coords.length === 0) continue;
                ctx.lineWidth = styles[b].lw;
                ctx.strokeStyle = styles[b].color;
                ctx.beginPath();
                for (let i = 0; i < coords.length; i += 4) {
                    ctx.moveTo(coords[i], coords[i + 1]);
                    ctx.lineTo(coords[i + 2], coords[i + 3]);
                }
                ctx.stroke();
            }

            // Click-to-add ripple feedback
            for (let i = 0; i < baRipples.length; i++) {
                const rp = baRipples[i];
                ctx.strokeStyle = `rgba(${edgeRgb}, ${(rp.alpha * 0.55).toFixed(3)})`;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(rp.x, rp.y, rp.r, 0, TWO_PI);
                ctx.stroke();
            }

            ctx.fillStyle = isDark ? 'rgba(96, 165, 250, 0.18)' : 'rgba(37, 99, 235, 0.13)';
            ctx.beginPath();
            for (let i = 0; i < baNodes.length; i++) {
                const n = baNodes[i];
                if (n.deg < 4 || n.alpha < 0.2) continue;
                const r = Math.min(2.1 + Math.sqrt(n.deg) * 1.15, 7.6) + 5.2;
                ctx.moveTo(n.x + r, n.y);
                ctx.arc(n.x, n.y, r, 0, TWO_PI);
            }
            ctx.fill();

            ctx.fillStyle = isDark ? 'rgba(147, 197, 253, 0.85)' : 'rgba(37, 99, 235, 0.74)';
            ctx.beginPath();
            for (let i = 0; i < baNodes.length; i++) {
                const n = baNodes[i];
                if (n.alpha <= 0.05) continue;
                const r = Math.min(1.9 + Math.sqrt(n.deg) * 1.1, 7.4) * (0.65 + 0.35 * n.alpha);
                ctx.moveTo(n.x + r, n.y);
                ctx.arc(n.x, n.y, r, 0, TWO_PI);
            }
            ctx.fill();
        }

        function baDegreeStats() {
            const counts = new Map();
            let activeNodes = 0, degreeSum = 0, kMax = 0;
            for (let i = 0; i < baNodes.length; i++) {
                const n = baNodes[i];
                if (n.removing) continue;
                activeNodes++;
                const k = n.deg;
                degreeSum += k;
                if (k > kMax) kMax = k;
                counts.set(k, (counts.get(k) || 0) + 1);
            }
            return { counts, activeNodes, activeEdges: Math.round(degreeSum / 2), kAvg: activeNodes ? degreeSum / activeNodes : 0, kMax };
        }

        // =========================================================================
        //  MODE 2: 2D Ising & Edwards–Anderson (EA) ±J Spin Glass (Periodic BCs)
        // =========================================================================
        let isingCols = 0;
        let isingRows = 0;
        let isingSpins = null;      // Int8Array (+1 / -1)
        let isingRefSpins = null;   // Frozen snapshot for EA overlap q(t) = (1/N) Σ s_i(t) s_i(0)
        let isingBondURight = null; // Quenched uniform [0,1) threshold per horizontal bond
        let isingBondUDown = null;  // Quenched uniform [0,1) threshold per vertical bond
        let isingJRight = null;     // Coupling (+1 if u < p else -1)
        let isingJDown = null;      // Coupling (+1 if u < p else -1)
        let isingP = 1.0;           // Fraction of ferromagnetic bonds P(J = +1)
        let isingModel = 'ising';   // 'ising' (p=1) | 'ea' (p<1, default 0.5)
        let isingMagSum = 0;
        let isingOverlapSum = 0;
        let isingEnergySum = 0;
        let isingT = 2.27;
        let isingAutoSweep = true;
        let isingSweepTime = 0;
        let isingExp4 = Math.exp(-4 / isingT);
        let isingExp8 = Math.exp(-8 / isingT);
        let isingHistory = [];      // rolling |m| (Ising) or |q| (EA)
        let isingPlotTimer = 0;
        const isingOffscreen = document.createElement('canvas');
        const isingOffCtx = isingOffscreen.getContext('2d');
        let isingImgData = null;

        function isingSetTemp(t) {
            const minT = isingModel === 'ea' ? 0.4 : 1.3;
            const maxT = isingModel === 'ea' ? 3.0 : 3.6;
            isingT = Math.min(Math.max(t, minT), maxT);
            isingExp4 = Math.exp(-4 / isingT);
            isingExp8 = Math.exp(-8 / isingT);
        }

        function isingApplyBondFraction(p) {
            isingP = Math.min(Math.max(p, 0), 1);
            if (!isingBondURight || !isingBondUDown || !isingJRight || !isingJDown) return;
            const len = isingBondURight.length;
            for (let i = 0; i < len; i++) {
                isingJRight[i] = isingBondURight[i] < isingP ? 1 : -1;
                isingJDown[i] = isingBondUDown[i] < isingP ? 1 : -1;
            }
            isingModel = isingP >= 0.999 ? 'ising' : 'ea';
            isingComputeEnergy();
            isingCaptureReference();
            plotDirty = true;
        }

        function isingCaptureReference() {
            if (!isingSpins) return;
            isingRefSpins = new Int8Array(isingSpins);
            isingOverlapSum = isingSpins.length; // q(0) = 1.0
        }

        function isingComputeEnergy() {
            let energy = 0;
            const cols = isingCols;
            const rows = isingRows;
            const isEA = isingModel === 'ea';
            for (let r = 0; r < rows; r++) {
                const rDown = (r + 1) % rows;
                const rowOff = r * cols;
                const downOff = rDown * cols;
                for (let c = 0; c < cols; c++) {
                    const idx = rowOff + c;
                    const cRight = (c + 1) % cols;
                    const s = isingSpins[idx];
                    const jR = isEA ? isingJRight[idx] : 1;
                    const jD = isEA ? isingJDown[idx] : 1;
                    energy -= s * (jR * isingSpins[rowOff + cRight] + jD * isingSpins[downOff + c]);
                }
            }
            isingEnergySum = energy;
        }

        function isingInit(keepModel = true) {
            if (!keepModel) { isingModel = 'ising'; isingP = 1.0; }
            const cellPx = Math.max(Math.round(Math.sqrt((width * height) / 4800)), 14);
            isingCols = Math.max(24, Math.floor(width / cellPx));
            isingRows = Math.max(16, Math.floor(height / cellPx));
            const total = isingCols * isingRows;
            isingSpins = new Int8Array(total);
            isingBondURight = new Float32Array(total);
            isingBondUDown = new Float32Array(total);
            isingJRight = new Int8Array(total);
            isingJDown = new Int8Array(total);
            isingMagSum = 0;

            for (let i = 0; i < total; i++) {
                const s = Math.random() < 0.5 ? 1 : -1;
                isingSpins[i] = s;
                isingMagSum += s;
                const uR = Math.random();
                const uD = Math.random();
                isingBondURight[i] = uR;
                isingBondUDown[i] = uD;
                isingJRight[i] = uR < isingP ? 1 : -1;
                isingJDown[i] = uD < isingP ? 1 : -1;
            }

            isingComputeEnergy();
            isingOffscreen.width = isingCols;
            isingOffscreen.height = isingRows;
            isingImgData = isingOffCtx.createImageData(isingCols, isingRows);
            isingHistory = [];
            isingSweepTime = 0;
            isingSetTemp(isingModel === 'ea' ? 1.15 : 2.27);

            // Warm-up sweeps so ferromagnetic domains or glassy patches appear right away
            for (let w = 0; w < 14; w++) isingSweep(Math.round(total * 0.4));
            isingCaptureReference();
            const initVal = isingModel === 'ea'
                ? Math.abs(isingOverlapSum) / total
                : Math.abs(isingMagSum) / total;
            isingHistory.push(initVal);
            plotDirty = true;
        }

        function isingToggleModel() {
            const toEA = isingModel === 'ising';
            isingP = toEA ? 0.5 : 1.0;
            isingModel = toEA ? 'ea' : 'ising';
            if (isingBondURight) {
                isingApplyBondFraction(isingP);
                isingHistory = [];
                isingSetTemp(toEA ? 1.15 : 2.27);
                for (let w = 0; w < 10; w++) isingSweep(Math.round(isingCols * isingRows * 0.35));
                isingCaptureReference();
                isingHistory.push(toEA ? 1.0 : Math.abs(isingMagSum) / (isingCols * isingRows));
            } else {
                isingInit(true);
            }
            updateWidgetChrome();
            isingRender();
            renderObservablePlot(true);
        }

        function isingSweep(attempts) {
            const cols = isingCols;
            const rows = isingRows;
            const total = cols * rows;
            const spins = isingSpins;
            const ref = isingRefSpins;
            const jR = isingJRight;
            const jD = isingJDown;
            const isEA = isingModel === 'ea';
            const mActive = mouse.active && width > 0 && height > 0;
            const mc = mActive ? Math.floor((mouse.x / width) * cols) : -999;
            const mr = mActive ? Math.floor((mouse.y / height) * rows) : -999;

            for (let step = 0; step < attempts; step++) {
                const idx = (Math.random() * total) | 0;
                const r = (idx / cols) | 0;
                const c = idx - r * cols;
                const s = spins[idx];

                const rUp = (r - 1 + rows) % rows;
                const rDown = (r + 1) % rows;
                const cLeft = (c - 1 + cols) % cols;
                const cRight = (c + 1) % cols;

                const idxUp = rUp * cols + c;
                const idxDown = rDown * cols + c;
                const idxLeft = r * cols + cLeft;
                const idxRight = r * cols + cRight;

                let localField;
                if (isEA) {
                    localField = jD[idxUp] * spins[idxUp]
                        + jD[idx] * spins[idxDown]
                        + jR[idxLeft] * spins[idxLeft]
                        + jR[idx] * spins[idxRight];
                } else {
                    localField = spins[idxUp] + spins[idxDown] + spins[idxLeft] + spins[idxRight];
                }
                let dE = 2 * s * localField;

                // Subtle local magnetic field around cursor aligns spins near the pointer
                if (mActive) {
                    const dr = r - mr;
                    const dc = c - mc;
                    if (dr * dr + dc * dc <= 16) {
                        dE += 2 * s * 0.85;
                    }
                }

                let accept = false;
                if (dE <= 0) accept = true;
                else if (dE === 4) accept = Math.random() < isingExp4;
                else if (dE === 8) accept = Math.random() < isingExp8;
                else accept = Math.random() < Math.exp(-dE / isingT);

                if (accept) {
                    spins[idx] = -s;
                    isingMagSum -= 2 * s;
                    isingEnergySum += 2 * s * localField;
                    if (ref) isingOverlapSum -= 2 * s * ref[idx];
                }
            }
        }

        function isingStep(elapsedMs) {
            if (!isingSpins) isingInit(true);
            if (isingAutoSweep) {
                isingSweepTime += elapsedMs * 0.00028;
                // Smooth oscillation tailored to each model
                const nextT = isingModel === 'ea'
                    ? 1.45 + Math.sin(isingSweepTime) * 0.98
                    : 2.32 + Math.sin(isingSweepTime) * 0.88;
                isingSetTemp(nextT);
                if (activeSim === 'ising' && paramSlider && document.activeElement !== paramSlider) {
                    paramSlider.value = isingT.toFixed(2);
                    if (paramValue) paramValue.textContent = isingT.toFixed(2);
                }
            }

            const total = isingCols * isingRows;
            isingSweep(Math.round(total * 0.45));

            isingPlotTimer += elapsedMs;
            if (isingPlotTimer >= 120) {
                isingPlotTimer = 0;
                const val = isingModel === 'ea'
                    ? Math.abs(isingOverlapSum) / total
                    : Math.abs(isingMagSum) / total;
                isingHistory.push(val);
                if (isingHistory.length > 72) isingHistory.shift();
                plotDirty = true;
                updateWidgetChrome();
            }
        }

        function isingRender() {
            if (!isingSpins || !isingImgData) return;
            const isDark = document.body.classList.contains('dark-mode');
            const isEA = isingModel === 'ea';
            const data = isingImgData.data;
            const spins = isingSpins;
            const len = spins.length;

            // Ising uses crisp royal-blue palette; EA Spin Glass adds a subtle violet-indigo tint
            const upR = isEA ? (isDark ? 129 : 99) : (isDark ? 96 : 37);
            const upG = isEA ? (isDark ? 140 : 102) : (isDark ? 165 : 99);
            const upB = isEA ? (isDark ? 248 : 241) : (isDark ? 250 : 235);
            const upA = isDark ? 84 : 66;

            const dnR = isEA ? (isDark ? 15 : 224) : (isDark ? 15 : 226);
            const dnG = isEA ? (isDark ? 23 : 231) : (isDark ? 23 : 232);
            const dnB = isEA ? (isDark ? 42 : 255) : (isDark ? 42 : 240);
            const dnA = isDark ? 24 : 36;

            for (let i = 0; i < len; i++) {
                const o = i * 4;
                if (spins[i] === 1) {
                    data[o] = upR; data[o + 1] = upG; data[o + 2] = upB; data[o + 3] = upA;
                } else {
                    data[o] = dnR; data[o + 1] = dnG; data[o + 2] = dnB; data[o + 3] = dnA;
                }
            }
            isingOffCtx.putImageData(isingImgData, 0, 0);

            ctx.clearRect(0, 0, width, height);
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(isingOffscreen, 0, 0, width, height);
            ctx.restore();
        }

        // =========================================================================
        //  MODE 3: Active Matter Suite (Vicsek / Boids / Active Brownian Particles)
        //          O(N) Spatial Hash + Profile Picture Attractor Strength Knob (α)
        // =========================================================================
        const VICSEK_RADIUS = 62;
        const VICSEK_RADIUS_SQ = VICSEK_RADIUS * VICSEK_RADIUS;
        const VICSEK_SPEED = 1.45;
        const VICSEK_BUCKETS = 4;
        const ACTIVE_MODES = ['vicsek', 'boids', 'abp'];
        const ACTIVE_LABELS = { vicsek: 'Vicsek', boids: 'Boids', abp: 'Active Gas' };

        let activeMode = 'boids'; // 'vicsek' | 'boids' | 'abp'
        let vicsekAgents = [];
        let vicsekEta = 0.24; // noise / rotational diffusion in [0, 1]
        let vicsekAutoSweep = true;
        let vicsekAttractorStrength = 0.42; // 0 = off, 1 = strong orbital pull toward avatar
        let avatarBeacon = null;
        let vicsekSweepTime = 0;
        let vicsekPhi = 0;
        let vicsekHistory = [];
        let vicsekPlotTimer = 0;
        let vicsekGridCols = 1;
        let vicsekGridRows = 1;
        let vicsekGrid = [];
        const vicsekBuckets = Array.from({ length: VICSEK_BUCKETS }, () => []);
        const avatarFrameEl = document.querySelector('.avatar-glass-frame');

        function updateAvatarBeacon() {
            if (!avatarFrameEl) { avatarBeacon = null; return; }
            updateCanvasRect();
            const aRect = avatarFrameEl.getBoundingClientRect();
            if (aRect.width === 0 || aRect.height === 0) { avatarBeacon = null; return; }
            avatarBeacon = {
                x: aRect.left - canvasRect.left + aRect.width * 0.5,
                y: aRect.top - canvasRect.top + aRect.height * 0.5,
                r: aRect.width * 0.5
            };
        }

        function vicsekInit() {
            const target = Math.min(Math.max(Math.floor((width * height) / 4800), 120), 230);
            vicsekAgents = [];
            for (let i = 0; i < target; i++) {
                vicsekAgents.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    angle: Math.random() * TWO_PI,
                    nextAngle: 0
                });
            }
            vicsekGridCols = Math.max(1, Math.ceil(width / VICSEK_RADIUS));
            vicsekGridRows = Math.max(1, Math.ceil(height / VICSEK_RADIUS));
            vicsekGrid = Array.from({ length: vicsekGridCols * vicsekGridRows }, () => []);
            vicsekHistory = [];
            vicsekComputeOrder();
            vicsekHistory.push(vicsekPhi);
            plotDirty = true;
        }

        function vicsekCycleMode() {
            const idx = ACTIVE_MODES.indexOf(activeMode);
            activeMode = ACTIVE_MODES[(idx + 1) % ACTIVE_MODES.length];
            vicsekHistory = [];
            vicsekComputeOrder();
            vicsekHistory.push(vicsekPhi);
            plotDirty = true;
            updateWidgetChrome();
            vicsekRender();
            renderObservablePlot(true);
        }

        function vicsekComputeOrder() {
            const n = vicsekAgents.length;
            if (n === 0) { vicsekPhi = 0; return; }
            let sx = 0, sy = 0;
            for (let i = 0; i < n; i++) {
                sx += Math.cos(vicsekAgents[i].angle);
                sy += Math.sin(vicsekAgents[i].angle);
            }
            vicsekPhi = Math.hypot(sx, sy) / n;
        }

        function vicsekStep(elapsedMs, dt) {
            if (vicsekAgents.length === 0) vicsekInit();
            if (rectDirty || !avatarBeacon) updateAvatarBeacon();

            if (vicsekAutoSweep) {
                vicsekSweepTime += elapsedMs * 0.00024;
                vicsekEta = 0.39 - Math.cos(vicsekSweepTime) * 0.29;
                if (activeSim === 'vicsek' && paramSlider && document.activeElement !== paramSlider) {
                    paramSlider.value = vicsekEta.toFixed(2);
                    if (paramValue) paramValue.textContent = vicsekEta.toFixed(2);
                }
            }

            const cols = vicsekGridCols;
            const rows = vicsekGridRows;
            const totalCells = cols * rows;
            for (let c = 0; c < totalCells; c++) vicsekGrid[c].length = 0;

            const n = vicsekAgents.length;
            for (let i = 0; i < n; i++) {
                const a = vicsekAgents[i];
                const gc = Math.min(cols - 1, Math.max(0, (a.x / VICSEK_RADIUS) | 0));
                const gr = Math.min(rows - 1, Math.max(0, (a.y / VICSEK_RADIUS) | 0));
                vicsekGrid[gr * cols + gc].push(i);
            }

            const halfW = width * 0.5;
            const halfH = height * 0.5;
            const noiseAmp = vicsekEta * Math.PI * 0.9;
            const isBoids = activeMode === 'boids';
            const isABP = activeMode === 'abp';
            const attrScale = vicsekAttractorStrength;
            let globalSin = 0, globalCos = 0;

            for (let i = 0; i < n; i++) {
                const a = vicsekAgents[i];
                const gc = Math.min(cols - 1, Math.max(0, (a.x / VICSEK_RADIUS) | 0));
                const gr = Math.min(rows - 1, Math.max(0, (a.y / VICSEK_RADIUS) | 0));

                let sumSin = 0, sumCos = 0;
                let cohX = 0, cohY = 0;
                let sepX = 0, sepY = 0;
                let neighbors = 0;

                for (let dr = -1; dr <= 1; dr++) {
                    const nr = (gr + dr + rows) % rows;
                    const rowOff = nr * cols;
                    for (let dc = -1; dc <= 1; dc++) {
                        const nc = (gc + dc + cols) % cols;
                        const cell = vicsekGrid[rowOff + nc];
                        for (let k = 0; k < cell.length; k++) {
                            const b = vicsekAgents[cell[k]];
                            let dx = b.x - a.x;
                            let dy = b.y - a.y;
                            if (dx > halfW) dx -= width;
                            else if (dx < -halfW) dx += width;
                            if (dy > halfH) dy -= height;
                            else if (dy < -halfH) dy += height;
                            const dSq = dx * dx + dy * dy;
                            if (dSq <= VICSEK_RADIUS_SQ) {
                                sumCos += Math.cos(b.angle);
                                sumSin += Math.sin(b.angle);
                                if (b !== a) {
                                    neighbors++;
                                    if (isBoids) {
                                        cohX += dx;
                                        cohY += dy;
                                        if (dSq > 0.5 && dSq < 30 * 30) {
                                            const inv = 1 / Math.sqrt(dSq);
                                            sepX -= dx * inv * (1 - Math.sqrt(dSq) / 30);
                                            sepY -= dy * inv * (1 - Math.sqrt(dSq) / 30);
                                        }
                                    } else if (isABP && dSq > 0.5 && dSq < 28 * 28) {
                                        // Soft repulsive collision (Active Brownian Particles)
                                        const d = Math.sqrt(dSq);
                                        const push = (1 - d / 28);
                                        sepX -= (dx / d) * push;
                                        sepY -= (dy / d) * push;
                                    }
                                }
                            }
                        }
                    }
                }

                let targetAngle = a.angle;
                if (isABP) {
                    // Pure rotational diffusion + soft pairwise steric repulsion (no alignment rule!)
                    const dNoise = (Math.random() * 2 - 1) * (0.14 + vicsekEta * 0.65) * Math.sqrt(dt);
                    targetAngle = a.angle + dNoise;
                    if (sepX !== 0 || sepY !== 0) {
                        const repAngle = Math.atan2(sepY, sepX);
                        const diff = Math.atan2(Math.sin(repAngle - targetAngle), Math.cos(repAngle - targetAngle));
                        targetAngle += diff * 0.42;
                    }
                } else if (isBoids) {
                    // Reynolds Boids: Alignment + Cohesion + Separation
                    const alignX = Math.cos(Math.atan2(sumSin, sumCos));
                    const alignY = Math.sin(Math.atan2(sumSin, sumCos));
                    let steerX = alignX * 1.05;
                    let steerY = alignY * 1.05;
                    if (neighbors > 0) {
                        const cLen = Math.hypot(cohX, cohY);
                        if (cLen > 1) {
                            steerX += (cohX / cLen) * 0.65;
                            steerY += (cohY / cLen) * 0.65;
                        }
                    }
                    steerX += sepX * 1.55;
                    steerY += sepY * 1.55;
                    targetAngle = Math.atan2(steerY, steerX) + (Math.random() * 2 - 1) * noiseAmp * 0.6;
                } else {
                    // Classic Vicsek alignment rule
                    targetAngle = Math.atan2(sumSin, sumCos) + (Math.random() * 2 - 1) * noiseAmp;
                }

                // Profile picture orbital attractor scaled by manual strength α ∈ [0, 1]
                if (attrScale > 0.005 && avatarBeacon) {
                    const adx = avatarBeacon.x - a.x;
                    const ady = avatarBeacon.y - a.y;
                    const dist = Math.hypot(adx, ady);
                    const orbitR = avatarBeacon.r + 36;
                    const maxPullR = Math.max(width, height) * 0.62;
                    if (dist > 1 && dist < maxPullR) {
                        const radialAngle = Math.atan2(ady, adx);
                        // Choose CW or CCW based on each agent's own angular momentum around the portrait
                        const spinSign = Math.sin(a.angle - radialAngle) >= 0 ? 1 : -1;
                        let desiredAngle;
                        let blend;
                        if (dist < avatarBeacon.r + 16) {
                            desiredAngle = radialAngle + Math.PI;
                            blend = 0.55 * Math.max(attrScale, 0.45);
                        } else if (dist < orbitR + 48) {
                            const tangentAngle = radialAngle + spinSign * Math.PI * 0.5;
                            const radialCorrection = (dist - orbitR) * 0.012;
                            desiredAngle = tangentAngle - spinSign * radialCorrection;
                            blend = 0.48 * attrScale;
                        } else {
                            desiredAngle = radialAngle + spinSign * 0.22;
                            blend = (0.18 * (1 - dist / maxPullR) + 0.05) * attrScale;
                        }
                        const diff = Math.atan2(Math.sin(desiredAngle - targetAngle), Math.cos(desiredAngle - targetAngle));
                        targetAngle += diff * Math.min(blend, 0.72);
                    }
                }

                // Gentle cursor parting / steering
                if (mouse.active) {
                    const dx = a.x - mouse.x;
                    const dy = a.y - mouse.y;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < 130 * 130 && distSq > 1) {
                        const awayAngle = Math.atan2(dy, dx);
                        const blend = (1 - Math.sqrt(distSq) / 130) * 0.35;
                        const diff = Math.atan2(Math.sin(awayAngle - targetAngle), Math.cos(awayAngle - targetAngle));
                        targetAngle += diff * blend;
                    }
                }

                const dTheta = Math.atan2(Math.sin(targetAngle - a.angle), Math.cos(targetAngle - a.angle));
                a.nextAngle = a.angle + dTheta * Math.min((isABP ? 0.36 : 0.24) * dt, 0.75);
            }

            const stepLen = (isABP ? 1.25 : isBoids ? 1.6 : VICSEK_SPEED) * dt;
            for (let i = 0; i < n; i++) {
                const a = vicsekAgents[i];
                a.angle = a.nextAngle;
                const ca = Math.cos(a.angle);
                const sa = Math.sin(a.angle);
                a.x += ca * stepLen;
                a.y += sa * stepLen;
                if (a.x < 0) a.x += width;
                else if (a.x >= width) a.x -= width;
                if (a.y < 0) a.y += height;
                else if (a.y >= height) a.y -= height;
                globalCos += ca;
                globalSin += sa;
            }

            vicsekPhi = Math.hypot(globalCos, globalSin) / Math.max(n, 1);

            vicsekPlotTimer += elapsedMs;
            if (vicsekPlotTimer >= 120) {
                vicsekPlotTimer = 0;
                vicsekHistory.push(vicsekPhi);
                if (vicsekHistory.length > 72) vicsekHistory.shift();
                plotDirty = true;
                updateWidgetChrome();
            }
        }

        function vicsekRender() {
            ctx.clearRect(0, 0, width, height);
            const isDark = document.body.classList.contains('dark-mode');

            // Subtle pulsing orbital beacon around the profile picture proportional to α
            if (vicsekAttractorStrength > 0.01 && avatarBeacon) {
                const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0022);
                const ringR = avatarBeacon.r + 32 + pulse * 10;
                const opBase = (isDark ? 0.24 : 0.19) * Math.min(vicsekAttractorStrength * 1.4, 1);
                ctx.save();
                ctx.strokeStyle = isDark
                    ? `rgba(96, 165, 250, ${(opBase + pulse * 0.06 * vicsekAttractorStrength).toFixed(3)})`
                    : `rgba(37, 99, 235, ${(opBase + pulse * 0.05 * vicsekAttractorStrength).toFixed(3)})`;
                ctx.lineWidth = 1.25;
                ctx.setLineDash([5, 6]);
                ctx.beginPath();
                ctx.arc(avatarBeacon.x, avatarBeacon.y, ringR, 0, TWO_PI);
                ctx.stroke();
                ctx.restore();
            }

            for (let b = 0; b < VICSEK_BUCKETS; b++) vicsekBuckets[b].length = 0;
            for (let i = 0; i < vicsekAgents.length; i++) {
                const a = vicsekAgents[i];
                const normAngle = ((a.angle % TWO_PI) + TWO_PI) % TWO_PI;
                const bIdx = Math.min(VICSEK_BUCKETS - 1, Math.floor((normAngle / TWO_PI) * VICSEK_BUCKETS));
                vicsekBuckets[bIdx].push(a);
            }

            const palette = isDark
                ? ['rgba(96, 165, 250, 0.78)', 'rgba(56, 189, 248, 0.78)', 'rgba(129, 140, 248, 0.78)', 'rgba(45, 212, 191, 0.74)']
                : ['rgba(37, 99, 235, 0.72)', 'rgba(14, 165, 233, 0.7)', 'rgba(99, 102, 241, 0.7)', 'rgba(13, 148, 136, 0.66)'];

            const isABP = activeMode === 'abp';
            for (let b = 0; b < VICSEK_BUCKETS; b++) {
                const list = vicsekBuckets[b];
                if (list.length === 0) continue;
                ctx.fillStyle = palette[b];
                ctx.beginPath();
                for (let i = 0; i < list.length; i++) {
                    const a = list[i];
                    const ca = Math.cos(a.angle);
                    const sa = Math.sin(a.angle);
                    if (isABP) {
                        // Oriented capsule/bacterium dot with faint direction tail for Active Brownian Particles
                        ctx.moveTo(a.x + ca * 3.4 + 3.2, a.y + sa * 3.4);
                        ctx.arc(a.x + ca * 3.4, a.y + sa * 3.4, 3.2, 0, TWO_PI);
                        ctx.moveTo(a.x - ca * 2.2 + 1.8, a.y - sa * 2.2);
                        ctx.arc(a.x - ca * 2.2, a.y - sa * 2.2, 1.8, 0, TWO_PI);
                    } else {
                        const px = -sa;
                        const py = ca;
                        ctx.moveTo(a.x + ca * 7.2, a.y + sa * 7.2);
                        ctx.lineTo(a.x - ca * 4.5 + px * 3.4, a.y - sa * 4.5 + py * 3.4);
                        ctx.lineTo(a.x - ca * 1.8, a.y - sa * 1.8);
                        ctx.lineTo(a.x - ca * 4.5 - px * 3.4, a.y - sa * 4.5 - py * 3.4);
                        ctx.closePath();
                    }
                }
                ctx.fill();
            }
        }

        // =========================================================================
        //  MODE 4: Conway's Game of Life (B3/S23, Toroidal Grid, Click/Drag Paint)
        // =========================================================================
        let lifeCols = 0;
        let lifeRows = 0;
        let lifeGrid = null;
        let lifeNext = null;
        let lifeLiveCount = 0;
        let lifeGen = 0;
        let lifePlaying = true;
        let lifeHz = 8; // generations per second
        let lifeAccumMs = 0;
        let lifeHistory = [];
        const lifeOffscreen = document.createElement('canvas');
        const lifeOffCtx = lifeOffscreen.getContext('2d');
        let lifeImgData = null;

        function lifeStamp(pattern, ox, oy) {
            for (let i = 0; i < pattern.length; i++) {
                const c = (ox + pattern[i][0] + lifeCols) % lifeCols;
                const r = (oy + pattern[i][1] + lifeRows) % lifeRows;
                lifeGrid[r * lifeCols + c] = 1;
            }
        }

        function lifeInit() {
            const cellPx = Math.max(Math.round(Math.sqrt((width * height) / 4600)), 14);
            lifeCols = Math.max(28, Math.floor(width / cellPx));
            lifeRows = Math.max(18, Math.floor(height / cellPx));
            const total = lifeCols * lifeRows;
            lifeGrid = new Uint8Array(total);
            lifeNext = new Uint8Array(total);
            lifeGen = 0;
            lifeAccumMs = 0;

            // Light organic random soup (~16% density)
            for (let i = 0; i < total; i++) {
                if (Math.random() < 0.16) lifeGrid[i] = 1;
            }

            // Stamp iconic patterns (gliders, R-pentomino, LWSS) for immediate structure
            const glider = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]];
            const rPentomino = [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]];
            const lwss = [[1, 0], [4, 0], [0, 1], [0, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3]];
            lifeStamp(rPentomino, Math.floor(lifeCols * 0.22), Math.floor(lifeRows * 0.4));
            lifeStamp(rPentomino, Math.floor(lifeCols * 0.78), Math.floor(lifeRows * 0.35));
            lifeStamp(glider, Math.floor(lifeCols * 0.12), Math.floor(lifeRows * 0.16));
            lifeStamp(glider, Math.floor(lifeCols * 0.85), Math.floor(lifeRows * 0.72));
            lifeStamp(lwss, Math.floor(lifeCols * 0.45), Math.floor(lifeRows * 0.14));

            lifeLiveCount = 0;
            for (let i = 0; i < total; i++) lifeLiveCount += lifeGrid[i];

            lifeOffscreen.width = lifeCols;
            lifeOffscreen.height = lifeRows;
            lifeImgData = lifeOffCtx.createImageData(lifeCols, lifeRows);
            lifeHistory = [lifeLiveCount / total];
            plotDirty = true;
        }

        function lifePaintAt(x, y) {
            if (!lifeGrid || width === 0 || height === 0) return;
            const c = Math.floor((x / width) * lifeCols);
            const r = Math.floor((y / height) * lifeRows);
            const brush = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
            for (let i = 0; i < brush.length; i++) {
                const cc = (c + brush[i][0] + lifeCols) % lifeCols;
                const rr = (r + brush[i][1] + lifeRows) % lifeRows;
                const idx = rr * lifeCols + cc;
                if (lifeGrid[idx] === 0) {
                    lifeGrid[idx] = 1;
                    lifeLiveCount++;
                }
            }
            lifeRender();
            plotDirty = true;
        }

        function lifeAdvanceGen() {
            const cols = lifeCols;
            const rows = lifeRows;
            const g = lifeGrid;
            const next = lifeNext;
            let live = 0;

            for (let r = 0; r < rows; r++) {
                const rUp = ((r - 1 + rows) % rows) * cols;
                const rMid = r * cols;
                const rDn = ((r + 1) % rows) * cols;
                for (let c = 0; c < cols; c++) {
                    const cL = (c - 1 + cols) % cols;
                    const cR = (c + 1) % cols;
                    const n = g[rUp + cL] + g[rUp + c] + g[rUp + cR]
                            + g[rMid + cL]             + g[rMid + cR]
                            + g[rDn + cL] + g[rDn + c] + g[rDn + cR];
                    const idx = rMid + c;
                    const alive = g[idx];
                    const out = alive ? ((n === 2 || n === 3) ? 1 : 0) : (n === 3 ? 1 : 0);
                    next[idx] = out;
                    live += out;
                }
            }

            lifeGrid = next;
            lifeNext = g;
            lifeLiveCount = live;
            lifeGen++;

            // Keep canvas alive if extinction approaches
            if (lifeLiveCount < 18) {
                const rx = (Math.random() * cols) | 0;
                const ry = (Math.random() * rows) | 0;
                lifeStamp([[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], rx, ry);
                lifeLiveCount += 5;
            }

            lifeHistory.push(lifeLiveCount / (cols * rows));
            if (lifeHistory.length > 72) lifeHistory.shift();
            plotDirty = true;
            updateWidgetChrome();
        }

        function lifeStep(elapsedMs) {
            if (!lifeGrid) lifeInit();
            if (!lifePlaying) return;
            lifeAccumMs += elapsedMs;
            const interval = 1000 / Math.max(lifeHz, 1);
            if (lifeAccumMs >= interval) {
                lifeAccumMs %= interval;
                lifeAdvanceGen();
            }
        }

        function lifeRender() {
            if (!lifeGrid || !lifeImgData) return;
            const isDark = document.body.classList.contains('dark-mode');
            const data = lifeImgData.data;
            const g = lifeGrid;
            const len = g.length;

            // Translucent teal-blue cells for crisp contrast & readable hero text
            const onR = isDark ? 45 : 13, onG = isDark ? 212 : 148, onB = isDark ? 191 : 136, onA = isDark ? 98 : 74;
            const offA = 0;

            for (let i = 0; i < len; i++) {
                const o = i * 4;
                if (g[i]) {
                    data[o] = onR; data[o + 1] = onG; data[o + 2] = onB; data[o + 3] = onA;
                } else {
                    data[o + 3] = offA;
                }
            }
            lifeOffCtx.putImageData(lifeImgData, 0, 0);

            ctx.clearRect(0, 0, width, height);
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(lifeOffscreen, 0, 0, width, height);
            ctx.restore();
        }

        // =========================================================================
        //  Adaptive Floating Plot Widget (P(k) / |m|(t) / Φ(t))
        // =========================================================================
        function updateWidgetChrome() {
            if (!plotWidget) return;

            if (activeSim === 'ba') {
                if (plotTitle) plotTitle.textContent = 'P(k)';
                const isPruning = baPhase === 'prune' || baPhase === 'hold-sparse';
                if (phaseDot) phaseDot.classList.toggle('is-pruning', isPruning);
                if (phaseLabel) {
                    phaseLabel.classList.toggle('is-pruning', isPruning);
                    phaseLabel.textContent = baPhase === 'grow' ? 'Growing · BA'
                        : baPhase === 'hold-full' ? 'Scale-Free Peak'
                        : baPhase === 'prune' ? 'Reversing · Sparse'
                        : 'Sparse Core';
                }
                if (scaleToggleBtn) {
                    scaleToggleBtn.style.display = '';
                    scaleToggleBtn.textContent = baLogLog ? 'Linear' : 'Log–Log';
                    scaleToggleBtn.classList.toggle('is-active', baLogLog);
                    scaleToggleBtn.setAttribute('title', 'Toggle Linear / Log-Log scale');
                }
                if (autoSweepBtn) autoSweepBtn.style.display = 'none';
                if (paramRow) paramRow.classList.remove('is-enabled');
                if (paramRow2) paramRow2.classList.remove('is-enabled');
                if (plotWidget) plotWidget.classList.remove('is-two-params');
            } else if (activeSim === 'ising') {
                const isEA = isingModel === 'ea';
                if (plotTitle) plotTitle.textContent = isEA ? '|q|(t)' : '|m|(t)';
                let state;
                if (isEA) {
                    state = isingT < 0.95 ? 'Glassy' : isingT > 1.9 ? 'Paramagnetic' : 'Slow Dynamics';
                } else {
                    state = isingT < 2.12 ? 'Ordered' : isingT > 2.42 ? 'Disordered' : 'Critical';
                }
                const warn = isEA ? state === 'Paramagnetic' : state === 'Disordered';
                if (phaseDot) phaseDot.classList.toggle('is-pruning', warn);
                if (phaseLabel) {
                    phaseLabel.classList.toggle('is-pruning', warn);
                    phaseLabel.textContent = isEA ? `EA · ${state}` : state;
                }
                if (scaleToggleBtn) {
                    scaleToggleBtn.style.display = '';
                    scaleToggleBtn.textContent = isEA ? 'Ising (p=1)' : 'EA (p=0.5)';
                    scaleToggleBtn.classList.toggle('is-active', isEA);
                    scaleToggleBtn.setAttribute('title', 'Jump between pure 2D Ising (p=1) and ±J EA spin glass (p=0.5)');
                }
                if (autoSweepBtn) {
                    autoSweepBtn.style.display = '';
                    autoSweepBtn.classList.toggle('is-active', isingAutoSweep);
                }
                if (paramRow) paramRow.classList.add('is-enabled');
                if (paramLabel) paramLabel.textContent = 'T';
                if (paramSlider) {
                    paramSlider.min = isEA ? '0.4' : '1.3';
                    paramSlider.max = isEA ? '3.0' : '3.6';
                    paramSlider.step = '0.02';
                    if (document.activeElement !== paramSlider) paramSlider.value = isingT.toFixed(2);
                }
                if (paramValue) paramValue.textContent = isingT.toFixed(2);
                if (paramRow2) paramRow2.classList.add('is-enabled');
                if (paramLabel2) { paramLabel2.textContent = 'p'; paramLabel2.title = 'Probability P(J = +1) of ferromagnetic bond'; }
                if (paramSlider2) {
                    paramSlider2.min = '0'; paramSlider2.max = '1'; paramSlider2.step = '0.02';
                    if (document.activeElement !== paramSlider2) paramSlider2.value = isingP.toFixed(2);
                }
                if (paramValue2) paramValue2.textContent = isingP.toFixed(2);
                if (plotWidget) plotWidget.classList.add('is-two-params');
            } else if (activeSim === 'vicsek') {
                if (plotTitle) plotTitle.textContent = 'Φ(t)';
                const modeLabel = ACTIVE_LABELS[activeMode];
                const state = activeMode === 'abp'
                    ? (vicsekEta < 0.3 ? 'Persistent' : 'Diffusive')
                    : (vicsekPhi > 0.62 ? 'Flocking' : vicsekPhi < 0.3 ? 'Disordered' : 'Transition');
                const warn = state === 'Disordered' || state === 'Diffusive';
                if (phaseDot) phaseDot.classList.toggle('is-pruning', warn);
                if (phaseLabel) {
                    phaseLabel.classList.toggle('is-pruning', warn);
                    phaseLabel.textContent = `${modeLabel} · ${state}`;
                }
                if (scaleToggleBtn) {
                    scaleToggleBtn.style.display = '';
                    const nextMode = ACTIVE_MODES[(ACTIVE_MODES.indexOf(activeMode) + 1) % ACTIVE_MODES.length];
                    scaleToggleBtn.textContent = `→ ${ACTIVE_LABELS[nextMode]}`;
                    scaleToggleBtn.classList.toggle('is-active', activeMode !== 'vicsek');
                    scaleToggleBtn.setAttribute('title', 'Cycle Active Matter model: Vicsek / Boids / Active Gas (ABP)');
                }
                if (autoSweepBtn) {
                    autoSweepBtn.style.display = '';
                    autoSweepBtn.textContent = 'Auto';
                    autoSweepBtn.classList.toggle('is-active', vicsekAutoSweep);
                }
                if (paramRow) paramRow.classList.add('is-enabled');
                if (paramLabel) paramLabel.textContent = 'η';
                if (paramSlider) {
                    paramSlider.min = '0'; paramSlider.max = '1'; paramSlider.step = '0.01';
                    if (document.activeElement !== paramSlider) paramSlider.value = vicsekEta.toFixed(2);
                }
                if (paramValue) paramValue.textContent = vicsekEta.toFixed(2);
                if (paramRow2) paramRow2.classList.add('is-enabled');
                if (paramLabel2) { paramLabel2.textContent = 'α'; paramLabel2.title = 'Profile photo attractor strength (0 = off)'; }
                if (paramSlider2) {
                    paramSlider2.min = '0'; paramSlider2.max = '1'; paramSlider2.step = '0.02';
                    if (document.activeElement !== paramSlider2) paramSlider2.value = vicsekAttractorStrength.toFixed(2);
                }
                if (paramValue2) paramValue2.textContent = vicsekAttractorStrength.toFixed(2);
                if (plotWidget) plotWidget.classList.add('is-two-params');
            } else {
                if (plotTitle) plotTitle.textContent = 'ρ(t)';
                const warn = !lifePlaying;
                if (phaseDot) phaseDot.classList.toggle('is-pruning', warn);
                if (phaseLabel) {
                    phaseLabel.classList.toggle('is-pruning', warn);
                    phaseLabel.textContent = lifePlaying ? 'B3/S23 · Live' : 'Paused';
                }
                if (scaleToggleBtn) {
                    scaleToggleBtn.style.display = '';
                    scaleToggleBtn.textContent = 'Reseed';
                    scaleToggleBtn.classList.remove('is-active');
                    scaleToggleBtn.setAttribute('title', 'Reseed Game of Life patterns');
                }
                if (autoSweepBtn) {
                    autoSweepBtn.style.display = '';
                    autoSweepBtn.textContent = lifePlaying ? 'Pause' : 'Play';
                    autoSweepBtn.classList.toggle('is-active', lifePlaying);
                }
                if (paramRow) paramRow.classList.add('is-enabled');
                if (paramLabel) paramLabel.textContent = 'Hz';
                if (paramSlider) {
                    paramSlider.min = '1'; paramSlider.max = '20'; paramSlider.step = '1';
                    if (document.activeElement !== paramSlider) paramSlider.value = String(lifeHz);
                }
                if (paramValue) paramValue.textContent = String(lifeHz);
                if (paramRow2) paramRow2.classList.remove('is-enabled');
                if (plotWidget) plotWidget.classList.remove('is-two-params');
            }
        }

        function renderSeriesPlot(series, refValue, refLabel, accentColor, accentSoft, axisColor, textColor, expanded, pw, ph) {
            const padL = expanded ? 30 : 4;
            const padR = expanded ? 10 : 4;
            const padT = expanded ? 10 : 4;
            const padB = expanded ? 18 : 5;
            const chartW = Math.max(pw - padL - padR, 1);
            const chartH = Math.max(ph - padT - padB, 1);

            plotCtx.strokeStyle = axisColor;
            plotCtx.lineWidth = 1;
            plotCtx.beginPath();
            if (expanded) {
                plotCtx.moveTo(padL, padT);
                plotCtx.lineTo(padL, padT + chartH);
            }
            plotCtx.moveTo(padL, padT + chartH);
            plotCtx.lineTo(padL + chartW, padT + chartH);
            plotCtx.stroke();

            if (refValue !== null && expanded) {
                const ry = padT + (1 - refValue) * chartH;
                plotCtx.setLineDash([4, 4]);
                plotCtx.strokeStyle = 'rgba(220, 38, 38, 0.5)';
                plotCtx.beginPath();
                plotCtx.moveTo(padL, ry);
                plotCtx.lineTo(padL + chartW, ry);
                plotCtx.stroke();
                plotCtx.setLineDash([]);
                if (refLabel) {
                    plotCtx.fillStyle = 'rgba(220, 38, 38, 0.78)';
                    plotCtx.font = '10px Inter, sans-serif';
                    plotCtx.textAlign = 'right';
                    plotCtx.fillText(refLabel, padL + chartW - 2, ry - 3);
                }
            }

            if (series.length > 0) {
                const step = series.length > 1 ? chartW / (series.length - 1) : chartW;
                plotCtx.beginPath();
                for (let i = 0; i < series.length; i++) {
                    const v = Math.min(Math.max(series[i], 0), 1);
                    const x = padL + i * step;
                    const y = padT + (1 - v) * chartH;
                    if (i === 0) plotCtx.moveTo(x, y);
                    else plotCtx.lineTo(x, y);
                }
                plotCtx.strokeStyle = accentColor;
                plotCtx.lineWidth = expanded ? 1.9 : 1.5;
                plotCtx.stroke();

                if (series.length > 1) {
                    plotCtx.lineTo(padL + (series.length - 1) * step, padT + chartH);
                    plotCtx.lineTo(padL, padT + chartH);
                    plotCtx.closePath();
                    plotCtx.fillStyle = accentSoft;
                    plotCtx.fill();
                }

                // Current value dot
                const lastV = Math.min(Math.max(series[series.length - 1], 0), 1);
                const lx = padL + (series.length - 1) * step;
                const ly = padT + (1 - lastV) * chartH;
                plotCtx.fillStyle = accentColor;
                plotCtx.beginPath();
                plotCtx.arc(lx, ly, expanded ? 3.2 : 2.2, 0, TWO_PI);
                plotCtx.fill();
            }

            if (expanded) {
                plotCtx.fillStyle = textColor;
                plotCtx.font = '10px Inter, sans-serif';
                plotCtx.textAlign = 'right';
                plotCtx.fillText('1.0', padL - 4, padT + 7);
                plotCtx.fillText('0.5', padL - 4, padT + chartH * 0.5 + 3);
                plotCtx.fillText('0.0', padL - 4, padT + chartH + 3);
                plotCtx.textAlign = 'center';
                plotCtx.fillText('time →', padL + chartW * 0.5, padT + chartH + 12);
            }
        }

        function renderObservablePlot(force = false) {
            if (!plotCanvas || !plotCtx || !plotWidget) return;
            if (!force && !plotDirty) return;

            const rect = plotCanvas.parentElement.getBoundingClientRect();
            if (rect.width < 10 || rect.height < 10) return;

            const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
            const tw = Math.round(rect.width * dpr);
            const th = Math.round(rect.height * dpr);
            if (plotCanvas.width !== tw || plotCanvas.height !== th) {
                plotCanvas.width = tw; plotCanvas.height = th;
            }
            plotCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const pw = rect.width;
            const ph = rect.height;
            plotCtx.clearRect(0, 0, pw, ph);
            plotDirty = false;

            const expanded = plotWidget.classList.contains('is-expanded');
            const isDark = document.body.classList.contains('dark-mode');
            const axisColor = isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.38)';
            const textColor = isDark ? 'rgba(203, 213, 225, 0.85)' : 'rgba(51, 65, 85, 0.85)';

            if (activeSim === 'ba') {
                const { counts, activeNodes, activeEdges, kAvg, kMax } = baDegreeStats();
                if (plotStatsEl) {
                    plotStatsEl.innerHTML = `<span>N=<strong>${activeNodes}</strong></span><span>E=<strong>${activeEdges}</strong></span><span>⟨k⟩=<strong>${kAvg.toFixed(1)}</strong></span><span>k<sub>max</sub>=<strong>${kMax}</strong></span>`;
                }
                if (activeNodes === 0) return;

                const isPruning = baPhase === 'prune' || baPhase === 'hold-sparse';
                const accent = isPruning
                    ? (isDark ? 'rgba(251, 191, 36, 0.88)' : 'rgba(217, 119, 6, 0.86)')
                    : (isDark ? 'rgba(96, 165, 250, 0.9)' : 'rgba(37, 99, 235, 0.85)');
                const accentSoft = isPruning
                    ? (isDark ? 'rgba(251, 191, 36, 0.28)' : 'rgba(217, 119, 6, 0.22)')
                    : (isDark ? 'rgba(96, 165, 250, 0.26)' : 'rgba(37, 99, 235, 0.2)');

                const padL = expanded ? 32 : 4;
                const padR = expanded ? 10 : 4;
                const padT = expanded ? 10 : 4;
                const padB = expanded ? 20 : 5;
                const chartW = Math.max(pw - padL - padR, 1);
                const chartH = Math.max(ph - padT - padB, 1);

                plotCtx.strokeStyle = axisColor;
                plotCtx.lineWidth = 1;
                plotCtx.beginPath();
                if (expanded) { plotCtx.moveTo(padL, padT); plotCtx.lineTo(padL, padT + chartH); }
                plotCtx.moveTo(padL, padT + chartH);
                plotCtx.lineTo(padL + chartW, padT + chartH);
                plotCtx.stroke();

                if (!baLogLog || !expanded) {
                    const maxDisplayK = Math.max(kMax, 6);
                    let pMax = 0;
                    for (let k = 0; k <= maxDisplayK; k++) {
                        const pk = (counts.get(k) || 0) / activeNodes;
                        if (pk > pMax) pMax = pk;
                    }
                    pMax = Math.max(pMax, 0.1);
                    const step = chartW / (maxDisplayK + 1);
                    const barW = Math.max(step * 0.72, 2);

                    const grad = plotCtx.createLinearGradient(0, padT, 0, padT + chartH);
                    grad.addColorStop(0, accent);
                    grad.addColorStop(1, accentSoft);
                    plotCtx.fillStyle = grad;

                    for (let k = 0; k <= maxDisplayK; k++) {
                        const pk = (counts.get(k) || 0) / activeNodes;
                        if (pk <= 0) continue;
                        const barH = Math.max((pk / pMax) * chartH, 1.5);
                        const x = padL + k * step + (step - barW) * 0.5;
                        const y = padT + chartH - barH;
                        const rad = Math.min(barW * 0.35, 3, barH * 0.5);
                        plotCtx.beginPath();
                        plotCtx.moveTo(x, y + barH);
                        plotCtx.lineTo(x, y + rad);
                        plotCtx.quadraticCurveTo(x, y, x + rad, y);
                        plotCtx.lineTo(x + barW - rad, y);
                        plotCtx.quadraticCurveTo(x + barW, y, x + barW, y + rad);
                        plotCtx.lineTo(x + barW, y + barH);
                        plotCtx.closePath();
                        plotCtx.fill();
                    }
                    if (expanded) {
                        plotCtx.fillStyle = textColor;
                        plotCtx.font = '10px Inter, sans-serif';
                        plotCtx.textAlign = 'center';
                        const xStep = maxDisplayK <= 10 ? 1 : Math.ceil(maxDisplayK / 6);
                        for (let k = 0; k <= maxDisplayK; k += xStep) {
                            plotCtx.fillText(String(k), padL + (k + 0.5) * step, padT + chartH + 13);
                        }
                        plotCtx.textAlign = 'right';
                        plotCtx.fillText(pMax.toFixed(2), padL - 4, padT + 7);
                        plotCtx.fillText('0', padL - 4, padT + chartH + 3);
                    }
                } else {
                    const pts = [];
                    let maxKPos = 1, minP = 1, maxP = 0.01;
                    for (const [k, c] of counts.entries()) {
                        if (k < 1 || c <= 0) continue;
                        const pk = c / activeNodes;
                        pts.push({ k, pk });
                        if (k > maxKPos) maxKPos = k;
                        if (pk < minP) minP = pk;
                        if (pk > maxP) maxP = pk;
                    }
                    pts.sort((a, b) => a.k - b.k);
                    const logXMax = Math.max(Math.log10(maxKPos), 1);
                    const logYMin = Math.floor(Math.log10(Math.max(minP, 0.005)) * 2) / 2;
                    const logYMax = Math.min(0, Math.ceil(Math.log10(Math.max(maxP, 0.1)) * 2) / 2 + 0.1);
                    const logYRange = Math.max(logYMax - logYMin, 0.5);
                    const mapX = (k) => padL + (Math.log10(k) / logXMax) * chartW;
                    const mapY = (pk) => padT + ((logYMax - Math.log10(pk)) / logYRange) * chartH;

                    if (pts.length >= 2) {
                        const anchor = pts[Math.min(1, pts.length - 1)];
                        const kEnd = Math.pow(10, logXMax);
                        plotCtx.save();
                        plotCtx.beginPath(); plotCtx.rect(padL, padT, chartW, chartH); plotCtx.clip();
                        plotCtx.setLineDash([4, 4]);
                        plotCtx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.7)' : 'rgba(220, 38, 38, 0.58)';
                        plotCtx.lineWidth = 1.2;
                        plotCtx.beginPath();
                        plotCtx.moveTo(mapX(1), mapY(Math.max(anchor.pk * Math.pow(1 / anchor.k, -3), 1e-4)));
                        plotCtx.lineTo(mapX(kEnd), mapY(Math.max(anchor.pk * Math.pow(kEnd / anchor.k, -3), 1e-4)));
                        plotCtx.stroke();
                        plotCtx.restore();
                        plotCtx.fillStyle = isDark ? 'rgba(248, 113, 113, 0.9)' : 'rgba(220, 38, 38, 0.8)';
                        plotCtx.font = 'italic 10px Lora, Georgia, serif';
                        plotCtx.textAlign = 'right';
                        plotCtx.fillText('∝ k⁻³', padL + chartW - 2, padT + 11);
                    }
                    if (pts.length > 0) {
                        plotCtx.strokeStyle = accentSoft; plotCtx.lineWidth = 1.4;
                        plotCtx.beginPath();
                        for (let i = 0; i < pts.length; i++) {
                            const x = mapX(pts[i].k), y = mapY(pts[i].pk);
                            if (i === 0) plotCtx.moveTo(x, y); else plotCtx.lineTo(x, y);
                        }
                        plotCtx.stroke();
                        plotCtx.fillStyle = accent;
                        for (let i = 0; i < pts.length; i++) {
                            plotCtx.beginPath();
                            plotCtx.arc(mapX(pts[i].k), mapY(pts[i].pk), 3.1, 0, TWO_PI);
                            plotCtx.fill();
                        }
                    }
                    plotCtx.fillStyle = textColor; plotCtx.font = '10px Inter, sans-serif';
                    plotCtx.textAlign = 'center';
                    [1, 2, 5, 10, 20].filter(k => k <= Math.ceil(Math.pow(10, logXMax))).forEach(k => {
                        plotCtx.fillText(String(k), mapX(k), padT + chartH + 13);
                    });
                    plotCtx.textAlign = 'right';
                    plotCtx.fillText(Math.pow(10, logYMax).toFixed(2), padL - 4, padT + 7);
                    plotCtx.fillText(Math.pow(10, logYMin).toFixed(2), padL - 4, padT + chartH + 3);
                }
            } else if (activeSim === 'ising') {
                const total = Math.max(isingCols * isingRows, 1);
                const isEA = isingModel === 'ea';
                const orderVal = isEA ? Math.abs(isingOverlapSum) / total : Math.abs(isingMagSum) / total;
                const ePerSpin = isingEnergySum / total;
                if (plotStatsEl) {
                    if (isEA) {
                        plotStatsEl.innerHTML = `<span>T=<strong>${isingT.toFixed(2)}</strong></span><span>p=<strong>${isingP.toFixed(2)}</strong></span><span>|q|=<strong>${orderVal.toFixed(2)}</strong></span><span>E/N=<strong>${ePerSpin.toFixed(2)}</strong></span>`;
                    } else {
                        plotStatsEl.innerHTML = `<span>T=<strong>${isingT.toFixed(2)}</strong></span><span>p=<strong>${isingP.toFixed(2)}</strong></span><span>|m|=<strong>${orderVal.toFixed(2)}</strong></span><span>E/N=<strong>${ePerSpin.toFixed(2)}</strong></span>`;
                    }
                }
                const isWarm = isEA ? isingT > 1.9 : isingT > 2.42;
                const accent = isWarm
                    ? (isDark ? 'rgba(251, 191, 36, 0.92)' : 'rgba(217, 119, 6, 0.88)')
                    : isEA
                        ? (isDark ? 'rgba(129, 140, 248, 0.92)' : 'rgba(99, 102, 241, 0.88)')
                        : (isDark ? 'rgba(96, 165, 250, 0.92)' : 'rgba(37, 99, 235, 0.88)');
                const accentSoft = isWarm
                    ? 'rgba(245, 158, 11, 0.2)'
                    : isEA
                        ? 'rgba(99, 102, 241, 0.2)'
                        : 'rgba(37, 99, 235, 0.18)';
                renderSeriesPlot(isingHistory, null, null, accent, accentSoft, axisColor, textColor, expanded, pw, ph);
            } else if (activeSim === 'vicsek') {
                if (plotStatsEl) {
                    plotStatsEl.innerHTML = `<span>N=<strong>${vicsekAgents.length}</strong></span><span>Φ=<strong>${vicsekPhi.toFixed(2)}</strong></span><span>η=<strong>${vicsekEta.toFixed(2)}</strong></span><span>α=<strong>${vicsekAttractorStrength.toFixed(2)}</strong></span>`;
                }
                const accent = vicsekPhi < 0.3
                    ? (isDark ? 'rgba(251, 191, 36, 0.92)' : 'rgba(217, 119, 6, 0.88)')
                    : (isDark ? 'rgba(56, 189, 248, 0.92)' : 'rgba(14, 165, 233, 0.88)');
                const accentSoft = vicsekPhi < 0.3 ? 'rgba(245, 158, 11, 0.2)' : 'rgba(14, 165, 233, 0.2)';
                renderSeriesPlot(vicsekHistory, null, null, accent, accentSoft, axisColor, textColor, expanded, pw, ph);
            } else {
                const total = Math.max(lifeCols * lifeRows, 1);
                const rho = lifeLiveCount / total;
                if (plotStatsEl) {
                    plotStatsEl.innerHTML = `<span>Gen=<strong>${lifeGen}</strong></span><span>Live=<strong>${lifeLiveCount}</strong></span><span>ρ=<strong>${rho.toFixed(2)}</strong></span><span>Hz=<strong>${lifeHz}</strong></span>`;
                }
                const accent = isDark ? 'rgba(45, 212, 191, 0.92)' : 'rgba(13, 148, 136, 0.88)';
                const accentSoft = isDark ? 'rgba(45, 212, 191, 0.22)' : 'rgba(13, 148, 136, 0.18)';
                renderSeriesPlot(lifeHistory, null, null, accent, accentSoft, axisColor, textColor, expanded, pw, ph);
            }
        }

        // =========================================================================
        //  Simulation Switching (Click Pills, Arrows, Touch Swipe, Arrow Keys)
        // =========================================================================
        function switchSimulation(nextSim) {
            if (!SIM_ORDER.includes(nextSim) || nextSim === activeSim) return;

            canvas.classList.add('is-switching');
            clearTimeout(simSwitchTimeout);
            simSwitchTimeout = setTimeout(() => {
                activeSim = nextSim;
                for (let i = 0; i < simPills.length; i++) {
                    const isActive = simPills[i].getAttribute('data-sim') === activeSim;
                    simPills[i].classList.toggle('is-active', isActive);
                    simPills[i].setAttribute('aria-selected', isActive ? 'true' : 'false');
                }

                if (activeSim === 'ising' && !isingSpins) isingInit(true);
                if (activeSim === 'life' && !lifeGrid) lifeInit();
                if (activeSim === 'vicsek') {
                    if (vicsekAgents.length === 0) vicsekInit();
                    rectDirty = true;
                    updateAvatarBeacon();
                }

                updateWidgetChrome();
                plotDirty = true;
                renderActiveFrame();
                renderObservablePlot(true);
                canvas.classList.remove('is-switching');
            }, 140);
        }

        function cycleSimulation(delta) {
            const idx = SIM_ORDER.indexOf(activeSim);
            switchSimulation(SIM_ORDER[(idx + delta + SIM_ORDER.length) % SIM_ORDER.length]);
        }

        simPills.forEach((pill) => {
            pill.addEventListener('click', (e) => {
                e.stopPropagation();
                switchSimulation(pill.getAttribute('data-sim'));
            });
        });
        if (simPrevBtn) simPrevBtn.addEventListener('click', (e) => { e.stopPropagation(); cycleSimulation(-1); });
        if (simNextBtn) simNextBtn.addEventListener('click', (e) => { e.stopPropagation(); cycleSimulation(1); });

        // Touch swipe support on hero (horizontal only so vertical scrolling works normally)
        let touchStartX = null;
        let touchStartY = null;
        heroSection.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1 || e.target.closest('.degree-plot-widget, .sim-switcher, a, button, input')) {
                touchStartX = null;
                return;
            }
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        heroSection.addEventListener('touchend', (e) => {
            if (touchStartX === null || e.changedTouches.length !== 1) return;
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = e.changedTouches[0].clientY - touchStartY;
            touchStartX = null;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                cycleSimulation(dx < 0 ? 1 : -1);
            }
        }, { passive: true });

        // Keyboard arrow switching when hero is visible and user isn't typing/sliding
        document.addEventListener('keydown', (e) => {
            if (!isCanvasVisible) return;
            if (e.target.closest('input, textarea, select, button')) return;
            if (e.key === 'ArrowRight') cycleSimulation(1);
            else if (e.key === 'ArrowLeft') cycleSimulation(-1);
        });

        // Widget expand / collapse & interactive controls
        function setPlotExpanded(expanded) {
            if (!plotWidget) return;
            plotWidget.classList.toggle('is-expanded', expanded);
            plotWidget.setAttribute('aria-expanded', expanded ? 'true' : 'false');
            plotWidget.setAttribute('title', expanded ? '' : 'Click to expand live plot');
            plotDirty = true;
            requestAnimationFrame(() => renderObservablePlot(true));
            setTimeout(() => renderObservablePlot(true), 220);
            setTimeout(() => renderObservablePlot(true), 410);
        }

        if (plotWidget) {
            plotWidget.addEventListener('click', (e) => {
                if (e.target.closest('button, input, label')) return;
                if (!plotWidget.classList.contains('is-expanded')) setPlotExpanded(true);
            });
            plotWidget.addEventListener('keydown', (e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !plotWidget.classList.contains('is-expanded')) {
                    e.preventDefault(); setPlotExpanded(true);
                }
            });
            if (closeBtn) {
                closeBtn.addEventListener('click', (e) => { e.stopPropagation(); setPlotExpanded(false); });
            }
            if (scaleToggleBtn) {
                scaleToggleBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (activeSim === 'ba') {
                        baLogLog = !baLogLog;
                    } else if (activeSim === 'ising') {
                        isingToggleModel();
                        return;
                    } else if (activeSim === 'vicsek') {
                        vicsekCycleMode();
                        return;
                    } else {
                        lifeInit();
                    }
                    updateWidgetChrome();
                    renderActiveFrame();
                    renderObservablePlot(true);
                });
            }
            if (autoSweepBtn) {
                autoSweepBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (activeSim === 'ising') {
                        isingAutoSweep = !isingAutoSweep;
                    } else if (activeSim === 'vicsek') {
                        vicsekAutoSweep = !vicsekAutoSweep;
                    } else if (activeSim === 'life') {
                        lifePlaying = !lifePlaying;
                    }
                    updateWidgetChrome();
                });
            }
            if (paramSlider) {
                paramSlider.addEventListener('input', (e) => {
                    e.stopPropagation();
                    const v = parseFloat(paramSlider.value);
                    if (activeSim === 'ising') {
                        isingAutoSweep = false;
                        isingSetTemp(v);
                    } else if (activeSim === 'vicsek') {
                        vicsekAutoSweep = false;
                        vicsekEta = v;
                    } else if (activeSim === 'life') {
                        lifeHz = Math.round(v);
                    }
                    if (paramValue) paramValue.textContent = activeSim === 'life' ? String(lifeHz) : v.toFixed(2);
                    updateWidgetChrome();
                });
            }
            if (paramSlider2) {
                paramSlider2.addEventListener('input', (e) => {
                    e.stopPropagation();
                    const v = parseFloat(paramSlider2.value);
                    if (activeSim === 'ising') {
                        isingApplyBondFraction(v);
                        if (paramValue2) paramValue2.textContent = v.toFixed(2);
                        updateWidgetChrome();
                        isingRender();
                        renderObservablePlot(true);
                    } else if (activeSim === 'vicsek') {
                        vicsekAttractorStrength = v;
                        if (paramValue2) paramValue2.textContent = v.toFixed(2);
                        updateWidgetChrome();
                        vicsekRender();
                        renderObservablePlot(true);
                    }
                });
            }
            document.addEventListener('click', (e) => {
                if (plotWidget.classList.contains('is-expanded') && !plotWidget.contains(e.target)) {
                    setPlotExpanded(false);
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && plotWidget.classList.contains('is-expanded')) setPlotExpanded(false);
            });
            if (plotCanvas) {
                new ResizeObserver(() => {
                    clearTimeout(plotResizeTimeout);
                    plotResizeTimeout = setTimeout(() => renderObservablePlot(true), 40);
                }).observe(plotCanvas.parentElement);
            }
        }

        // =========================================================================
        //  Core Lifecycle, HiDPI Scaling & Visibility-Only Rendering
        // =========================================================================
        function renderActiveFrame() {
            if (activeSim === 'ba') baRender();
            else if (activeSim === 'ising') isingRender();
            else if (activeSim === 'life') lifeRender();
            else vicsekRender();
        }

        function watchDprChange() {
            if (dprMediaQuery) dprMediaQuery.removeEventListener('change', handleDprChange);
            dprMediaQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
            dprMediaQuery.addEventListener('change', handleDprChange);
        }

        function handleDprChange() {
            watchDprChange();
            resize();
            renderObservablePlot(true);
        }

        function resize() {
            const rect = heroSection.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;

            const prevW = width || rect.width;
            const prevH = height || rect.height;
            width = rect.width;
            height = rect.height;
            pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
            baMaxNodes = baComputeMaxNodes();

            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
            ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

            if (baNodes.length === 0) {
                baInitSeed(reducedMotionQuery.matches || lowPowerPaused);
                if (reducedMotionQuery.matches || lowPowerPaused) {
                    const snapEdges = Math.round(baTargetEdgeCount() * 0.72);
                    let guard = 0;
                    while (baActiveEdgeCount() < snapEdges && guard++ < 400) baGrowStep(true);
                    for (let s = 0; s < 35; s++) baStepPhysics(1, 0);
                }
            } else if (prevW !== width || prevH !== height) {
                const sx = width / prevW, sy = height / prevH;
                for (let i = 0; i < baNodes.length; i++) {
                    baNodes[i].x *= sx; baNodes[i].y *= sy;
                }
                if (isingSpins) isingInit(true);
                if (lifeGrid) lifeInit();
                if (vicsekAgents.length > 0) {
                    for (let i = 0; i < vicsekAgents.length; i++) {
                        vicsekAgents[i].x *= sx; vicsekAgents[i].y *= sy;
                    }
                    vicsekGridCols = Math.max(1, Math.ceil(width / VICSEK_RADIUS));
                    vicsekGridRows = Math.max(1, Math.ceil(height / VICSEK_RADIUS));
                    vicsekGrid = Array.from({ length: vicsekGridCols * vicsekGridRows }, () => []);
                }
            }

            if (activeSim === 'vicsek' && vicsekAgents.length === 0) vicsekInit();
            if (activeSim === 'life' && !lifeGrid) lifeInit();

            rectDirty = true;
            updateAvatarBeacon();
            plotDirty = true;
            updateWidgetChrome();
            renderActiveFrame();
            renderObservablePlot(true);
        }

        function tick(now) {
            if (!isCanvasVisible || !isPageVisible || reducedMotionQuery.matches || lowPowerPaused) {
                animationFrameId = null;
                return;
            }
            const rawElapsed = lastFrameTime ? (now - lastFrameTime) : 16.6667;
            const elapsedMs = Math.min(rawElapsed, 48);
            const dt = elapsedMs / 16.6667;
            lastFrameTime = now;

            // Runtime FPS watchdog: gracefully pause on very slow devices (< ~22 FPS sustained)
            if (!userForcedMotion && rawElapsed < 250) {
                if (perfWarmupFrames < 25) {
                    perfWarmupFrames++;
                } else {
                    perfEmaMs = perfEmaMs * 0.9 + rawElapsed * 0.1;
                    if (perfEmaMs > 45) {
                        perfSlowStreak++;
                        if (perfSlowStreak >= 22) {
                            lowPowerPaused = true;
                            updatePerfUI();
                            stopAnimation();
                            return;
                        }
                    } else {
                        perfSlowStreak = Math.max(0, perfSlowStreak - 1);
                    }
                }
            }

            if (activeSim === 'ba') baStep(elapsedMs, dt, now * 0.001);
            else if (activeSim === 'ising') isingStep(elapsedMs);
            else if (activeSim === 'life') lifeStep(elapsedMs);
            else vicsekStep(elapsedMs, dt);

            renderActiveFrame();
            if (plotDirty) renderObservablePlot(false);
            animationFrameId = requestAnimationFrame(tick);
        }

        function startAnimation() {
            if (animationFrameId !== null || reducedMotionQuery.matches || lowPowerPaused || !isCanvasVisible || !isPageVisible) return;
            lastFrameTime = 0;
            animationFrameId = requestAnimationFrame(tick);
        }

        function stopAnimation() {
            if (animationFrameId !== null) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
            lastFrameTime = 0;
        }

        new MutationObserver(() => {
            renderActiveFrame();
            renderObservablePlot(true);
        }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

        const canvasVisibilityObserver = new IntersectionObserver((entries) => {
            for (let i = 0; i < entries.length; i++) {
                isCanvasVisible = entries[i].isIntersecting;
                if (isCanvasVisible) { rectDirty = true; startAnimation(); }
                else { mouse.active = false; stopAnimation(); }
            }
        }, { threshold: 0 });

        document.addEventListener('visibilitychange', () => {
            isPageVisible = !document.hidden;
            if (isPageVisible && isCanvasVisible) startAnimation();
            else stopAnimation();
        });

        reducedMotionQuery.addEventListener('change', () => {
            if (reducedMotionQuery.matches) {
                stopAnimation();
                renderActiveFrame();
                renderObservablePlot(true);
            } else if (isCanvasVisible && isPageVisible) {
                startAnimation();
            }
        });

        watchDprChange();
        updatePerfUI();
        resize();
        canvasVisibilityObserver.observe(heroSection);
        new ResizeObserver(() => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(resize, 100);
        }).observe(heroSection);
    }

    // 5. Load Custom Content from Admin Local Preview (if present)
    try {
        const savedCustom = JSON.parse(localStorage.getItem('portfolio_custom_content'));
        if (savedCustom && typeof savedCustom === 'object') {
            for (const [id, val] of Object.entries(savedCustom)) {
                const target = document.getElementById(id);
                if (target && val) {
                    const normalizedValue = typeof val === 'string'
                        ? val.replace(/summer[ -]?school/gi, 'School')
                        : val;
                    if (target.getAttribute('data-editable') === 'html') {
                        target.innerHTML = normalizedValue;
                    } else {
                        target.textContent = normalizedValue;
                    }
                }
            }
        }
    } catch (e) {
        console.warn('Could not parse local preview content:', e);
    }
});
