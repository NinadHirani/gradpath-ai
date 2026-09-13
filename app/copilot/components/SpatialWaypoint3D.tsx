"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as THREE from "three";
import type { StudyRoadmap, RoadmapUnit, RoadmapTopic } from "@/lib/copilot-types";
import { getUnitState } from "@/lib/copilot-progress";
import { RotateCcw, Compass, ChevronRight, CheckCircle, Lock, Play, Pause, Maximize2 } from "lucide-react";

interface SpatialWaypoint3DProps {
  roadmap: StudyRoadmap;
  onOpenTopic: (topic: RoadmapTopic) => void;
  onUnitClick?: (unitId: string) => void;
  activeTopicId?: string | null;
}

export function SpatialWaypoint3D({
  roadmap,
  onOpenTopic,
  onUnitClick,
  activeTopicId,
}: SpatialWaypoint3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [selectedUnitIndex, setSelectedUnitIndex] = useState<number>(0);
  const [hoveredUnit, setHoveredUnit] = useState<{
    unit: RoadmapUnit;
    state: "completed" | "current" | "locked";
    completedTopics: number;
    x: number;
    y: number;
  } | null>(null);

  const allTopics = useMemo(() => roadmap.units.flatMap((u) => u.topics), [roadmap]);

  const sceneState = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    waypoints: { mesh: THREE.Group; unit: RoadmapUnit; state: "completed" | "current" | "locked"; index: number }[];
    splineCurve: THREE.CatmullRomCurve3;
    clock: { getDelta: () => number; getElapsedTime: () => number };
    animationFrameId: number;
    isDragging: boolean;
    prevMousePos: { x: number; y: number };
    targetCameraPos: THREE.Vector3;
    targetLookAt: THREE.Vector3;
    currentLookAt: THREE.Vector3;
    raycaster: THREE.Raycaster;
    mouse: THREE.Vector2;
    autoRotateRef: boolean;
    cameraAngle: number;
  }>({
    scene: null as any,
    camera: null as any,
    renderer: null as any,
    waypoints: [],
    splineCurve: null as any,
    clock: (() => {
      const startTime = performance.now();
      let lastTime = performance.now();
      return {
        getDelta: () => {
          const now = performance.now();
          const diff = Math.min((now - lastTime) * 0.001, 0.1);
          lastTime = now;
          return diff;
        },
        getElapsedTime: () => (performance.now() - startTime) * 0.001,
      };
    })(),
    animationFrameId: 0,
    isDragging: false,
    prevMousePos: { x: 0, y: 0 },
    targetCameraPos: new THREE.Vector3(0, 18, 32),
    targetLookAt: new THREE.Vector3(0, 0, 0),
    currentLookAt: new THREE.Vector3(0, 0, 0),
    raycaster: new THREE.Raycaster(),
    mouse: new THREE.Vector2(-999, -999),
    autoRotateRef: false,
    cameraAngle: 0,
  });

  useEffect(() => {
    sceneState.current.autoRotateRef = autoRotate;
  }, [autoRotate]);

  // Build 3D points for units along S-curve
  const waypointPositions = useMemo(() => {
    const count = Math.max(roadmap.units.length, 2);
    const pts: THREE.Vector3[] = [];
    const spacing = 7;
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1 || 1)) * Math.PI * 2;
      const x = Math.sin(t * 1.5) * 11;
      const y = (i - (count - 1) / 2) * 3.5;
      const z = (i - (count - 1) / 2) * -spacing;
      pts.push(new THREE.Vector3(x, y, z));
    }
    return pts;
  }, [roadmap.units]);

  // Setup Three.js scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    // ── 1. Scene & Camera ──
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0c14, 0.015);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 16, 28);
    camera.lookAt(0, 0, 0);

    // ── 2. Renderer ──
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.className = "copilot-3d-canvas";

    // ── 3. Lighting ──
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xa855f7, 2.0);
    mainLight.position.set(15, 25, 20);
    scene.add(mainLight);

    const cyanLight = new THREE.DirectionalLight(0x06b6d4, 1.5);
    cyanLight.position.set(-15, -10, -20);
    scene.add(cyanLight);

    // ── 4. 3D Spline Path ──
    const splineCurve = new THREE.CatmullRomCurve3(waypointPositions);
    splineCurve.curveType = "catmullrom";
    splineCurve.tension = 0.5;

    const tubeGeo = new THREE.TubeGeometry(splineCurve, 120, 0.35, 12, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x8251ee,
      emissive: 0x4c1d95,
      roughness: 0.3,
      metalness: 0.8,
      wireframe: false,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tubeMesh);

    // Wireframe outer tube aura
    const tubeCageGeo = new THREE.TubeGeometry(splineCurve, 90, 0.55, 6, false);
    const tubeCageMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const tubeCageMesh = new THREE.Mesh(tubeCageGeo, tubeCageMat);
    scene.add(tubeCageMesh);

    // ── 5. Waypoint Monoliths & Beacons ──
    const waypoints: { mesh: THREE.Group; unit: RoadmapUnit; state: "completed" | "current" | "locked"; index: number }[] = [];

    roadmap.units.forEach((unit, idx) => {
      const pos = waypointPositions[idx] || new THREE.Vector3();
      const state = getUnitState(unit, allTopics, roadmap);
      const unitGroup = new THREE.Group();
      unitGroup.position.copy(pos);
      unitGroup.userData = { unit, state, index: idx };

      // Color scheme according to status
      let primaryColor = 0x64748b; // locked default
      let emissiveColor = 0x334155;

      if (state === "completed") {
        primaryColor = 0x10b981; // Emerald
        emissiveColor = 0x059669;
      } else if (state === "current") {
        primaryColor = 0x8b5cf6; // Bright Violet
        emissiveColor = 0x7c3aed;
      }

      // Base pedestal
      const pedGeo = new THREE.CylinderGeometry(1.6, 1.9, 0.6, 24);
      const pedMat = new THREE.MeshStandardMaterial({
        color: primaryColor,
        emissive: emissiveColor,
        roughness: 0.25,
        metalness: 0.75,
      });
      const pedMesh = new THREE.Mesh(pedGeo, pedMat);
      unitGroup.add(pedMesh);

      // Central crystal/orb
      let coreMesh: THREE.Mesh;
      if (state === "completed") {
        const coreGeo = new THREE.OctahedronGeometry(1.1, 0);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.8,
          roughness: 0.15,
          metalness: 0.9,
        });
        coreMesh = new THREE.Mesh(coreGeo, coreMat);
      } else if (state === "current") {
        const coreGeo = new THREE.IcosahedronGeometry(1.2, 0);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0x8b5cf6,
          emissive: 0x6d28d9,
          emissiveIntensity: 1.0,
          roughness: 0.1,
          metalness: 0.95,
        });
        coreMesh = new THREE.Mesh(coreGeo, coreMat);
      } else {
        const coreGeo = new THREE.DodecahedronGeometry(0.9, 0);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          emissive: 0x1e293b,
          transparent: true,
          opacity: 0.7,
          roughness: 0.5,
        });
        coreMesh = new THREE.Mesh(coreGeo, coreMat);
      }
      coreMesh.position.y = 1.3;
      unitGroup.add(coreMesh);

      // Status Ring
      const ringGeo = new THREE.TorusGeometry(1.8, 0.08, 16, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: state === "current" ? 0.9 : 0.45,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.8;
      unitGroup.add(ringMesh);

      // Vertical energy beacon for current unit
      if (state === "current") {
        const beamGeo = new THREE.CylinderGeometry(0.08, 0.4, 8, 16, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xa855f7,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        });
        const beamMesh = new THREE.Mesh(beamGeo, beamMat);
        beamMesh.position.y = 4.5;
        unitGroup.add(beamMesh);
      }

      scene.add(unitGroup);
      waypoints.push({ mesh: unitGroup, unit, state, index: idx });
    });

    // ── 6. Cosmic particles ──
    const starCount = 350;
    const starCoords = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starCoords[i] = (Math.random() - 0.5) * 80;
      starCoords[i + 1] = (Math.random() - 0.5) * 60;
      starCoords[i + 2] = (Math.random() - 0.5) * 80;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starCoords, 3));
    const starMat = new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.25, transparent: true, opacity: 0.5 });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // Initial camera positioning toward first in-progress or selected unit
    const curIdx = waypoints.findIndex((w) => w.state === "current");
    const initIdx = curIdx !== -1 ? curIdx : 0;
    const initPos = waypointPositions[initIdx] || new THREE.Vector3(0, 0, 0);
    sceneState.current.targetCameraPos.set(initPos.x, initPos.y + 7, initPos.z + 16);
    sceneState.current.targetLookAt.copy(initPos);
    sceneState.current.currentLookAt.copy(initPos);

    sceneState.current = {
      ...sceneState.current,
      scene,
      camera,
      renderer,
      waypoints,
      splineCurve,
    };

    // ── 7. Animation Loop ──
    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = sceneState.current.clock.getDelta();
      const elapsed = sceneState.current.clock.getElapsedTime();

      // Rotate crystals & rings
      waypoints.forEach(({ mesh, state }) => {
        const core = mesh.children[1];
        const ring = mesh.children[2];
        if (core) {
          core.rotation.y += delta * (state === "current" ? 1.2 : 0.4);
          core.rotation.x += delta * 0.2;
        }
        if (ring && state === "current") {
          ring.rotation.z += delta * 0.8;
          const pulse = 1 + Math.sin(elapsed * 3) * 0.08;
          ring.scale.set(pulse, pulse, pulse);
        }
      });

      // Smooth camera interpolation towards target waypoint
      camera.position.lerp(sceneState.current.targetCameraPos, 0.06);
      sceneState.current.currentLookAt.lerp(sceneState.current.targetLookAt, 0.08);
      camera.lookAt(sceneState.current.currentLookAt);

      if (sceneState.current.autoRotateRef && !sceneState.current.isDragging) {
        sceneState.current.cameraAngle += delta * 0.2;
        const target = sceneState.current.targetLookAt;
        const dist = 16;
        sceneState.current.targetCameraPos.x = target.x + Math.sin(sceneState.current.cameraAngle) * dist;
        sceneState.current.targetCameraPos.z = target.z + Math.cos(sceneState.current.cameraAngle) * dist;
      }

      renderer.render(scene, camera);
    };

    animate();
    sceneState.current.animationFrameId = animId;

    // ── 8. Events ──
    const handleMouseDown = (e: MouseEvent) => {
      sceneState.current.isDragging = true;
      sceneState.current.prevMousePos = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      sceneState.current.mouse.set(mouseX, mouseY);

      // Drag to orbit around lookAt
      if (sceneState.current.isDragging) {
        const deltaX = e.clientX - sceneState.current.prevMousePos.x;
        const deltaY = e.clientY - sceneState.current.prevMousePos.y;
        sceneState.current.prevMousePos = { x: e.clientX, y: e.clientY };

        const target = sceneState.current.currentLookAt;
        const offset = camera.position.clone().sub(target);
        const radius = offset.length();

        let theta = Math.atan2(offset.x, offset.z);
        let phi = Math.acos(Math.max(-1, Math.min(1, offset.y / radius)));

        theta -= deltaX * 0.007;
        phi = Math.max(0.1, Math.min(Math.PI / 2.1, phi - deltaY * 0.007));

        sceneState.current.targetCameraPos.x = target.x + radius * Math.sin(phi) * Math.sin(theta);
        sceneState.current.targetCameraPos.y = target.y + radius * Math.cos(phi);
        sceneState.current.targetCameraPos.z = target.z + radius * Math.sin(phi) * Math.cos(theta);
      }

      // Raycaster for hovering waypoint
      sceneState.current.raycaster.setFromCamera(sceneState.current.mouse, camera);
      const meshesToIntersect = waypoints.map((w) => w.mesh.children[0]); // Base cylinder
      const intersects = sceneState.current.raycaster.intersectObjects(meshesToIntersect, false);

      if (intersects.length > 0) {
        const hit = intersects[0].object.parent as THREE.Group;
        if (hit && hit.userData.unit) {
          renderer.domElement.style.cursor = "pointer";
          const unit = hit.userData.unit as RoadmapUnit;
          const done = unit.topics.filter((t) => t.status === "completed").length;
          setHoveredUnit({
            unit,
            state: hit.userData.state,
            completedTopics: done,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
        }
      } else {
        renderer.domElement.style.cursor = sceneState.current.isDragging ? "grabbing" : "grab";
        setHoveredUnit(null);
      }
    };

    const handleMouseUp = () => {
      sceneState.current.isDragging = false;
      if (renderer.domElement) {
        renderer.domElement.style.cursor = "grab";
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const target = sceneState.current.currentLookAt;
      const dir = camera.position.clone().sub(target).normalize();
      const zoomDelta = e.deltaY * 0.03;
      const newPos = sceneState.current.targetCameraPos.clone().add(dir.multiplyScalar(zoomDelta));

      const dist = newPos.distanceTo(target);
      if (dist > 8 && dist < 65) {
        sceneState.current.targetCameraPos.copy(newPos);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const clickMouse = new THREE.Vector2(mouseX, mouseY);

      sceneState.current.raycaster.setFromCamera(clickMouse, camera);
      const meshesToIntersect = waypoints.map((w) => w.mesh.children[0]);
      const intersects = sceneState.current.raycaster.intersectObjects(meshesToIntersect, false);

      if (intersects.length > 0) {
        const hit = intersects[0].object.parent as THREE.Group;
        if (hit && hit.userData.unit) {
          const unit = hit.userData.unit as RoadmapUnit;
          const idx = hit.userData.index as number;
          setSelectedUnitIndex(idx);

          // Focus camera on clicked waypoint
          const pos = waypointPositions[idx];
          sceneState.current.targetCameraPos.set(pos.x, pos.y + 6, pos.z + 15);
          sceneState.current.targetLookAt.copy(pos);

          if (onUnitClick) {
            onUnitClick(unit.id);
          } else if (unit.topics.length > 0) {
            onOpenTopic(unit.topics[0]);
          }
        }
      }
    };

    const domElem = renderer.domElement;
    domElem.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    domElem.addEventListener("wheel", handleWheel, { passive: false });
    domElem.addEventListener("click", handleClick);

    // ── 9. Resize ──
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      domElem.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      domElem.removeEventListener("wheel", handleWheel);
      domElem.removeEventListener("click", handleClick);

      // Cleanup meshes
      tubeGeo.dispose();
      tubeMat.dispose();
      tubeCageGeo.dispose();
      tubeCageMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      if (container.contains(domElem)) {
        container.removeChild(domElem);
      }
    };
  }, [roadmap, waypointPositions, allTopics, onOpenTopic, onUnitClick]);

  // Jump to specific waypoint index
  const jumpToWaypoint = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(roadmap.units.length - 1, index));
      setSelectedUnitIndex(clamped);
      const pos = waypointPositions[clamped];
      if (pos) {
        sceneState.current.targetCameraPos.set(pos.x, pos.y + 6, pos.z + 15);
        sceneState.current.targetLookAt.copy(pos);
      }
    },
    [roadmap.units.length, waypointPositions]
  );

  const activeUnit = roadmap.units[selectedUnitIndex] || roadmap.units[0];
  const activeUnitState = activeUnit ? getUnitState(activeUnit, allTopics, roadmap) : "locked";

  return (
    <div className="copilot-spatial-journey-container" ref={mountRef}>
      {/* Waypoint HUD Header */}
      <div className="copilot-waypoint-hud">
        <div className="copilot-waypoint-hud-left">
          <div className="copilot-waypoint-hud-pill">
            <Compass className="w-3.5 h-3.5 text-[#a855f7]" />
            <span>3D Spatial Orbit Mode</span>
          </div>

          {activeUnit && (
            <div className="copilot-waypoint-hud-pill">
              <span>Unit {activeUnit.unitNumber}: {activeUnit.title}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                activeUnitState === "completed" ? "bg-emerald-500/20 text-emerald-400" :
                activeUnitState === "current" ? "bg-purple-500/20 text-purple-300" :
                "bg-slate-500/20 text-slate-400"
              }`}>
                {activeUnitState.toUpperCase()}
              </span>
            </div>
          )}
        </div>

        <div className="copilot-3d-controls-strip">
          <button
            className="copilot-3d-control-btn"
            onClick={() => setAutoRotate(!autoRotate)}
            title={autoRotate ? "Pause Orbit" : "Auto Orbit"}
          >
            {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{autoRotate ? "Pause" : "Orbit"}</span>
          </button>

          <button
            className="copilot-3d-control-btn"
            onClick={() => jumpToWaypoint(selectedUnitIndex + 1)}
            disabled={selectedUnitIndex >= roadmap.units.length - 1}
            title="Next Checkpoint Beacon"
          >
            <span>Next Unit</span>
            <ChevronRight className="w-3 h-3" />
          </button>

          <button
            className="copilot-3d-control-btn"
            onClick={() => jumpToWaypoint(0)}
            title="Reset to Start of Journey"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Floating Waypoint Hover Tooltip */}
      {hoveredUnit && (
        <div
          className="copilot-3d-node-tooltip"
          style={{ left: `${hoveredUnit.x}px`, top: `${hoveredUnit.y}px` }}
        >
          <div className="copilot-3d-node-tooltip-title flex items-center gap-1.5">
            {hoveredUnit.state === "completed" && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
            {hoveredUnit.state === "locked" && <Lock className="w-3.5 h-3.5 text-slate-400" />}
            <span>Unit {hoveredUnit.unit.unitNumber}: {hoveredUnit.unit.title}</span>
          </div>
          <div className="copilot-3d-node-tooltip-sub">
            {hoveredUnit.completedTopics} of {hoveredUnit.unit.topics.length} topics complete • Click to Inspect
          </div>
        </div>
      )}

      {/* Bottom Hint Strip */}
      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between pointer-events-none text-xs text-[var(--text-muted)]">
        <span className="copilot-3d-hint">
          Drag to fly 360° around path • Scroll wheel to zoom in/out • Click any beacon to open unit
        </span>
        {activeUnit && (
          <button
            onClick={() => onUnitClick ? onUnitClick(activeUnit.id) : onOpenTopic(activeUnit.topics[0])}
            className="pointer-events-auto px-3.5 py-1.5 bg-[#8251ee] hover:bg-[#7342df] text-white text-xs font-semibold rounded-lg shadow-md transition-all flex items-center gap-1 cursor-pointer"
          >
            <span>Explore Unit {activeUnit.unitNumber}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
