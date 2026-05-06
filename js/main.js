import * as THREE from "https://cdn.skypack.dev/three@0.129.0";
import { PointerLockControls } from "https://cdn.skypack.dev/three@0.129.0/examples/jsm/controls/PointerLockControls.js";

let scene, camera, renderer, controls;
let planet_sun, planet_mercury, planet_venus, planet_earth, planet_mars, planet_jupiter, planet_saturn, planet_uranus, planet_neptune;
let saturnRingMesh, uranusRingMesh, sunCoronaMesh, sunFlaresGroup, sunCoronaUniforms;
let planet_sun_label;
let previousTime = 0;
let earthYearsElapsed = 0;

const planetLabels = [];
const labelVector = new THREE.Vector3();

const moveState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  up: false,
  down: false,
};

const defaultMotionSettings = {
  playbackSpeed: 1.0,
};

const motionSettings = {
  playbackSpeed: defaultMotionSettings.playbackSpeed,
};

const defaultVisualSettings = {
  solarFlareIntensity: 1.0,
};

const visualSettings = {
  solarFlareIntensity: defaultVisualSettings.solarFlareIntensity,
};

const EARTH_ORBITAL_PERIOD_DAYS = 365.25;
const EARTH_ROTATION_PERIOD_HOURS = 24;

const planetData = {
  sun: {
    radius: 109,
    textureUrl: "../img/sun_hd.jpg",
    rotationPeriodHours: 25,
    meshType: 'basic',
  },
  mercury: {
    radius: 0.38,
    textureUrl: "../img/mercury_hd.jpg",
    orbitalPeriodDays: 87.97,
    rotationPeriodHours: 1407.6,
    orbitRadiusAU: 0.387,
    meshType: 'standard',
  },
  venus: {
    radius: 0.95,
    textureUrl: "../img/venus_hd.jpg",
    orbitalPeriodDays: 224.7,
    rotationPeriodHours: 2802,
    orbitRadiusAU: 0.723,
    meshType: 'standard',
  },
  earth: {
    radius: 1.0,
    textureUrl: "../img/earth_hd.jpg",
    orbitalPeriodDays: 365.25,
    rotationPeriodHours: 24,
    orbitRadiusAU: 1.0,
    meshType: 'standard',
  },
  mars: {
    radius: 0.53,
    textureUrl: "../img/mars_hd.jpg",
    orbitalPeriodDays: 686.97,
    rotationPeriodHours: 24.62,
    orbitRadiusAU: 1.524,
    meshType: 'standard',
  },
  jupiter: {
    radius: 11.21,
    textureUrl: "../img/jupiter_hd.jpg",
    orbitalPeriodDays: 4331,
    rotationPeriodHours: 9.93,
    orbitRadiusAU: 5.203,
    meshType: 'standard',
  },
  saturn: {
    radius: 9.45,
    textureUrl: "../img/saturn_hd.jpg",
    orbitalPeriodDays: 10747,
    rotationPeriodHours: 10.66,
    orbitRadiusAU: 9.537,
    meshType: 'standard',
  },
  uranus: {
    radius: 4.01,
    textureUrl: "../img/uranus_hd.jpg",
    orbitalPeriodDays: 30589,
    rotationPeriodHours: 17.24,
    orbitRadiusAU: 19.191,
    meshType: 'standard',
  },
  neptune: {
    radius: 3.88,
    textureUrl: "../img/neptune_hd.jpg",
    orbitalPeriodDays: 60182,
    rotationPeriodHours: 16.11,
    orbitRadiusAU: 30.069,
    meshType: 'standard',
  },
};

const orbitRadiusScale = 350;
const ORBIT_SPEED_MULTIPLIER = 0.00005;

const planetOrbitRadii = {
  mercury: planetData.mercury.orbitRadiusAU * orbitRadiusScale,
  venus: planetData.venus.orbitRadiusAU * orbitRadiusScale,
  earth: planetData.earth.orbitRadiusAU * orbitRadiusScale,
  mars: planetData.mars.orbitRadiusAU * orbitRadiusScale,
  jupiter: planetData.jupiter.orbitRadiusAU * orbitRadiusScale,
  saturn: planetData.saturn.orbitRadiusAU * orbitRadiusScale,
  uranus: planetData.uranus.orbitRadiusAU * orbitRadiusScale,
  neptune: planetData.neptune.orbitRadiusAU * orbitRadiusScale,
};

