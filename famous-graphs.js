/*
 * Copyright (c) 2018-2026 eAbhiSoft — Abhinav Jha (aBITnav)
 * Licensed under the eAbhiSoft Public License v1.0 (EASL-1.0)
 * SPDX-License-Identifier: LicenseRef-EASL-1.0
 * https://eabhisoft.github.io/eAbhiSoft/license.html
 */

/**
 * Famous Graphs & Mathematical Insights Library (27 Iconic Curves)
 * Categories: AI & Probability, Physics & Signals, Calculus & Analysis,
 * Polar Classics, and Parametric Geometry.
 *
 * Works identically in browsers (globalThis.FamousGraphs), Node.js, and JSC.
 */
const FamousGraphs = (() => {
  'use strict';

  const CATEGORIES = Object.freeze([
    'AI & Probability',
    'Physics & Signals',
    'Calculus & Analysis',
    'Polar Classics',
    'Parametric Geometry',
  ]);

  const FAMOUS_GRAPHS = Object.freeze([
    /* =====================================================================
     * 1. AI & PROBABILITY (5)
     * ===================================================================== */
    {
      id: 'gaussian-bell',
      name: 'Gaussian Bell Curve (Normal PDF)',
      category: 'AI & Probability',
      mode: 'cartesian',
      badge: 'Probability',
      domainHint: 'x ∈ ℝ',
      expressions: ['exp(-x^2/2)/sqrt(2*pi)'],
      curveLabels: ['φ(x) = N(0, 1)'],
      viewport: { xMin: -4.2, xMax: 4.2, yMin: -0.06, yMax: 0.46 },
      integralRange: {
        a: -1,
        b: 1,
        aExpr: '-1',
        bExpr: '1',
        label: '68.27% within ±1σ',
      },
      equationDisplay: 'φ(x) = (1 / √(2π)) · e^(−x²/2)',
      summary:
        'The universal attractor of summed independent random variables via the Central Limit Theorem, maximizing differential entropy for fixed variance.',
      mathInsights: [
        'Peak density is 1/√(2π) ≈ 0.3989 at x = 0, with exact inflection points at x = ±1 (one standard deviation).',
        'Total area ∫₋∞^∞ φ(x) dx = 1, even though φ(x) has no elementary antiderivative (requiring the error function erf).',
        'Eigenfunction of the Fourier transform: the frequency spectrum of a Gaussian pulse is itself a Gaussian.',
      ],
      realWorldApps: [
        'Weight initialization, variational autoencoders (VAEs), and Gaussian diffusion noise schedules in generative AI.',
        'Kalman filtering, sensor noise modeling, and 6-sigma manufacturing quality control.',
        'Ground-state harmonic oscillator wavefunctions in quantum mechanics.',
      ],
      didYouKnow:
        'Abraham de Moivre discovered the bell curve in 1733 while approximating binomial coin-flip odds — 76 years before Carl Friedrich Gauss used it to predict asteroid orbits.',
    },
    {
      id: 'sigmoid-logistic',
      name: 'Sigmoid & Derivative (Logistic)',
      category: 'AI & Probability',
      mode: 'cartesian',
      badge: 'Neural Nets',
      domainHint: 'x ∈ ℝ',
      expressions: ['1/(1+exp(-x))', 'exp(-x)/(1+exp(-x))^2'],
      curveLabels: ['σ(x)', "σ′(x) = σ(x)(1 − σ(x))"],
      viewport: { xMin: -6.5, xMax: 6.5, yMin: -0.12, yMax: 1.16 },
      integralRange: {
        a: -2,
        b: 2,
        aExpr: '-2',
        bExpr: '2',
        label: 'Symmetric transition band',
      },
      equationDisplay: 'σ(x) = 1 / (1 + e^(−x))   &   σ′(x) = σ(x)(1 − σ(x))',
      summary:
        'Smoothly squashes real-valued log-odds onto (0, 1) probabilities while illustrating the vanishing gradient ceiling of deep sigmoid stacks.',
      mathInsights: [
        'Satisfies the self-referential ODE σ′(x) = σ(x)(1 − σ(x)), peaking at σ′(0) = 0.25 with an inflection point at (0, 0.5).',
        'Because σ′(x) ≤ 0.25 everywhere, backpropagating through L layers shrinks gradients by at least 4⁻ᴸ (vanishing gradients).',
        'Point-symmetric around (0, 0.5): σ(−x) = 1 − σ(x), making it the exact inverse of the logit function ln(p/(1−p)).',
      ],
      realWorldApps: [
        'Binary classification output heads, logistic regression, and gating mechanisms in LSTMs & GRUs.',
        'Elo chess rating win-probability curves and Bradley–Terry RLHF reward models.',
        'Dose-response pharmacology and Michaelis–Menten saturation curves.',
      ],
      didYouKnow:
        'Every time you train a binary cross-entropy classifier with a sigmoid output, the messy derivative cancels cleanly to (ŷ − y) — one of the happiest algebraic cancellations in ML.',
    },
    {
      id: 'silu-swish-softplus',
      name: 'SiLU / Swish vs. Softplus',
      category: 'AI & Probability',
      mode: 'cartesian',
      badge: 'LLM Activations',
      domainHint: 'x ∈ ℝ',
      expressions: ['x/(1+exp(-x))', 'ln(1+exp(x))'],
      curveLabels: ['SiLU(x) = x·σ(x)', 'Softplus(x) = ln(1 + eˣ)'],
      viewport: { xMin: -5.5, xMax: 5.5, yMin: -0.75, yMax: 4.5 },
      equationDisplay: 'SiLU(x) = x / (1 + e^(−x))   vs.   Softplus(x) = ln(1 + eˣ)',
      summary:
        'Modern smooth alternatives to ReLU: Swish/SiLU introduces a subtle negative dip for better gradient flow, while Softplus is ReLU’s exact smooth integral of Sigmoid.',
      mathInsights: [
        'SiLU is non-monotonic: it dips to a global minimum of ≈ −0.2785 at x ≈ −1.2785, creating a slight negative regularization zone.',
        'Softplus is strictly convex and positive everywhere, with exact derivative d/dx ln(1 + eˣ) = σ(x) and intercept ln(2) ≈ 0.693.',
        'Both asymptotically approach y = x as x → +∞ and y = 0 as x → −∞, eliminating ReLU’s "dead neuron" zero-gradient kink.',
      ],
      realWorldApps: [
        'SwiGLU feed-forward blocks inside LLaMA, Gemma, PaLM, and modern Transformer LLMs.',
        'Smooth positive-variance parameterizations (Softplus) in probabilistic neural networks and reinforcement learning policies.',
        'Computer vision backbones such as EfficientNet and MobileNetV3.',
      ],
      didYouKnow:
        'Google Brain discovered Swish via automated neural architecture search in 2017, only to realize it matched the Sigmoid-weighted Linear Unit (SiLU) derived independently from reinforcement learning.',
    },
    {
      id: 'shannon-entropy',
      name: 'Shannon Binary Entropy',
      category: 'AI & Probability',
      mode: 'cartesian',
      badge: 'Information Theory',
      domainHint: 'p ∈ (0, 1)',
      expressions: ['-(x*log2(x)+(1-x)*log2(1-x))'],
      curveLabels: ['H₂(p) in bits'],
      viewport: { xMin: -0.08, xMax: 1.08, yMin: -0.12, yMax: 1.16 },
      integralRange: {
        a: 0.001,
        b: 0.999,
        aExpr: '0.001',
        bExpr: '0.999',
        label: 'Mean entropy ≈ 0.7213 bits',
      },
      equationDisplay: 'H₂(p) = −[ p·log₂(p) + (1 − p)·log₂(1 − p) ]',
      summary:
        'Quantifies the minimum average bits required to encode a Bernoulli event of probability p — peaking at 1 bit for maximum surprise (a fair coin).',
      mathInsights: [
        'Strictly concave on (0, 1) with unique maximum H₂(0.5) = 1 bit and vertical tangent slopes (±∞) as p → 0⁺ or p → 1⁻.',
        'Symmetric across p = 0.5: a biased coin landing heads 90% of the time carries the same 0.469 bits/flip as one landing tails 90%.',
        'Area under the curve ∫₀¹ H₂(p) dp = 1 / (2 ln 2) ≈ 0.72135 bits.',
      ],
      realWorldApps: [
        'Data compression limits (Huffman & arithmetic coding) and 5G/satellite channel capacity bounds.',
        'Information-gain splitting criteria in decision trees (ID3, C4.5) and cross-entropy loss in LLMs.',
        'Cryptographic randomness auditing and physical thermodynamic entropy analogies.',
      ],
      didYouKnow:
        'When Claude Shannon hesitated over what to name his uncertainty formula in 1948, John von Neumann reportedly advised: "Call it entropy — nobody knows what entropy really is, so in a debate you will always have the advantage."',
    },
    {
      id: 'tanh-sech2',
      name: 'Hyperbolic Tangent & Sech²',
      category: 'AI & Probability',
      mode: 'cartesian',
      badge: 'Activations',
      domainHint: 'x ∈ ℝ',
      expressions: ['tanh(x)', '1 - tanh(x)^2'],
      curveLabels: ['tanh(x)', 'sech²(x) = 1 − tanh²(x)'],
      viewport: { xMin: -5.2, xMax: 5.2, yMin: -1.28, yMax: 1.28 },
      equationDisplay: 'y₁ = tanh(x)   &   y₂ = sech²(x) = 1 − tanh²(x)',
      summary:
        'Zero-centered activation with unit slope at the origin, paired with its bell-shaped sech² derivative that also solves the KdV soliton wave equation.',
      mathInsights: [
        'Odd function (tanh(−x) = −tanh(x)) bounded strictly between horizontal asymptotes y = −1 and y = +1.',
        'Derivative sech²(x) peaks at 1.0 when x = 0 — four times stronger than Sigmoid’s 0.25 peak gradient.',
        'Directly related to Sigmoid via affine scaling: tanh(x) = 2σ(2x) − 1.',
      ],
      realWorldApps: [
        'Zero-centered hidden layers in RNNs, LSTM cell state updates, and continuous-control RL action squashing.',
        'Solitary ocean waves and optical fiber solitons governed by the Korteweg–de Vries (KdV) equation.',
        'Magnetic domain-wall profiles (Bloch walls) and special-relativity velocity addition (rapidity).',
      ],
      didYouKnow:
        'In special relativity, velocities do not add linearly — rapidities do! Combining two collinear boosts simply adds their atanh(v/c) values and applies tanh.',
    },

    /* =====================================================================
     * 2. PHYSICS & SIGNALS (7)
     * ===================================================================== */
    {
      id: 'sinc-cardinal',
      name: 'Sinc Function — Cardinal Sine',
      category: 'Physics & Signals',
      mode: 'cartesian',
      badge: 'DSP & Optics',
      domainHint: 'x ∈ ℝ',
      expressions: ['sin(pi*x)/(pi*x)'],
      curveLabels: ['sinc(x) = sin(πx)/(πx)'],
      viewport: { xMin: -6.2, xMax: 6.2, yMin: -0.34, yMax: 1.18 },
      integralRange: {
        a: -1,
        b: 1,
        aExpr: '-1',
        bExpr: '1',
        label: 'Main lobe (~90.3% energy)',
      },
      equationDisplay: 'sinc(x) = sin(πx) / (πx),   sinc(0) = 1',
      summary:
        'The impulse response of an ideal brick-wall low-pass filter and the exact kernel of Nyquist–Shannon sampling reconstruction.',
      mathInsights: [
        'Removable singularity at x = 0 with limit 1, and exact zeros at every nonzero integer x = ±1, ±2, ±3, … (orthogonal shifted basis!).',
        'Total signed area ∫₋∞^∞ sinc(x) dx = 1 and total squared energy ∫₋∞^∞ sinc²(x) dx = 1, yet ∫|sinc(x)| dx diverges logarithmically.',
        'First negative sidelobe dips to −0.2172 (~ −13.26 dB) near x ≈ ±1.4303.',
      ],
      realWorldApps: [
        'Whittaker–Shannon digital-to-analog audio/RF signal reconstruction without aliasing.',
        'Single-slit Fraunhofer optical diffraction intensity patterns (I ∝ sinc²).',
        'Phased-array radar/5G antenna beamforming radiation lobes and Lanczos image resampling.',
      ],
      didYouKnow:
        'Because sinc(x) extends infinitely in both past and future time, a truly "ideal" brick-wall low-pass filter is non-causal — it would have to start ringing before the input signal even arrives!',
    },
    {
      id: 'damped-oscillator',
      name: 'Damped Harmonic Oscillator',
      category: 'Physics & Signals',
      mode: 'cartesian',
      badge: 'Control & Mechanics',
      domainHint: 't ≥ 0',
      expressions: ['exp(-0.25*x)*cos(3*x)', 'exp(-0.25*x)'],
      curveLabels: ['x(t) = e^(−0.25t)·cos(3t)', 'Decay envelope e^(−0.25t)'],
      viewport: { xMin: -0.5, xMax: 12.5, yMin: -1.18, yMax: 1.24 },
      integralRange: {
        a: 0,
        b: 6,
        aExpr: '0',
        bExpr: '6',
        label: 'Net impulse displacement',
      },
      equationDisplay: 'y(t) = e^(−ζωₙt)·cos(ω_d·t),   envelope = e^(−0.25t)',
      summary:
        'Canonical underdamped transient response of RLC circuits, automotive suspensions, and second-order PID feedback controllers.',
      mathInsights: [
        'Exponential envelope e^(−0.25t) drops to 1/e (36.8%) every time constant τ = 4 seconds, with damping ratio ζ ≈ 0.083.',
        'Notice that local maxima occur slightly BEFORE the tangency points with the decay envelope because the envelope itself slopes downward.',
        'Logarithmic decrement between consecutive peaks is δ = 2π·0.25/3 ≈ 0.5236, directly identifying system Q-factor (Q ≈ 6.02).',
      ],
      realWorldApps: [
        'RLC filter ringing, MEMS accelerometer step response, and buck-converter transient stability.',
        'Vehicle shock absorbers, skyscraper tuned mass dampers, and seismic response spectra.',
        'Acoustic decay of plucked guitar strings and resonant cavity ring-down spectroscopy.',
      ],
      didYouKnow:
        'High-precision atomic clocks and laser cavities are rated by their Q-factor: optical mirrors can achieve Q > 10¹⁰, meaning light oscillates billions of times before its envelope decays by 1/e.',
    },
    {
      id: 'fourier-square-gibbs',
      name: 'Fourier Square Wave & Gibbs',
      category: 'Physics & Signals',
      mode: 'cartesian',
      badge: 'Harmonic Analysis',
      domainHint: 'x ∈ ℝ',
      expressions: ['(4/pi)*(sin(x)+sin(3*x)/3+sin(5*x)/5+sin(7*x)/7)'],
      curveLabels: ['S₇(x) — 4 odd harmonics'],
      viewport: { xMin: -6.8, xMax: 6.8, yMin: -1.45, yMax: 1.45 },
      integralRange: {
        a: 0,
        b: Math.PI,
        aExpr: '0',
        bExpr: 'pi',
        label: 'Half-cycle area',
      },
      equationDisplay: 'S₇(x) = (4/π) · [ sin(x) + sin(3x)/3 + sin(5x)/5 + sin(7x)/7 ]',
      summary:
        'Constructs a discontinuous square wave purely from smooth odd-harmonic sinusoids — revealing the stubborn ~9% Gibbs overshoot near every jump.',
      mathInsights: [
        'Only odd harmonics (1, 3, 5, 7, …) appear with amplitudes 1/k because a square wave is both odd-symmetric and half-wave anti-symmetric.',
        'Gibbs Phenomenon: even as you sum 10,000 harmonics, the overshoot near x = 0, ±π never vanishes — it converges to ≈ 8.95% of the jump height (Wilbraham–Gibbs constant).',
        'By Parseval’s theorem, the sum of squared amplitudes implies the celebrated Basel odd-square identity 1 + 1/9 + 1/25 + … = π²/8.',
      ],
      realWorldApps: [
        'High-speed PCB clock integrity, ringing artifacts on oscilloscope traces, and transmission-line bandwidth budgets.',
        'JPEG/MPEG ringing halos around sharp high-contrast edges and MRI truncation artifacts.',
        'Additive audio synthesizers generating brassy hollow clarinet/chiptune timbres.',
      ],
      didYouKnow:
        'Henry Wilbraham published the exact 9% overshoot math in 1848, 51 years before J. Willard Gibbs — yet it stayed forgotten until Albert Michelson’s mechanical harmonic analyzer stubbornly drew "horns" on square waves!',
    },
    {
      id: 'mexican-hat-wavelet',
      name: 'Mexican Hat / Ricker Wavelet',
      category: 'Physics & Signals',
      mode: 'cartesian',
      badge: 'Wavelets & Vision',
      domainHint: 'x ∈ ℝ',
      expressions: ['(1-x^2)*exp(-x^2/2)'],
      curveLabels: ['ψ(x) = (1 − x²)e^(−x²/2)'],
      viewport: { xMin: -4.8, xMax: 4.8, yMin: -0.6, yMax: 1.18 },
      integralRange: {
        a: -1,
        b: 1,
        aExpr: '-1',
        bExpr: '1',
        label: 'Positive center lobe',
      },
      equationDisplay: 'ψ(x) = (1 − x²) · e^(−x²/2)',
      summary:
        'Negative second derivative of a Gaussian — a zero-mean, localized band-pass wavelet celebrated in seismology, computer vision, and neuroscience.',
      mathInsights: [
        'Exact roots at x = ±1, central peak ψ(0) = 1, and symmetric negative troughs at x = ±√3 ≈ ±1.732 with value −2e^(−3/2) ≈ −0.4463.',
        'Zero-mean admissibility: ∫₋∞^∞ ψ(x) dx = 0, meaning constant DC backgrounds produce zero response.',
        'Simultaneously well-localized in both space/time and frequency (close to the Heisenberg–Gabor uncertainty limit).',
      ],
      realWorldApps: [
        'Laplacian-of-Gaussian (LoG) blob & edge detection in computer vision (SIFT/scale-space).',
        'Oil/gas & earthquake reflection seismology (Ricker source pulse modeling).',
        'Center-surround receptive fields of retinal ganglion cells in biological vision.',
      ],
      didYouKnow:
        'Your own retina runs a real-time 2D Mexican Hat filter before visual signals ever leave the optic nerve — sharpening edges while compressing uniform illumination.',
    },
    {
      id: 'wave-packet-beats',
      name: 'Wave Packet / Acoustic Beats',
      category: 'Physics & Signals',
      mode: 'cartesian',
      badge: 'Acoustics & RF',
      domainHint: 'x ∈ ℝ',
      expressions: ['cos(0.5*x)*cos(6*x)', 'cos(0.5*x)'],
      curveLabels: ['Carrier × Envelope', 'Beat envelope cos(0.5x)'],
      viewport: { xMin: -8.5, xMax: 8.5, yMin: -1.32, yMax: 1.32 },
      equationDisplay: 'y(x) = cos(0.5x)·cos(6x) = ½[ cos(5.5x) + cos(6.5x) ]',
      summary:
        'Superposition of two closely spaced frequencies (5.5 and 6.5 rad/s), illustrating carrier phase velocity versus slow envelope group velocity.',
      mathInsights: [
        'By product-to-sum trigonometry, multiplying a slow envelope cos(Δω·t) by a fast carrier cos(ω₀·t) equals summing two pure tones at ω₀ ± Δω.',
        'Envelope nodes occur every Δx = 2π (x = ±π, ±3π, …), producing an audible beat frequency of |f₁ − f₂| = 2·(0.5)/(2π).',
        'Energy and information propagate at the group velocity of the outer packet rather than the inner phase ripples.',
      ],
      realWorldApps: [
        'AM radio double-sideband suppressed-carrier (DSB-SC) modulation and heterodyne receivers.',
        'Piano/guitar tuning by ear (eliminating slow acoustic beats between strings).',
        'Quantum mechanical wave packets and femtosecond optical laser pulse dispersion.',
      ],
      didYouKnow:
        'Aircraft twin-propeller pilots synchronize engine RPMs specifically to eliminate low-frequency cabin beat patterns that cause intense acoustic fatigue.',
    },
    {
      id: 'catenary-vs-parabola',
      name: 'Catenary vs. Parabola',
      category: 'Physics & Signals',
      mode: 'cartesian',
      badge: 'Structural Physics',
      domainHint: 'x ∈ ℝ',
      expressions: ['cosh(x)', '1 + x^2/2'],
      curveLabels: ['Catenary cosh(x)', 'Parabola 1 + x²/2'],
      viewport: { xMin: -3.2, xMax: 3.2, yMin: -0.35, yMax: 8.5 },
      integralRange: {
        a: -1.5,
        b: 1.5,
        aExpr: '-1.5',
        bExpr: '1.5',
        label: 'Catenary area = arc length!',
      },
      equationDisplay: 'y₁ = cosh(x)   vs.   y₂ = 1 + x²/2',
      summary:
        'Why a freely hanging cable is NOT a parabola — both match to 3rd order near the vertex, but the catenary rises exponentially steeper under pure self-weight.',
      mathInsights: [
        'Taylor series cosh(x) = 1 + x²/2 + x⁴/24 + … matches the parabola 1 + x²/2 identically through curvature y″(0) = 1, diverging by x⁴/24.',
        'Remarkable geometric property: the area under cosh(x) over [a, b] equals its exact arc length ∫ₐᵇ √(1 + sinh²x) dx = sinh(b) − sinh(a)!',
        'When inverted, a catenary arch channels pure compressive force along its centerline with zero bending moment.',
      ],
      realWorldApps: [
        'St. Louis Gateway Arch (weighted inverted catenary) and Antoni Gaudí’s Sagrada Família vaulting.',
        'High-voltage overhead power transmission sag calculations and offshore mooring chains.',
        'Suspension bridge cables transition from catenary (unloaded) toward parabola once carrying a uniform horizontal road deck.',
      ],
      didYouKnow:
        'Galileo Galilei mistakenly claimed in 1638 that a hanging chain forms a parabola; 53 years later, Huygens, Leibniz, and Johann Bernoulli independently proved it is cosh(x) in a public 1691 challenge.',
    },
    {
      id: 'bateman-impulse',
      name: 'Double-Exponential / Bateman',
      category: 'Physics & Signals',
      mode: 'cartesian',
      badge: 'Transient Kinetics',
      domainHint: 't ≥ 0',
      expressions: ['2*(exp(-0.4*x)-exp(-2*x))'],
      curveLabels: ['h(t) = 2(e^(−0.4t) − e^(−2t))'],
      viewport: { xMin: -0.4, xMax: 11.5, yMin: -0.2, yMax: 1.48 },
      integralRange: {
        a: 0,
        b: 8,
        aExpr: '0',
        bExpr: '8',
        label: 'Total dose AUC (∞ limit = 4.0)',
      },
      equationDisplay: 'h(t) = 2 · (e^(−0.4t) − e^(−2t))',
      summary:
        'Fast-rise, slow-decay causal impulse governing lightning surges, synaptic postsynaptic potentials, drug absorption, and radioactive decay chains.',
      mathInsights: [
        'Reaches exact peak at t_peak = ln(2 / 0.4) / (2 − 0.4) = ln(5)/1.6 ≈ 1.0059 with peak amplitude ≈ 1.0699.',
        'Exact total Area Under the Curve (AUC) over [0, ∞) is 2·(1/0.4 − 1/2) = 4.0 — central to pharmacokinetics dosing.',
        'Inflection point on the tail occurs at t = 2·t_peak ≈ 2.0118, transitioning from concave-down peak to exponential washout.',
      ],
      realWorldApps: [
        'Lightning & ESD surge test waveforms (IEC 61000-4-5 1.2/50 μs double-exponential pulses).',
        'Pharmacokinetic blood-plasma concentration after oral drug administration (Bateman equation).',
        'Excitatory postsynaptic currents (EPSCs) in spiking neural network models and nuclear decay chains.',
      ],
      didYouKnow:
        'The same 1910 Bateman equation originally solved for radium radioactive daughter isotopes now calculates how quickly ibuprofen peaks in your bloodstream.',
    },

    /* =====================================================================
     * 3. CALCULUS & ANALYSIS (4)
     * ===================================================================== */
    {
      id: 'witch-of-agnesi',
      name: 'Witch of Agnesi / Lorentzian',
      category: 'Calculus & Analysis',
      mode: 'cartesian',
      badge: 'Spectroscopy',
      domainHint: 'x ∈ ℝ',
      expressions: ['8/(x^2+4)'],
      curveLabels: ['y = 8 / (x² + 4)'],
      viewport: { xMin: -8.5, xMax: 8.5, yMin: -0.25, yMax: 2.38 },
      integralRange: {
        a: -2,
        b: 2,
        aExpr: '-2',
        bExpr: '2',
        label: 'FWHM band (exact 50% area = 2π)',
      },
      equationDisplay: 'y = 8 / (x² + 4) = 2a³ / (x² + a²),  a = 2',
      summary:
        'Heavy-tailed bell curve identical to the Cauchy distribution and Lorentzian spectral resonance line — famous for having an undefined mean and variance.',
      mathInsights: [
        'Peak y(0) = 2 with half-maximum height y = 1 at x = ±2 (Full Width at Half Maximum = 4); inflection points lie at x = ±2/√3 ≈ ±1.155.',
        'Total area ∫₋∞^∞ 8/(x²+4) dx = 4π — exactly four times the area of the generating circle of diameter 2 (area π)!',
        'As a Cauchy probability density, its 1/x² tails decay so slowly that sample averages NEVER converge (violating the Law of Large Numbers).',
      ],
      realWorldApps: [
        'Atomic emission/absorption spectral line broadening (Lorentzian resonance profile) and MRI NMR peaks.',
        'Resonant RLC band-pass power transfer curves and Breit–Wigner particle physics cross-sections.',
        'Heavy-tailed outlier-robust regression losses and Cauchy-distributed financial tail-risk models.',
      ],
      didYouKnow:
        'The quirky "Witch" name is an 1801 mistranslation! Maria Gaetana Agnesi called it "la versiera" (Latin "versoria", a rope turning a sail), which Cambridge professor John Colson confused with "l’avversiera" (Italian for female goblin/witch).',
    },
    {
      id: 'gamma-erlang-envelope',
      name: 'Gamma / Erlang Peak Envelope',
      category: 'Calculus & Analysis',
      mode: 'cartesian',
      badge: 'Queueing & Factorials',
      domainHint: 'x ≥ 0',
      expressions: ['x^3*exp(-x)'],
      curveLabels: ['g(x) = x³·e^(−x)'],
      viewport: { xMin: -0.4, xMax: 11.5, yMin: -0.2, yMax: 1.65 },
      integralRange: {
        a: 0,
        b: 8,
        aExpr: '0',
        bExpr: '8',
        label: '∫₀^∞ x³e⁻ˣ dx = Γ(4) = 3! = 6',
      },
      equationDisplay: 'g(x) = x³ · e^(−x)   (unnormalized Erlang-4 / Γ(4) integrand)',
      summary:
        'Visualizes the Gamma function integrand Γ(4) = ∫₀^∞ x³e⁻ˣ dx = 3! = 6, modeling the waiting time for 4 independent Poisson arrivals.',
      mathInsights: [
        'Exact global maximum occurs at x = n = 3 with peak height 27/e³ ≈ 1.3442 (illustrating Stirling’s Laplace approximation for n!).',
        'Integrates analytically over [0, ∞) to exactly 3! = 6; dividing by 6 yields the Erlang-4 probability density function.',
        'Right-skewed with inflection points at x = 3 ± √3 ≈ 1.268 and 4.732, and triple-zero flatness at the origin.',
      ],
      realWorldApps: [
        'Telecom call-center & cloud server queueing latency distributions (Erlang-k service times).',
        'Reliability engineering (time until the k-th redundant component fails) and rainfall modeling.',
        'Analytic continuation of factorials Γ(z) throughout quantum field theory and Bayesian conjugate priors.',
      ],
      didYouKnow:
        'Approximating xⁿe⁻ˣ around its peak x = n with a Gaussian bell curve immediately derives Stirling’s famous formula n! ≈ √(2πn)·(n/e)ⁿ!',
    },
    {
      id: 'weierstrass-fractal',
      name: 'Weierstrass Multi-Harmonic Fractal',
      category: 'Calculus & Analysis',
      mode: 'cartesian',
      badge: 'Real Analysis',
      domainHint: 'x ∈ ℝ',
      expressions: ['cos(x) + 0.5*cos(3*x) + 0.25*cos(9*x) + 0.125*cos(27*x)'],
      curveLabels: ['W₄(x) — 4 octave scales'],
      viewport: { xMin: -3.5, xMax: 3.5, yMin: -2.15, yMax: 2.15 },
      equationDisplay: 'W₄(x) = ∑_{n=0}^{3} (0.5)ⁿ · cos(3ⁿ·x)',
      summary:
        'A 4-stage truncation of Karl Weierstrass’s 1872 "monster" — continuous everywhere yet infinitely jagged and nowhere differentiable in the limit.',
      mathInsights: [
        'Amplitudes decay geometrically as 0.5ⁿ (converging uniformly by Weierstrass M-test, bounded by |W(x)| ≤ 2), while frequencies triple as 3ⁿ.',
        'Each term’s peak slope scales as (0.5 · 3)ⁿ = 1.5ⁿ → ∞, destroying any finite derivative as n → ∞ even though the curve never breaks!',
        'Self-affine fractal geometry: zooming in horizontally by 3× and vertically by 2× reproduces the exact same jagged texture (Hausdorff dimension ≈ 1.369).',
      ],
      realWorldApps: [
        'Procedural terrain synthesis (fractal Brownian motion / Perlin-octave mountains) in 3D graphics.',
        'Modeling rough financial asset price paths and turbulent velocity fluctuations.',
        'Stress-testing numerical differentiators, adaptive quadrature, and signal denoising filters.',
      ],
      didYouKnow:
        'Henri Poincaré recoiled from Weierstrass’s curve in 1899, calling such functions "an outrage against common sense" — before Mandelbrot showed nature itself prefers fractals over smooth Euclidean lines.',
    },
    {
      id: 'logistic-growth',
      name: 'Logistic Growth & Carrying Capacity',
      category: 'Calculus & Analysis',
      mode: 'cartesian',
      badge: 'Dynamical Systems',
      domainHint: 't ≥ 0',
      expressions: ['10/(1+9*exp(-0.6*x))'],
      curveLabels: ['P(t), K = 10, P₀ = 1'],
      viewport: { xMin: -2.2, xMax: 14.0, yMin: -0.8, yMax: 11.4 },
      integralRange: {
        a: 0,
        b: 10,
        aExpr: '0',
        bExpr: '10',
        label: 'Cumulative population-time',
      },
      equationDisplay: 'P(t) = 10 / (1 + 9·e^(−0.6t)),   dP/dt = 0.6·P·(1 − P/10)',
      summary:
        'Verhulst’s S-curve solution for resource-limited growth: exponential takeoff early, peak growth at half-capacity, and smooth saturation at K = 10.',
      mathInsights: [
        'Starts at P(0) = 1 and accelerates until the exact inflection point t* = ln(9)/0.6 ≈ 3.662, where P(t*) = K/2 = 5.',
        'Maximum instantaneous growth rate occurs at P = K/2: dP/dt|_max = rK/4 = 1.5 units/time — the basis of Maximum Sustainable Yield.',
        'Has two equilibrium fixed points: P = 0 (unstable repeller) and P = K = 10 (globally stable attractor for all P₀ > 0).',
      ],
      realWorldApps: [
        'Epidemiological SIS infection curves, microbial fermentation, and ecosystem carrying-capacity models.',
        'Technology adoption S-curves (smartphones, EVs, solar capacity) and Bass diffusion forecasting.',
        'Autocatalytic chemical reaction kinetics and tumor growth modeling.',
      ],
      didYouKnow:
        'While the continuous logistic ODE is completely smooth and predictable, its simple discrete cousin x_{n+1} = r·x_n(1 − x_n) erupts into full deterministic chaos at r > 3.57!',
    },

    /* =====================================================================
     * 4. POLAR CLASSICS (5)
     * ===================================================================== */
    {
      id: 'temple-fay-butterfly',
      name: 'Temple Fay Butterfly Curve',
      category: 'Polar Classics',
      mode: 'polar',
      badge: 'Transcendental Polar',
      domainHint: 'θ ∈ [0, 12π]',
      expressions: ['exp(sin(theta)) - 2*cos(4*theta) + sin((2*theta - pi)/24)^5'],
      curveLabels: ['r(θ) Butterfly'],
      paramRange: { min: 0, max: 12 * Math.PI, minExpr: '0', maxExpr: '12*pi' },
      viewport: { xMin: -4.8, xMax: 4.8, yMin: -3.6, yMax: 4.6 },
      equationDisplay: 'r(θ) = e^(sin θ) − 2cos(4θ) + sin⁵((2θ − π) / 24)',
      summary:
        'Discovered in 1989 by Temple H. Fay — three compact transcendental terms conspire over 6+ full revolutions to weave intricate multi-layered butterfly wings.',
      mathInsights: [
        'The e^(sin θ) term scales the upper wings larger than the lower wings, while −2cos(4θ) carves out the four primary wing lobes.',
        'The ultra-slow modulation sin⁵((2θ − π)/24) gently shifts each successive revolution over 12π radians, creating feathery nested wing veins.',
        'Exhibits bilateral mirror symmetry across the vertical y-axis (θ = π/2) because every term is invariant under θ ↦ π − θ.',
      ],
      realWorldApps: [
        'High-precision stress test for polar plotters, CNC toolpath interpolation, and adaptive step-size samplers.',
        'Parametric generative art, laser galvanometer light-show choreography, and mathematical education.',
        'Visual demonstration of harmonic beat-frequency layering in polar coordinates.',
      ],
      didYouKnow:
        'Temple Fay stumbled upon this curve while experimenting with Mathematica plots at the University of Southern Mississippi and published it in the American Mathematical Monthly in 1989.',
    },
    {
      id: 'cardioid',
      name: 'Cardioid',
      category: 'Polar Classics',
      mode: 'polar',
      badge: 'Optics & Audio',
      domainHint: 'θ ∈ [0, 2π]',
      expressions: ['2*(1 + cos(theta))'],
      curveLabels: ['r(θ) = 2(1 + cos θ)'],
      paramRange: { min: 0, max: 2 * Math.PI, minExpr: '0', maxExpr: '2*pi' },
      viewport: { xMin: -1.4, xMax: 4.6, yMin: -3.1, yMax: 3.1 },
      equationDisplay: 'r(θ) = 2 · (1 + cos θ)',
      summary:
        'Traced by a point on a circle rolling around an identical fixed circle — appearing everywhere from coffee-cup light caustics to studio microphones.',
      mathInsights: [
        'Sharp inward cusp at the origin (r = 0 when θ = π) and maximum reach r = 4 at θ = 0.',
        'Exact enclosed area is A = 6π ≈ 18.85 — precisely 6× the area of the rolling circle of radius 1!',
        'Exact perimeter is L = 16 (for r = 2(1+cos θ)) — a purely rational integer with NO factor of π!',
      ],
      realWorldApps: [
        'Cardioid studio & broadcast microphone pickup patterns (maximum front sensitivity at 0°, deep null rejection at 180°).',
        'Catacaustic bright curve shining inside a coffee mug lit from the side.',
        'The main central bulb of the Mandelbrot fractal set is an exact mathematical cardioid!',
      ],
      didYouKnow:
        'Every time sunlight reflects off the inner rim of a cylindrical coffee cup onto the liquid surface, the bright heart-shaped light caustic you see is an exact cardioid.',
    },
    {
      id: 'rhodonea-8-petal',
      name: 'Rhodonea / 8-Petal Rose',
      category: 'Polar Classics',
      mode: 'polar',
      badge: 'Harmonic Symmetry',
      domainHint: 'θ ∈ [0, 2π]',
      expressions: ['3*cos(4*theta)'],
      curveLabels: ['r(θ) = 3·cos(4θ)'],
      paramRange: { min: 0, max: 2 * Math.PI, minExpr: '0', maxExpr: '2*pi' },
      viewport: { xMin: -3.6, xMax: 3.6, yMin: -3.6, yMax: 3.6 },
      equationDisplay: 'r(θ) = 3 · cos(4θ)',
      summary:
        'An 8-fold polar harmonic rose illustrating why even angular frequencies double the petal count via signed negative radii.',
      mathInsights: [
        'For r = a·cos(kθ): even integer k produces 2k petals (here k = 4 → 8 petals), whereas odd k traces only k petals twice over [0, 2π].',
        'Total enclosed area is ½πa² = 4.5π ≈ 14.137 — exactly half the area of its circumscribing circle of radius 3, independent of k (for any even k)!',
        'Every petal tip touches the bounding circle r = 3 at angles θ = mπ/4, passing smoothly through the origin 8 times.',
      ],
      realWorldApps: [
        'Antenna array radiation patterns, acoustic transducer multipoles, and quantum d/f atomic orbital cross-sections.',
        'Mechanical cam profiles, planetary gear epicycloids, and architectural rosette tracery.',
        'Harmonic analysis of rotating machinery vibrations (order tracking).',
      ],
      didYouKnow:
        'Italian mathematician Guido Grandi named these curves "rhodonea" (from Greek for rose) in 1723 — and remarkably, whether a rose has 4, 8, or 1,000 even petals, their combined area is always exactly half the enclosing disk!',
    },
    {
      id: 'archimedean-spiral',
      name: 'Archimedean Spiral',
      category: 'Polar Classics',
      mode: 'polar',
      badge: 'Uniform Spacing',
      domainHint: 'θ ∈ [0, 12π]',
      expressions: ['0.22*theta'],
      curveLabels: ['r(θ) = 0.22·θ'],
      paramRange: { min: 0, max: 12 * Math.PI, minExpr: '0', maxExpr: '12*pi' },
      viewport: { xMin: -9.2, xMax: 9.2, yMin: -9.2, yMax: 9.2 },
      equationDisplay: 'r(θ) = 0.22 · θ',
      summary:
        'Constant-separation linear spiral where every full turn widens the radius by an identical pitch Δr = 2πa ≈ 1.382.',
      mathInsights: [
        'Successive turns maintain a strictly constant radial gap Δr = 2π(0.22) ≈ 1.3823 regardless of how far out you go.',
        'A point moving outward at constant radial speed along a uniformly rotating turntable traces an exact Archimedean spiral.',
        'Archimedes proved in 225 BCE that the area swept in the first revolution equals exactly ⅓ of the enclosing circle’s area (a triumph of proto-calculus!).',
      ],
      realWorldApps: [
        'Vinyl LP record grooves, CD/DVD optical tracks, and watch balance hairsprings.',
        'Scroll compressors (HVAC & EV heat pumps) that compress gas cleanly between interlocking involute/Archimedean walls.',
        'Broadband planar spiral antennas in aerospace and electronic warfare.',
      ],
      didYouKnow:
        'Because the radial gap stays constant, an Archimedean spiral packs maximum groove length into a flat disk — a single 12-inch vinyl record holds nearly half a kilometer of spiral track!',
    },
    {
      id: 'logarithmic-golden-spiral',
      name: 'Logarithmic / Golden Spiral',
      category: 'Polar Classics',
      mode: 'polar',
      badge: 'Self-Similar Growth',
      domainHint: 'θ ∈ [0, 6π]',
      expressions: ['0.25*exp(0.18*theta)'],
      curveLabels: ['r(θ) = 0.25·e^(0.18θ)'],
      paramRange: { min: 0, max: 6 * Math.PI, minExpr: '0', maxExpr: '6*pi' },
      viewport: { xMin: -8.2, xMax: 8.2, yMin: -8.2, yMax: 8.2 },
      equationDisplay: 'r(θ) = 0.25 · e^(0.18θ)',
      summary:
        'Equiangular self-similar spiral where zooming in is indistinguishable from rotating — nature’s blueprint for growth without changing shape.',
      mathInsights: [
        'Intersects every radial line from the origin at the exact same pitch angle α = arctan(1/b) ≈ 79.8° (hence "equiangular spiral").',
        'Self-similarity: scaling the spiral by e^(0.18·φ) produces the exact same curve rotated by angle φ!',
        'Radius multiplies by e^(0.18·2π) ≈ 3.10 every full turn (for the exact Golden Spiral, b = 2·ln(φ)/π ≈ 0.3063 multiplies by φ every quarter turn).',
      ],
      realWorldApps: [
        'Nautilus shells, spiral galaxy arms, tropical hurricane cloud bands, and peregrine falcon diving paths.',
        'Frequency-independent log-spiral antennas whose electromagnetic geometry looks identical at every wavelength.',
        'Rock-climbing spring-loaded camming devices (SLCDs) that maintain constant friction angle across any crack width!',
      ],
      didYouKnow:
        'Jacob Bernoulli was so mesmerized by its self-reproducing symmetry ("Spira mirabilis") that he asked for it to be engraved on his tombstone with "Eadem mutata resurgo" ("Though changed, I arise the same") — the stonemason accidentally carved an Archimedean spiral instead!',
    },

    /* =====================================================================
     * 5. PARAMETRIC GEOMETRY (6)
     * ===================================================================== */
    {
      id: 'heart-curve',
      name: 'Parametric Heart Curve',
      category: 'Parametric Geometry',
      mode: 'parametric',
      badge: 'Fourier Contour',
      domainHint: 't ∈ [0, 2π]',
      expressions: ['16*sin(t)^3', '13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)'],
      curveLabels: ['(x(t), y(t))'],
      paramRange: { min: 0, max: 2 * Math.PI, minExpr: '0', maxExpr: '2*pi' },
      viewport: { xMin: -19, xMax: 19, yMin: -19, yMax: 15.5 },
      equationDisplay: 'x(t) = 16 sin³(t),   y(t) = 13 cos(t) − 5 cos(2t) − 2 cos(3t) − cos(4t)',
      summary:
        'Iconic smooth closed parametric heart sculpted by a cubic sine horizontally and a 4-harmonic cosine Fourier series vertically.',
      mathInsights: [
        'x(t) = 16 sin³(t) achieves maximum horizontal span x = ±16 at t = π/2 and 3π/2 while pinching smoothly at t = 0 and t = π.',
        'The 4 cosine harmonics in y(t) sculpt the top cleft (y(0) = 5), dual upper lobes (peak y ≈ 11.9), and sharp bottom tip (y(π) = −17).',
        'Enclosed area by Green’s theorem ∮ x dy equals exactly 180π ≈ 565.49 square units!',
      ],
      realWorldApps: [
        'Fourier shape descriptors (elliptic Fourier analysis) used in computer vision & biomedical contour matching.',
        'Parametric CAD spline demonstration and robotic arm trajectory benchmarks.',
        'Creative coding, mathematical visualization, and vector typography curves.',
      ],
      didYouKnow:
        'Because x(t) is purely odd and y(t) is purely even in t, the curve is automatically mirror-symmetric across the y-axis — and Green’s theorem evaluates its exact area analytically to a clean 180π.',
    },
    {
      id: 'lissajous-3-2',
      name: 'Lissajous 3:2 Harmonic',
      category: 'Parametric Geometry',
      mode: 'parametric',
      badge: 'Oscilloscopes',
      domainHint: 't ∈ [0, 2π]',
      expressions: ['3*sin(3*t + pi/2)', '3*sin(2*t)'],
      curveLabels: ['ωₓ : ωᵧ = 3 : 2, δ = π/2'],
      paramRange: { min: 0, max: 2 * Math.PI, minExpr: '0', maxExpr: '2*pi' },
      viewport: { xMin: -3.8, xMax: 3.8, yMin: -3.8, yMax: 3.8 },
      equationDisplay: 'x(t) = 3·sin(3t + π/2),   y(t) = 3·sin(2t)',
      summary:
        'Orthogonal 3:2 coupled harmonic oscillations — the classic XY oscilloscope signature of a musical perfect fifth and phase-locked frequency calibration.',
      mathInsights: [
        'Closed periodic curve because the frequency ratio ωₓ/ωᵧ = 3/2 is rational; an irrational ratio like √2 densely fills the entire [-3, 3]² square.',
        'Counting horizontal tangencies (3) vs. vertical tangencies (2) along the bounding box immediately reveals the exact 3:2 frequency ratio!',
        'Phase shift δ = π/2 unfolds the degenerate Chebyshev polynomial trace into a symmetric 3-lobe figure-eight knot projection.',
      ],
      realWorldApps: [
        'Analog & digital oscilloscope XY-mode frequency/phase comparison against reference oscillators.',
        'Laser projection scanners, MEMS resonant mirror raster displays, and audio stereo phase-correlation meters.',
        'Planetary orbital resonance visualization (e.g., Neptune–Pluto 3:2 mean-motion resonance!).',
      ],
      didYouKnow:
        'Pluto orbits the Sun twice for every three orbits of Neptune — the exact same 3:2 harmonic ratio that draws this curve and sounds a musical perfect fifth!',
    },
    {
      id: 'lemniscate-bernoulli',
      name: 'Lemniscate of Bernoulli',
      category: 'Parametric Geometry',
      mode: 'parametric',
      badge: 'Algebraic Geometry',
      domainHint: 't ∈ [0, 2π]',
      expressions: ['3*cos(t)/(1+sin(t)^2)', '3*sin(t)*cos(t)/(1+sin(t)^2)'],
      curveLabels: ['(x² + y²)² = 9(x² − y²)'],
      paramRange: { min: 0, max: 2 * Math.PI, minExpr: '0', maxExpr: '2*pi' },
      viewport: { xMin: -3.6, xMax: 3.6, yMin: -2.0, yMax: 2.0 },
      equationDisplay: 'x = 3cos(t)/(1+sin²t),   y = 3sin(t)cos(t)/(1+sin²t)',
      summary:
        'The classic ∞ infinity ribbon — locus of points whose product of distances to two foci equals a constant, sparking the invention of elliptic functions.',
      mathInsights: [
        'Crosses itself orthogonally at the origin with exact ±45° tangents, reaching horizontal tips at (±3, 0) and vertical lobes at y = ±3/(2√2) ≈ ±1.061.',
        'Remarkably simple enclosed area: both loops together enclose A = a² = 9 square units — another famous curve with zero π in its area!',
        'Trying to compute its arc length led Gauss, Abel, and Jacobi to invent elliptic integrals and doubly periodic elliptic functions.',
      ],
      realWorldApps: [
        'High-speed autonomous drone/UAV figure-8 tracking trajectories (smooth curvature everywhere!).',
        'Watt’s linkage steam-engine straight-line mechanism (the central crossing approximates a straight line).',
        'Elliptic curve cryptography (ECC) owes its historical origins to lemniscate arc-length integrals.',
      ],
      didYouKnow:
        'Jacob Bernoulli introduced this curve in 1694 and named it "lemniscus" (Latin for a hanging ribbon); its arc-length constant ϖ ≈ 2.6220575 is the elliptic counterpart of π!',
    },
    {
      id: 'astroid-hypocycloid',
      name: 'Astroid Hypocycloid',
      category: 'Parametric Geometry',
      mode: 'parametric',
      badge: 'Envelopes & Gears',
      domainHint: 't ∈ [0, 2π]',
      expressions: ['3*cos(t)^3', '3*sin(t)^3'],
      curveLabels: ['x^(2/3) + y^(2/3) = 3^(2/3)'],
      paramRange: { min: 0, max: 2 * Math.PI, minExpr: '0', maxExpr: '2*pi' },
      viewport: { xMin: -3.6, xMax: 3.6, yMin: -3.6, yMax: 3.6 },
      equationDisplay: 'x(t) = 3·cos³(t),   y(t) = 3·sin³(t)',
      summary:
        'Four-cusped hypocycloid traced by a circle of radius R/4 rolling inside radius R — and the exact envelope of a ladder sliding down a wall.',
      mathInsights: [
        'Satisfies the L^(2/3) superellipse equation |x|^(2/3) + |y|^(2/3) = 3^(2/3), with four sharp cusps along the coordinate axes at (±3, 0) and (0, ±3).',
        'Exact perimeter is L = 6a = 18 (pure integer, no π!), while enclosed area is A = (3/8)πa² = 27π/8 ≈ 10.603.',
        'Every tangent line segment cut off between the x- and y-axes has the exact same constant length a = 3 (the sliding-ladder envelope!).',
      ],
      realWorldApps: [
        'Sliding-door & garage-door clearance envelopes and robotic workspace boundary analysis.',
        'Wavefront caustic cusps in geometric optics and magnetic-switching Stoner–Wohlfarth astroids in spintronics (MRAM)!',
        'Internal hypocycloidal gear drives and planetary speed reducers.',
      ],
      didYouKnow:
        'In nanomagnetism and MRAM computer memory, the critical magnetic field boundary that flips a single magnetic bit forms an exact Stoner–Wohlfarth astroid!',
    },
    {
      id: 'brachistochrone-cycloid',
      name: 'Brachistochrone Cycloid',
      category: 'Parametric Geometry',
      mode: 'parametric',
      badge: 'Calculus of Variations',
      domainHint: 't ∈ [0, 4π]',
      expressions: ['t - sin(t)', '1 - cos(t)'],
      curveLabels: ['(t − sin t, 1 − cos t)'],
      paramRange: { min: 0, max: 4 * Math.PI, minExpr: '0', maxExpr: '4*pi' },
      viewport: { xMin: -0.8, xMax: 13.4, yMin: -0.6, yMax: 2.8 },
      equationDisplay: 'x(t) = t − sin(t),   y(t) = 1 − cos(t)',
      summary:
        'Path traced by a rim point on a rolling wheel — when inverted, it is simultaneously the fastest gravity slide (Brachistochrone) and equal-time pendulum (Tautochrone).',
      mathInsights: [
        'One arch spans horizontal width 2π and height 2, with exact arc length L = 8 (no π!) and enclosed area A = 3π (exactly 3× the rolling circle’s area).',
        'Brachistochrone property: an inverted cycloid delivers a frictionless bead from A to B faster than a straight line or any other curve.',
        'Tautochrone property: beads released from ANY height along an inverted cycloid arrive at the bottom at the exact same instant!',
      ],
      realWorldApps: [
        'Foundational problem that birthed the Calculus of Variations and Euler–Lagrange physics.',
        'Christiaan Huygens’s cycloidal-cheek isochronous marine pendulum clocks.',
        'Roller-coaster launch profiles, half-pipe skate ramps, and cycloidal gearbox tooth profiles.',
      ],
      didYouKnow:
        'Johann Bernoulli challenged Europe’s top mathematicians to solve the Brachistochrone in 1696. Isaac Newton solved it overnight after returning from the Royal Mint and submitted his answer anonymously — Bernoulli immediately recognized him, writing: "I recognize the lion by his claw."',
    },
    {
      id: 'epitrochoid-spirograph',
      name: 'Epitrochoid Spirograph',
      category: 'Parametric Geometry',
      mode: 'parametric',
      badge: 'Gear Harmonics',
      domainHint: 't ∈ [0, 2π]',
      expressions: ['2.6*cos(t) - cos(5*t)', '2.6*sin(t) - sin(5*t)'],
      curveLabels: ['4-lobe Epitrochoid (k = 4)'],
      paramRange: { min: 0, max: 2 * Math.PI, minExpr: '0', maxExpr: '2*pi' },
      viewport: { xMin: -4.2, xMax: 4.2, yMin: -4.2, yMax: 4.2 },
      equationDisplay: 'x(t) = 2.6cos(t) − cos(5t),   y(t) = 2.6sin(t) − sin(5t)',
      summary:
        'A 4-lobed spirograph epitrochoid generated by rolling a small gear around the outside of a larger gear — closely related to the Wankel rotary engine housing.',
      mathInsights: [
        'Sum of two rotating phasors at frequencies 1 and 5 produces |5 − 1| = 4 symmetric outer petals (4-fold rotational symmetry).',
        'Radial distance oscillates smoothly between inner waist r_min = 2.6 − 1 = 1.6 and outer crest r_max = 2.6 + 1 = 3.6.',
        'Complex-plane form z(t) = 2.6·e^(it) − e^(5it) makes epitrochoids the direct geometric embodiment of 2-term complex Fourier series (Ptolemaic epicycles!).',
      ],
      realWorldApps: [
        'Wankel rotary internal combustion engine stator housings (2-lobe epitrochoids) and trochoidal oil pumps.',
        'Planetary CNC polishing paths for ultra-flat optical mirrors and semiconductor wafers.',
        'Classical Spirograph mechanical drawing toys and Fourier-epicycle signal synthesis.',
      ],
      didYouKnow:
        'Felix Wankel engineered the Mazda RX-7/RX-8 rotary engine around an epitrochoid chamber because a triangular rotor maintains all three apex seals cleanly in contact throughout every 360° revolution.',
    },
  ]);

  function getById(id) {
    return FAMOUS_GRAPHS.find((g) => g.id === id) || null;
  }

  function getByCategory(category) {
    if (!category || category === 'All') return FAMOUS_GRAPHS;
    return FAMOUS_GRAPHS.filter((g) => g.category === category);
  }

  function searchGraphs(query, category = 'All') {
    const q = String(query || '').trim().toLowerCase();
    const base = getByCategory(category);
    if (!q) return base;
    return base.filter((g) => {
      const haystack = [
        g.name,
        g.category,
        g.mode,
        g.badge,
        g.equationDisplay,
        g.summary,
        g.didYouKnow,
        ...(g.expressions || []),
        ...(g.mathInsights || []),
        ...(g.realWorldApps || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  return {
    CATEGORIES,
    FAMOUS_GRAPHS,
    getById,
    getByCategory,
    searchGraphs,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = FamousGraphs;
} else if (typeof globalThis !== 'undefined') {
  globalThis.FamousGraphs = FamousGraphs;
}
