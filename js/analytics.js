/**
 * HeitchP Cookieless Analytics Client Script
 * - Zero cookies, zero localStorage/sessionStorage tracking IDs
 * - Generates one in-memory visit_id per page load only
 * - Uses navigator.sendBeacon (text/plain) to avoid CORS preflight overhead
 * - Never reads form input/textarea/select values
 */
(function () {
    'use strict';

    var CONFIG = {
        endpoint: 'https://heitchp-ingest.heitchp.workers.dev/collect',
        enableLocalhost: false
    };

    var isLocalhost = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '::1';
    if (location.protocol === 'file:') return;
    if (isLocalhost && !CONFIG.enableLocalhost) return;
    if (navigator.webdriver === true) return;
    try { if (window.self !== window.top) return; } catch (e) { return; }

    var COLLECT_URL = isLocalhost ? 'http://127.0.0.1:8787/collect' : CONFIG.endpoint;

    var MAX_BATCH = 40;
    var MOVE_THROTTLE_MS = 350;
    var MAX_MOVES_PER_VISIT = 40;
    var FLUSH_INTERVAL_MS = 10000;

    function createVisitId() {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') {
            return window.crypto.randomUUID();
        }
        var hex = '';
        for (var i = 0; i < 32; i++) {
            hex += Math.floor(Math.random() * 16).toString(16);
        }
        return hex;
    }

    function getDeviceType(w) {
        if (w < 640) return 'mobile';
        if (w < 1024) return 'tablet';
        return 'desktop';
    }

    function normalizePath(p) {
        var clean = String(p || '/').split('?')[0].split('#')[0];
        if (!clean.startsWith('/')) clean = '/' + clean;
        return clean.slice(0, 200);
    }

    function getReferrerHost() {
        try {
            if (!document.referrer) return 'direct';
            var host = new URL(document.referrer).hostname.toLowerCase();
            if (!host || host === location.hostname.toLowerCase()) return 'direct';
            return host.slice(0, 100);
        } catch (e) {
            return 'direct';
        }
    }

    function sanitizeTarget(el) {
        if (!el || !el.closest) return '';
        var node = el.closest('a, button, [role="button"], [role="tab"]') || el;
        var tag = (node.tagName || '').toLowerCase();
        if (!tag || tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'option') {
            return tag;
        }
        var label = tag;
        if (node.id) {
            label += '#' + node.id;
        } else if (typeof node.className === 'string' && node.className.trim()) {
            var firstClass = node.className.trim().split(/\s+/)[0];
            if (firstClass) label += '.' + firstClass;
        }
        var aria = node.getAttribute && node.getAttribute('aria-label');
        var text = aria || (node.textContent || '');
        text = text.replace(/\s+/g, ' ').trim();
        if (text && label.length < 52) {
            label += ' "' + text.slice(0, 56 - label.length) + '"';
        }
        return label.slice(0, 60);
    }

    function clampPct(n) {
        if (!isFinite(n)) return 0;
        return Math.round(Math.max(0, Math.min(100, n)) * 100) / 100;
    }

    function getDocSize() {
        var doc = document.documentElement;
        var body = document.body || {};
        return {
            w: Math.max(doc.scrollWidth || 0, body.scrollWidth || 0, window.innerWidth || 1),
            h: Math.max(doc.scrollHeight || 0, body.scrollHeight || 0, window.innerHeight || 1)
        };
    }

    var visitId = createVisitId();
    var pagePath = normalizePath(location.pathname);
    var queue = [];
    var moveCount = 0;
    var lastMoveTs = 0;
    var maxScrollPct = 0;
    var lastSentScrollPct = -1;
    var pageviewSent = false;

    function sendPayload(payload) {
        var body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
            try {
                var blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
                if (navigator.sendBeacon(COLLECT_URL, blob)) return;
            } catch (e) { /* fall through */ }
        }
        try {
            fetch(COLLECT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
                body: body,
                keepalive: true,
                credentials: 'omit',
                mode: 'cors'
            }).catch(function () {});
        } catch (e) { /* silent */ }
    }

    function flush(includeScroll) {
        if (includeScroll && maxScrollPct > lastSentScrollPct && maxScrollPct > 0) {
            lastSentScrollPct = maxScrollPct;
            queue.push({
                visit_id: visitId,
                path: pagePath,
                event_type: 'scroll',
                scroll_pct: maxScrollPct,
                viewport_w: window.innerWidth || 0,
                viewport_h: window.innerHeight || 0,
                device_type: getDeviceType(window.innerWidth || 0)
            });
        }

        var payload = {};
        if (!pageviewSent) {
            pageviewSent = true;
            payload.pageview = {
                visit_id: visitId,
                path: pagePath,
                referrer: getReferrerHost(),
                local_hour: new Date().getHours(),
                viewport_w: window.innerWidth || 0,
                viewport_h: window.innerHeight || 0,
                device_type: getDeviceType(window.innerWidth || 0)
            };
        }
        if (queue.length > 0) {
            payload.events = queue.splice(0, MAX_BATCH);
        }
        if (payload.pageview || (payload.events && payload.events.length > 0)) {
            sendPayload(payload);
        }
    }

    // Track clicks
    document.addEventListener('click', function (ev) {
        var size = getDocSize();
        var vw = window.innerWidth || 0;
        var vh = window.innerHeight || 0;
        queue.push({
            visit_id: visitId,
            path: pagePath,
            event_type: 'click',
            x_pct: clampPct((ev.pageX / size.w) * 100),
            y_pct: clampPct((ev.pageY / size.h) * 100),
            target: sanitizeTarget(ev.target),
            viewport_w: vw,
            viewport_h: vh,
            device_type: getDeviceType(vw)
        });
        if (queue.length >= MAX_BATCH) flush(false);
    }, { passive: true, capture: true });

    // Throttled mouse movement sampling (desktop/pointer only)
    document.addEventListener('mousemove', function (ev) {
        if (moveCount >= MAX_MOVES_PER_VISIT) return;
        var now = Date.now();
        if (now - lastMoveTs < MOVE_THROTTLE_MS) return;
        lastMoveTs = now;
        moveCount++;

        var size = getDocSize();
        var vw = window.innerWidth || 0;
        var vh = window.innerHeight || 0;
        queue.push({
            visit_id: visitId,
            path: pagePath,
            event_type: 'move',
            x_pct: clampPct((ev.pageX / size.w) * 100),
            y_pct: clampPct((ev.pageY / size.h) * 100),
            viewport_w: vw,
            viewport_h: vh,
            device_type: getDeviceType(vw)
        });
        if (queue.length >= MAX_BATCH) flush(false);
    }, { passive: true });

    // Max scroll depth tracking
    function updateScrollDepth() {
        var size = getDocSize();
        var bottom = (window.scrollY || window.pageYOffset || 0) + (window.innerHeight || 0);
        var pct = clampPct((bottom / size.h) * 100);
        if (pct > maxScrollPct) maxScrollPct = pct;
    }
    window.addEventListener('scroll', updateScrollDepth, { passive: true });
    updateScrollDepth();

    // Send initial pageview quickly, batch events periodically, and flush on exit
    if (document.readyState === 'complete') {
        flush(false);
    } else {
        window.addEventListener('load', function () { flush(false); }, { once: true });
    }

    setInterval(function () {
        if (queue.length > 0 || maxScrollPct > lastSentScrollPct) {
            flush(true);
        }
    }, FLUSH_INTERVAL_MS);

    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
            updateScrollDepth();
            flush(true);
        }
    });
    window.addEventListener('pagehide', function () {
        updateScrollDepth();
        flush(true);
    });
})();