function getOrbitalSpeed(orbitalPeriodDays) {
  return EARTH_ORBITAL_PERIOD_DAYS / orbitalPeriodDays;
}

function getRotationSpeed(rotationPeriodHours) {
  return EARTH_ROTATION_PERIOD_HOURS / rotationPeriodHours;
}

const planetSpeeds = {
  mercury: { orbital: getOrbitalSpeed(planetData.mercury.orbitalPeriodDays), rotation: getRotationSpeed(planetData.mercury.rotationPeriodHours) },
  venus: { orbital: getOrbitalSpeed(planetData.venus.orbitalPeriodDays), rotation: getRotationSpeed(planetData.venus.rotationPeriodHours) },
  earth: { orbital: getOrbitalSpeed(planetData.earth.orbitalPeriodDays), rotation: getRotationSpeed(planetData.earth.rotationPeriodHours) },
  mars: { orbital: getOrbitalSpeed(planetData.mars.orbitalPeriodDays), rotation: getRotationSpeed(planetData.mars.rotationPeriodHours) },
  jupiter: { orbital: getOrbitalSpeed(planetData.jupiter.orbitalPeriodDays), rotation: getRotationSpeed(planetData.jupiter.rotationPeriodHours) },
  saturn: { orbital: getOrbitalSpeed(planetData.saturn.orbitalPeriodDays), rotation: getRotationSpeed(planetData.saturn.rotationPeriodHours) },
  uranus: { orbital: getOrbitalSpeed(planetData.uranus.orbitalPeriodDays), rotation: getRotationSpeed(planetData.uranus.rotationPeriodHours) },
  neptune: { orbital: getOrbitalSpeed(planetData.neptune.orbitalPeriodDays), rotation: getRotationSpeed(planetData.neptune.rotationPeriodHours) },
  sun: { orbital: 0, rotation: getRotationSpeed(planetData.sun.rotationPeriodHours) },
};

function loadPlanetTexture(texture, radius, widthSegments, heightSegments, meshType) {
  // Build a textured sphere for a planet or the sun.
  const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  const loader = new THREE.TextureLoader();
  const planetTexture = loader.load(texture);
  const material = meshType === 'standard' ? new THREE.MeshStandardMaterial({ map: planetTexture }) : new THREE.MeshBasicMaterial({ map: planetTexture });

  const planet = new THREE.Mesh(geometry, material);

  return planet
}

function createRing(innerRadius) {
  // Create a single crisp orbit line exactly on the orbit radius.
  const lineSegments = Math.max(128, Math.floor(innerRadius * 0.03));
  const positions = new Float32Array(lineSegments * 3);
  for (let i = 0; i < lineSegments; i++) {
    const a = (i / lineSegments) * Math.PI * 2;
    positions[i * 3 + 0] = innerRadius * Math.cos(a);
    positions[i * 3 + 1] = 0.0;
    positions[i * 3 + 2] = innerRadius * Math.sin(a);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x66c0ff, transparent: true, opacity: 0.55 });
  const line = new THREE.LineLoop(geo, mat);
  // keep the line in the XZ orbital plane (no rotation) and center at the Sun
  line.rotation.x = 0;
  if (typeof planet_sun !== 'undefined' && planet_sun) {
    line.position.copy(planet_sun.position);
  }
  line.material.depthWrite = false;
  line.renderOrder = 1;
  scene.add(line);

  return line;
}

