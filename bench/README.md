# Headless benchmarks

Run a build in headless Chromium (software WebGL) with no driving. Frame *times* here say nothing about a phone;
the *counts* (draw calls, triangles, render-target switches, readbacks, shader compiles, resizes) are reliable for comparing versions.

    cd bench && npm i three@0.160.0
    node bench.js ..            # per-frame draw calls / triangles / framebuffer switches on autopilot
    node breakdown.js ..        # same state for every build (seed 424242, car held, light 0, scale 0.6), work per object and render target
    node churn.js .. 120        # 2-minute autopilot drive: resizes, MSAA reallocations, GPU readbacks, new shaders
    node lateshaders.js .. 303705855 5   # shaders compiled after the load-time warm-up, fast-forwarding 5 km of a seed

Each takes a folder containing index.html. Three.js is served locally in place of the jsdelivr copy.
