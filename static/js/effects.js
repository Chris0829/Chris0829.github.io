/* Interactive visual effects.
 *
 * 1. Hero graph motif: a soft network of drifting nodes over the top section;
 *    edges light up toward the cursor while it hovers the title area.
 * 2. Global "network shards": small light-green node clusters that trail the
 *    cursor across the page and fade out shortly after the mouse stops.
 *
 * Respects prefers-reduced-motion (renders a single static frame, if anything).
 */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function fit(canvas) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var rect = canvas.getBoundingClientRect();
        var w = Math.max(1, Math.round(rect.width * dpr));
        var h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx: ctx, w: rect.width, h: rect.height };
    }

    function heroEffect() {
        var canvas = document.getElementById('hero-fx');
        var hero = document.getElementById('top-section');
        if (!canvas || !hero) return;

        var ctx, w, h;
        var N = 44;
        var LINK = 140;
        var nodes = [];
        var mouse = { x: -9999, y: -9999, in: false };

        function seed() {
            nodes = [];
            for (var i = 0; i < N; i++) {
                nodes.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    vx: (Math.random() - 0.5) * 0.22,
                    vy: (Math.random() - 0.5) * 0.22,
                    r: 1 + Math.random() * 1.5
                });
            }
        }

        function size() {
            var s = fit(canvas);
            ctx = s.ctx; w = s.w; h = s.h;
            seed();
        }

        hero.addEventListener('mousemove', function (e) {
            var r = hero.getBoundingClientRect();
            mouse.x = e.clientX - r.left;
            mouse.y = e.clientY - r.top;
            mouse.in = true;
        });
        hero.addEventListener('mouseleave', function () {
            mouse.in = false;
            mouse.x = -9999;
            mouse.y = -9999;
        });

        function draw() {
            ctx.clearRect(0, 0, w, h);

            for (var i = 0; i < N; i++) {
                var n = nodes[i];
                n.x += n.vx; n.y += n.vy;
                if (n.x < -30) n.x = w + 30; else if (n.x > w + 30) n.x = -30;
                if (n.y < -30) n.y = h + 30; else if (n.y > h + 30) n.y = -30;
            }

            // resting edges
            ctx.lineWidth = 0.7;
            for (var i2 = 0; i2 < N; i2++) {
                for (var j = i2 + 1; j < N; j++) {
                    var a = nodes[i2], b = nodes[j];
                    var dx = a.x - b.x, dy = a.y - b.y;
                    var d2 = dx * dx + dy * dy;
                    if (d2 > LINK * LINK) continue;
                    var d = Math.sqrt(d2);
                    var alpha = (1 - d / LINK) * 0.20;
                    ctx.strokeStyle = 'rgba(150, 205, 225, ' + alpha.toFixed(3) + ')';
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
            }

            // links toward the cursor
            if (mouse.in) {
                ctx.lineWidth = 0.9;
                for (var k = 0; k < N; k++) {
                    var nn = nodes[k];
                    var mx = nn.x - mouse.x, my = nn.y - mouse.y;
                    var md = Math.sqrt(mx * mx + my * my);
                    if (md < LINK) {
                        var ma = (1 - md / LINK) * 0.55;
                        ctx.strokeStyle = 'rgba(160, 230, 205, ' + ma.toFixed(3) + ')';
                        ctx.beginPath(); ctx.moveTo(nn.x, nn.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
                    }
                }
            }

            // nodes
            for (var p = 0; p < N; p++) {
                var node = nodes[p];
                ctx.beginPath();
                ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(185, 235, 245, 0.55)';
                ctx.fill();
            }
        }

        size();
        window.addEventListener('resize', size);

        if (reduceMotion) {
            draw();
            return;
        }
        (function loop() { draw(); requestAnimationFrame(loop); })();
    }

    function pageEffect() {
        var canvas = document.getElementById('page-fx');
        if (!canvas) return;

        var ctx, w, h;
        function size() {
            var s = fit(canvas);
            ctx = s.ctx; w = s.w; h = s.h;
        }

        var shards = [];
        var mouse = { x: -9999, y: -9999 };
        var lastSpawn = 0;
        var G = '130, 200, 140'; // light green
        var running = false;

        function spawn() {
            if (shards.length > 55) shards.shift();
            var n = 2 + Math.floor(Math.random() * 3); // 2-4 nodes per shard
            var nodes = [];
            for (var i = 0; i < n; i++) {
                var ang = Math.random() * Math.PI * 2;
                var rad = 5 + Math.random() * 24;
                nodes.push({
                    x: mouse.x + Math.cos(ang) * rad,
                    y: mouse.y + Math.sin(ang) * rad,
                    vx: (Math.random() - 0.5) * 0.45,
                    vy: (Math.random() - 0.5) * 0.45 - 0.08
                });
            }
            shards.push({ nodes: nodes, life: 0, maxLife: 1300 + Math.random() * 500 });
        }

        function draw(now) {
            ctx.clearRect(0, 0, w, h);
            if (shards.length === 0) return;

            for (var s = shards.length - 1; s >= 0; s--) {
                var shard = shards[s];
                shard.life += 16.67;
                if (shard.life >= shard.maxLife) { shards.splice(s, 1); continue; }
                var fade = 1 - shard.life / shard.maxLife;

                for (var i = 0; i < shard.nodes.length; i++) {
                    var nd = shard.nodes[i];
                    nd.x += nd.vx; nd.y += nd.vy;
                }

                // edges inside the shard
                ctx.lineWidth = 1;
                ctx.strokeStyle = 'rgba(' + G + ', ' + (0.42 * fade).toFixed(3) + ')';
                for (var i2 = 0; i2 < shard.nodes.length; i2++) {
                    for (var j = i2 + 1; j < shard.nodes.length; j++) {
                        ctx.beginPath();
                        ctx.moveTo(shard.nodes[i2].x, shard.nodes[i2].y);
                        ctx.lineTo(shard.nodes[j].x, shard.nodes[j].y);
                        ctx.stroke();
                    }
                }

                // nodes
                for (var p = 0; p < shard.nodes.length; p++) {
                    var node = shard.nodes[p];
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, 2.1, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(' + G + ', ' + (0.72 * fade).toFixed(3) + ')';
                    ctx.fill();
                }
            }
        }

        function loop(now) {
            draw(now);
            if (shards.length > 0) {
                requestAnimationFrame(loop);
            } else {
                running = false;
            }
        }

        function ensure() {
            if (!running && !reduceMotion) {
                running = true;
                requestAnimationFrame(loop);
            }
        }

        window.addEventListener('mousemove', function (e) {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
            var now = performance.now();
            if (now - lastSpawn > 55) { lastSpawn = now; spawn(); ensure(); }
        }, { passive: true });

        size();
        window.addEventListener('resize', size);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { heroEffect(); pageEffect(); });
    } else {
        heroEffect();
        pageEffect();
    }
})();