// --- Moons ---
const moonData = {
  earth: [ { name: 'Moon', radius: 0.27, orbitPlanetRadii: 60.3, orbitalPeriodDays: 27.3, color: 0xdddddd } ],
  mars: [ { name: 'Phobos', radius: 0.011, orbitPlanetRadii: 2.8, orbitalPeriodDays: 0.3189, color: 0xcccccc }, { name: 'Deimos', radius: 0.006, orbitPlanetRadii: 6.9, orbitalPeriodDays: 1.263, color: 0xdddddd } ],
  jupiter: [ { name: 'Io', radius: 0.29, orbitPlanetRadii: 5.9, orbitalPeriodDays: 1.769, color: 0xffddcc }, { name: 'Europa', radius: 0.245, orbitPlanetRadii: 9.4, orbitalPeriodDays: 3.551, color: 0xddddff }, { name: 'Ganymede', radius: 0.41, orbitPlanetRadii: 15.0, orbitalPeriodDays: 7.154, color: 0xccccaa }, { name: 'Callisto', radius: 0.38, orbitPlanetRadii: 26.3, orbitalPeriodDays: 16.689, color: 0xaaaaaa } ],
  saturn: [ { name: 'Titan', radius: 0.4, orbitPlanetRadii: 20.3, orbitalPeriodDays: 15.95, color: 0xffe0c6 } ],
  uranus: [ { name: 'Titania', radius: 0.03, orbitPlanetRadii: 8.7, orbitalPeriodDays: 8.7, color: 0xddeeff } ],
  neptune: [ { name: 'Triton', radius: 0.21, orbitPlanetRadii: 14.3, orbitalPeriodDays: -5.88, color: 0xccddff } ],
  // Mercury & Venus have no natural moons in this model.
};

const moons = [];

function createMoon(moonSpec, planetMesh) {
  const moonRadius = moonSpec.radius;
  const geometry = new THREE.SphereGeometry(moonRadius, 24, 24);
  const material = new THREE.MeshBasicMaterial({ color: moonSpec.color });
  const moon = new THREE.Mesh(geometry, material);
  // compute initial orbit radius in scene units from planet radius
  const orbitRadius = planetMesh.geometry.parameters.radius * moonSpec.orbitPlanetRadii;
  moon.userData = {
    parentPlanet: planetMesh,
    orbitRadius,
    orbitalSpeed: getOrbitalSpeed(Math.abs(moonSpec.orbitalPeriodDays)),
    orbitalPeriodDays: moonSpec.orbitalPeriodDays,
    name: moonSpec.name,
  };

  const moonLineSegments = Math.max(72, Math.floor(orbitRadius * 0.03));
  const moonLinePositions = new Float32Array(moonLineSegments * 3);
  for (let i = 0; i < moonLineSegments; i++) {
    const a = (i / moonLineSegments) * Math.PI * 2;
    moonLinePositions[i * 3 + 0] = orbitRadius * Math.cos(a);
    moonLinePositions[i * 3 + 1] = 0;
    moonLinePositions[i * 3 + 2] = orbitRadius * Math.sin(a);
  }
  const moonLineGeo = new THREE.BufferGeometry();
  moonLineGeo.setAttribute('position', new THREE.BufferAttribute(moonLinePositions, 3));
  const moonLineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 });
  const moonOrbitLine = new THREE.LineLoop(moonLineGeo, moonLineMat);
  moonOrbitLine.position.copy(planetMesh.position);
  moonOrbitLine.renderOrder = 1;
  scene.add(moonOrbitLine);
  moon.userData.orbitLine = moonOrbitLine;

  scene.add(moon);
  // optional label for major moons (use smaller moon-label class)
  createPlanetLabel(moon, moonSpec.name, planetMesh.geometry.parameters.radius + moonRadius + 0.6, 'moon-label');
  moons.push(moon);
  return moon;
}

function createMoons() {
  const mapping = {
    earth: planet_earth,
    mars: planet_mars,
    jupiter: planet_jupiter,
    saturn: planet_saturn,
    uranus: planet_uranus,
    neptune: planet_neptune,
  };

  for (const [planetKey, list] of Object.entries(moonData)) {
    const planetMesh = mapping[planetKey];
    if (!planetMesh || !list) continue;
    for (const m of list) {
      createMoon(m, planetMesh);
    }
  }
}

function createRingBandTexture(size = 1024, hue = 35) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");

  const gradient = ctx.createLinearGradient(0, 0, size, 0);
  for (let i = 0; i <= 1; i += 0.1) {
    const noise = Math.sin(i * 80) * 0.08;
    const light = 42 + i * 22 + noise * 100;
    gradient.addColorStop(i, `hsl(${hue}, 38%, ${light}%)`);
  }

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, 32);

  for (let i = 0; i < 80; i++) {
    const x = Math.random() * size;
    const width = 12 + Math.random() * 42;
    const alpha = 0.05 + Math.random() * 0.12;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(x, 0, width, 32);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

function createPlanetRing(planet, innerScale, outerScale, tiltDegX, tiltDegZ, texture, opacity = 0.9) {
  const innerRadius = planet.geometry.parameters.radius * innerScale;
  const outerRadius = planet.geometry.parameters.radius * outerScale;
  const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 192);

  const uv = geometry.attributes.uv;
  const pos = geometry.attributes.position;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const t = (radius - innerRadius) / (outerRadius - innerRadius);
    uv.setXY(i, t, 0.5);
  }

  const alphaCanvas = document.createElement("canvas");
  alphaCanvas.width = 1024;
  alphaCanvas.height = 8;
  const alphaCtx = alphaCanvas.getContext("2d");
  const alphaGradient = alphaCtx.createLinearGradient(0, 0, 1024, 0);
  alphaGradient.addColorStop(0, "rgba(255,255,255,0)");
  alphaGradient.addColorStop(0.08, "rgba(255,255,255,0.95)");
  alphaGradient.addColorStop(0.9, "rgba(255,255,255,0.9)");
  alphaGradient.addColorStop(1, "rgba(255,255,255,0)");
  alphaCtx.fillStyle = alphaGradient;
  alphaCtx.fillRect(0, 0, 1024, 8);
  const alphaTexture = new THREE.CanvasTexture(alphaCanvas);

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    alphaMap: alphaTexture,
    side: THREE.DoubleSide,
    transparent: true,
    opacity,
    depthWrite: false,
  });

  const ring = new THREE.Mesh(geometry, material);
  ring.rotation.x = THREE.MathUtils.degToRad(tiltDegX);
  ring.rotation.z = THREE.MathUtils.degToRad(tiltDegZ);
  planet.add(ring);
  return ring;
}

function createSaturnRing() {
  const ringTexture = createRingBandTexture(1024, 36);
  saturnRingMesh = createPlanetRing(planet_saturn, 1.25, 2.35, 90, 26.7, ringTexture, 0.95);
}

function createUranusRing() {
  const ringTexture = createRingBandTexture(1024, 185);
  uranusRingMesh = createPlanetRing(planet_uranus, 1.5, 2.15, 90, 97.8, ringTexture, 0.55);
}

function createSunFlareTexture(size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const center = size / 2;

  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, "rgba(255,240,180,1)");
  gradient.addColorStop(0.25, "rgba(255,180,80,0.9)");
  gradient.addColorStop(0.6, "rgba(255,120,20,0.35)");
  gradient.addColorStop(1, "rgba(255,120,20,0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

function createSunEffects() {
  const coronaGeometry = new THREE.SphereGeometry(planetData.sun.radius * 1.05, 64, 64);
  sunCoronaUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: visualSettings.solarFlareIntensity },
  };

  const coronaMaterial = new THREE.ShaderMaterial({
    uniforms: sunCoronaUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        float wave = sin(position.y * 0.04 + uTime * 1.6) * 0.35 + sin(position.x * 0.05 - uTime * 1.2) * 0.25;
        vec3 displaced = position + normal * wave * 0.35;
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 3.8);
        float pulse = 0.7 + 0.3 * sin(vWorldPos.y * 0.02 + vWorldPos.x * 0.015);
        vec3 color = mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.76, 0.25), fresnel);
        float alpha = fresnel * pulse * 0.16 * uIntensity;
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });

  sunCoronaMesh = new THREE.Mesh(coronaGeometry, coronaMaterial);
  planet_sun.add(sunCoronaMesh);

  const flareTexture = createSunFlareTexture(256);
  sunFlaresGroup = new THREE.Group();

  for (let i = 0; i < 12; i++) {
    const flareMaterial = new THREE.SpriteMaterial({
      map: flareTexture,
      color: 0xffa94d,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const flare = new THREE.Sprite(flareMaterial);
    const direction = new THREE.Vector3(
      Math.random() * 2 - 1,
      Math.random() * 2 - 1,
      Math.random() * 2 - 1
    ).normalize();

    const radius = planetData.sun.radius * (1.1 + Math.random() * 0.28);
    flare.position.copy(direction.multiplyScalar(radius));

    const baseScale = planetData.sun.radius * (0.05 + Math.random() * 0.08);
    flare.scale.set(baseScale, baseScale, 1);
    flare.userData = {
      baseScale,
      phase: Math.random() * Math.PI * 2,
      pulse: 0.7 + Math.random() * 1.0,
        baseRadius: radius,
        direction,
        baseOpacity: 0.14 + Math.random() * 0.12,
    };

    sunFlaresGroup.add(flare);
  }

  planet_sun.add(sunFlaresGroup);
}

function animateSunEffects(elapsedSeconds, delta) {
  if (sunCoronaMesh) {
    if (sunCoronaUniforms) {
      sunCoronaUniforms.uTime.value = elapsedSeconds * motionSettings.playbackSpeed;
      sunCoronaUniforms.uIntensity.value = visualSettings.solarFlareIntensity;
    }
    const pulse = 1 + Math.sin(elapsedSeconds * 2.2 * motionSettings.playbackSpeed) * 0.012;
    sunCoronaMesh.scale.setScalar(pulse);
  }

  if (sunFlaresGroup) {
    sunFlaresGroup.rotation.y += delta * 0.33 * motionSettings.playbackSpeed;
    sunFlaresGroup.rotation.x += delta * 0.1 * motionSettings.playbackSpeed;

    for (const flare of sunFlaresGroup.children) {
      const wave = 1 + Math.sin(elapsedSeconds * flare.userData.pulse * 2.8 + flare.userData.phase) * 0.18;
      const scale = flare.userData.baseScale * wave;
      flare.scale.set(scale, scale, 1);

      const radialPulse = flare.userData.baseRadius * (1 + Math.sin(elapsedSeconds * 2.3 + flare.userData.phase) * 0.06);
      flare.position.copy(flare.userData.direction).multiplyScalar(radialPulse);

      flare.material.opacity = flare.userData.baseOpacity * (0.9 + (wave - 0.8) * 0.35) * visualSettings.solarFlareIntensity;
    }
  }
}

function createPlanetLabel(target, text, offsetY = 0, className = 'planet-label') {
  const element = document.createElement("div");
  element.className = className;
  element.textContent = text;
  element.style.left = "0px";
  element.style.top = "0px";
  document.body.appendChild(element);
  planetLabels.push({ target, element, offsetY });
  return element;
}

function addStatusPanel() {
  const panel = document.createElement("div");
  panel.className = "time-panel";

  const title = document.createElement("div");
  title.className = "time-panel__title";
  title.textContent = "Time";

  const value = document.createElement("div");
  value.className = "time-panel__value";
  value.textContent = "Earth years passed: 0.00";

  panel.appendChild(title);
  panel.appendChild(value);
  document.body.appendChild(panel);

  return value;
}

function addControlPanel() {
  const panel = document.createElement("div");
  panel.className = "control-panel";

  const title = document.createElement("div");
  title.className = "control-panel__title";
  title.textContent = "Motion";
  panel.appendChild(title);

  function addSlider(labelText, min, max, step, value, onChange) {
    const row = document.createElement("label");
    row.className = "control-panel__row";

    const label = document.createElement("span");
    label.className = "control-panel__label";
    label.textContent = labelText;

    const valueText = document.createElement("span");
    valueText.className = "control-panel__value";
    valueText.textContent = value.toFixed(2);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = String(min);
    slider.max = String(max);
    slider.step = String(step);
    slider.value = String(value);
    slider.className = "control-panel__slider";

    slider.addEventListener("input", () => {
      const nextValue = Number(slider.value);
      valueText.textContent = nextValue.toFixed(2);
      onChange(nextValue);
    });

    row.appendChild(label);
    row.appendChild(valueText);
    row.appendChild(slider);
    panel.appendChild(row);

    return {
      slider,
      valueText,
      setValue(nextValue) {
        slider.value = String(nextValue);
        valueText.textContent = Number(nextValue).toFixed(2);
      },
    };
  }

  const speedControl = addSlider("Playback speed", 0.1, 5, 0.1, motionSettings.playbackSpeed, (value) => {
    motionSettings.playbackSpeed = value;
  });

  const flareControl = addSlider("Solar flare", 0.4, 2.2, 0.05, visualSettings.solarFlareIntensity, (value) => {
    visualSettings.solarFlareIntensity = value;
  });

  const resetButton = document.createElement("button");
  resetButton.type = "button";
  resetButton.className = "control-panel__reset";
  resetButton.textContent = "Reset";
  resetButton.addEventListener("click", () => {
    motionSettings.playbackSpeed = defaultMotionSettings.playbackSpeed;
    speedControl.setValue(defaultMotionSettings.playbackSpeed);

    visualSettings.solarFlareIntensity = defaultVisualSettings.solarFlareIntensity;
    flareControl.setValue(defaultVisualSettings.solarFlareIntensity);
  });

  panel.appendChild(resetButton);

  document.body.appendChild(panel);
}

function teleportToPlanet(planet) {
  const planetPos = planet.position.clone();
  const distance = Math.max(planet.geometry.boundingSphere.radius * 3, 50);
  const direction = new THREE.Vector3(1, 0.5, 1).normalize();
  camera.position.copy(planetPos.clone().add(direction.multiplyScalar(distance)));
  camera.lookAt(planetPos);
  controls.target.copy(planetPos);
}

function addTeleportPanel() {
  const panel = document.createElement("div");
  panel.className = "teleport-panel";

  const title = document.createElement("div");
  title.className = "teleport-panel__title";
  title.textContent = "Teleport";
  panel.appendChild(title);

  const buttonGrid = document.createElement("div");
  buttonGrid.className = "teleport-panel__grid";

  const planets = [
    { mesh: planet_sun, label: "Sun" },
    { mesh: planet_mercury, label: "Mercury" },
    { mesh: planet_venus, label: "Venus" },
    { mesh: planet_earth, label: "Earth" },
    { mesh: planet_mars, label: "Mars" },
    { mesh: planet_jupiter, label: "Jupiter" },
    { mesh: planet_saturn, label: "Saturn" },
    { mesh: planet_uranus, label: "Uranus" },
    { mesh: planet_neptune, label: "Neptune" },
  ];

  planets.forEach((planet) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "teleport-panel__btn";
    btn.textContent = planet.label;
    btn.addEventListener("click", () => teleportToPlanet(planet.mesh));
    buttonGrid.appendChild(btn);
  });

  panel.appendChild(buttonGrid);
  document.body.appendChild(panel);
}


function createStarField() {
  const starCount = 6000;
  const minDistance = 3500;
  const maxDistance = 18000;
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount * 3; i += 3) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = minDistance + Math.random() * (maxDistance - minDistance);

    starPositions[i] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
    starPositions[i + 2] = radius * Math.cos(phi);

    const brightness = Math.random() * 0.45 + 0.55;
    starColors[i] = brightness;
    starColors[i + 1] = brightness;
    starColors[i + 2] = brightness * 0.9;
  }

  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

  const starMaterial = new THREE.PointsMaterial({
    size: 1.35,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);
}


function init() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(
    85,
    window.innerWidth / window.innerHeight,
    0.1,
    25000
  );

  scene.background = new THREE.Color(0x000000);
  planet_sun = loadPlanetTexture(planetData.sun.textureUrl, planetData.sun.radius, 100, 100, planetData.sun.meshType);
  planet_mercury = loadPlanetTexture(planetData.mercury.textureUrl, planetData.mercury.radius, 100, 100, planetData.mercury.meshType);
  planet_venus = loadPlanetTexture(planetData.venus.textureUrl, planetData.venus.radius, 100, 100, planetData.venus.meshType);
  planet_earth = loadPlanetTexture(planetData.earth.textureUrl, planetData.earth.radius, 100, 100, planetData.earth.meshType);
  planet_mars = loadPlanetTexture(planetData.mars.textureUrl, planetData.mars.radius, 100, 100, planetData.mars.meshType);
  planet_jupiter = loadPlanetTexture(planetData.jupiter.textureUrl, planetData.jupiter.radius, 100, 100, planetData.jupiter.meshType);
  planet_saturn = loadPlanetTexture(planetData.saturn.textureUrl, planetData.saturn.radius, 100, 100, planetData.saturn.meshType);
  planet_uranus = loadPlanetTexture(planetData.uranus.textureUrl, planetData.uranus.radius, 100, 100, planetData.uranus.meshType);
  planet_neptune = loadPlanetTexture(planetData.neptune.textureUrl, planetData.neptune.radius, 100, 100, planetData.neptune.meshType);

  // Label meshes were prototyped here but are not part of the current scene.
  scene.add(planet_earth);
  scene.add(planet_sun);
  scene.add(planet_mercury);
  scene.add(planet_venus);
  scene.add(planet_mars);
  scene.add(planet_jupiter);
  scene.add(planet_saturn);
  scene.add(planet_uranus);
  scene.add(planet_neptune);

  createSaturnRing();
  createUranusRing();
  createSunEffects();

  const sunLight = new THREE.PointLight(0xffffff, 2.5, 0);
  sunLight.position.copy(planet_sun.position);
  scene.add(sunLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  createStarField();

  // Draw the orbit guides.
  createRing(planetOrbitRadii.mercury)
  createRing(planetOrbitRadii.venus)
  createRing(planetOrbitRadii.earth)
  createRing(planetOrbitRadii.mars)
  createRing(planetOrbitRadii.jupiter)
  createRing(planetOrbitRadii.saturn)
  createRing(planetOrbitRadii.uranus)
  createRing(planetOrbitRadii.neptune)

  // Create moons for planets that have them
  createMoons();

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);
  renderer.domElement.id = "c";
  controls = new PointerLockControls(camera, renderer.domElement);

  renderer.domElement.addEventListener("click", () => {
    controls.lock();
  });

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  const roamHint = document.createElement("div");
  roamHint.id = "msg";
  roamHint.textContent = "Click to roam | W A S D move | Q/E vertical | Esc release mouse";
  document.body.appendChild(roamHint);

  addStatusPanel();
  addControlPanel();
  addTeleportPanel();

  createPlanetLabel(planet_mercury, "Mercury", planetData.mercury.radius + 2);
  createPlanetLabel(planet_venus, "Venus", planetData.venus.radius + 2);
  createPlanetLabel(planet_earth, "Earth", planetData.earth.radius + 2);
  createPlanetLabel(planet_mars, "Mars", planetData.mars.radius + 2);
  createPlanetLabel(planet_jupiter, "Jupiter", planetData.jupiter.radius + 2);
  createPlanetLabel(planet_saturn, "Saturn", planetData.saturn.radius + 2);
  createPlanetLabel(planet_uranus, "Uranus", planetData.uranus.radius + 2);
  createPlanetLabel(planet_neptune, "Neptune", planetData.neptune.radius + 2);

  camera.position.set(0, 30, 180);
}

function onKeyDown(event) {
  if (event.code === "KeyW") moveState.forward = true;
  if (event.code === "KeyS") moveState.backward = true;
  if (event.code === "KeyA") moveState.left = true;
  if (event.code === "KeyD") moveState.right = true;
  if (event.code === "KeyQ") moveState.up = true;
  if (event.code === "KeyE") moveState.down = true;
}

function onKeyUp(event) {
  if (event.code === "KeyW") moveState.forward = false;
  if (event.code === "KeyS") moveState.backward = false;
  if (event.code === "KeyA") moveState.left = false;
  if (event.code === "KeyD") moveState.right = false;
  if (event.code === "KeyQ") moveState.up = false;
  if (event.code === "KeyE") moveState.down = false;
}

function planetRevolver(time, orbitalSpeed, planet, orbitRadius) {
  const orbitSpeedMultiplier = ORBIT_SPEED_MULTIPLIER * motionSettings.playbackSpeed;
  const planetAngle = time * orbitSpeedMultiplier * orbitalSpeed;
  planet.position.x = planet_sun.position.x + orbitRadius * Math.cos(planetAngle);
  planet.position.z = planet_sun.position.z + orbitRadius * Math.sin(planetAngle);
}

function animate(time) {
  requestAnimationFrame(animate);

  const delta = (time - previousTime) * 0.001;
  previousTime = time;
  const elapsedSeconds = time * 0.001;

  const earthAngularSpeed = (ORBIT_SPEED_MULTIPLIER * 1000) * motionSettings.playbackSpeed * planetSpeeds.earth.orbital;
  earthYearsElapsed += (delta * earthAngularSpeed) / (Math.PI * 2);

  // Rotate the planet meshes with individual rotation speeds.
  const baseRotationMultiplier = 0.000001 * motionSettings.playbackSpeed * delta;
  planet_sun.rotation.y += baseRotationMultiplier * planetSpeeds.sun.rotation;
  planet_mercury.rotation.y += baseRotationMultiplier * planetSpeeds.mercury.rotation;
  planet_venus.rotation.y += baseRotationMultiplier * planetSpeeds.venus.rotation;
  planet_earth.rotation.y += baseRotationMultiplier * planetSpeeds.earth.rotation;
  planet_mars.rotation.y += baseRotationMultiplier * planetSpeeds.mars.rotation;
  planet_jupiter.rotation.y += baseRotationMultiplier * planetSpeeds.jupiter.rotation;
  planet_saturn.rotation.y += baseRotationMultiplier * planetSpeeds.saturn.rotation;
  planet_uranus.rotation.y += baseRotationMultiplier * planetSpeeds.uranus.rotation;
  planet_neptune.rotation.y += baseRotationMultiplier * planetSpeeds.neptune.rotation;

  animateSunEffects(elapsedSeconds, delta);

  // Update orbital positions around the sun with individual speeds.
  planetRevolver(time, planetSpeeds.mercury.orbital, planet_mercury, planetOrbitRadii.mercury)
  planetRevolver(time, planetSpeeds.venus.orbital, planet_venus, planetOrbitRadii.venus)
  planetRevolver(time, planetSpeeds.earth.orbital, planet_earth, planetOrbitRadii.earth)
  planetRevolver(time, planetSpeeds.mars.orbital, planet_mars, planetOrbitRadii.mars)
  planetRevolver(time, planetSpeeds.jupiter.orbital, planet_jupiter, planetOrbitRadii.jupiter)
  planetRevolver(time, planetSpeeds.saturn.orbital, planet_saturn, planetOrbitRadii.saturn)
  planetRevolver(time, planetSpeeds.uranus.orbital, planet_uranus, planetOrbitRadii.uranus)
  planetRevolver(time, planetSpeeds.neptune.orbital, planet_neptune, planetOrbitRadii.neptune)

  // Update moons: orbit around their parent planets using same orbit multiplier
  const orbitSpeedMultiplier = ORBIT_SPEED_MULTIPLIER * motionSettings.playbackSpeed;
  for (const moon of moons) {
    const ud = moon.userData;
    const sign = Math.sign(ud.orbitalPeriodDays || 1);
    const moonAngle = time * orbitSpeedMultiplier * ud.orbitalSpeed * sign;
    const px = ud.parentPlanet.position.x;
    const pz = ud.parentPlanet.position.z;
    // small inclination for visual variety
    const incline = 0.08 * Math.sin((moonAngle * 0.37) + ud.orbitRadius * 0.001);
    moon.position.x = px + ud.orbitRadius * Math.cos(moonAngle);
    moon.position.z = pz + ud.orbitRadius * Math.sin(moonAngle);
    moon.position.y = ud.parentPlanet.position.y + ud.parentPlanet.geometry.parameters.radius * incline;
    // rotate the moon slowly on its axis
    moon.rotation.y += 0.0012 * motionSettings.playbackSpeed;

    if (ud.orbitLine) {
      ud.orbitLine.position.copy(ud.parentPlanet.position);
    }
  }

  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld();

  const timePanelValue = document.querySelector(".time-panel__value");
  if (timePanelValue) {
    timePanelValue.textContent = `Earth years passed: ${earthYearsElapsed.toFixed(2)}`;
  }

  const canvasRect = renderer.domElement.getBoundingClientRect();

  for (const label of planetLabels) {
    label.target.getWorldPosition(labelVector);
    labelVector.y += label.offsetY;
    labelVector.project(camera);

    const isVisible = labelVector.z >= -1 && labelVector.z <= 1;
    if (!isVisible) {
      label.element.style.display = "none";
      continue;
    }

    const x = canvasRect.left + (labelVector.x * 0.5 + 0.5) * canvasRect.width;
    const y = canvasRect.top + (-labelVector.y * 0.5 + 0.5) * canvasRect.height;
    label.element.style.display = "block";
    label.element.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
  }
  
  if (controls.isLocked) {
    const moveSpeed = 20 * delta;
    const verticalSpeed = 15 * delta;
    if (moveState.forward) controls.moveForward(moveSpeed);
    if (moveState.backward) controls.moveForward(-moveSpeed);
    if (moveState.left) controls.moveRight(-moveSpeed);
    if (moveState.right) controls.moveRight(moveSpeed);
    if (moveState.up) camera.position.y += verticalSpeed;
    if (moveState.down) camera.position.y -= verticalSpeed;
  }

  renderer.render(scene, camera);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener("resize", onWindowResize, false);

init();
animate(0);