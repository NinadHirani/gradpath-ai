"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { Sparkles, RotateCcw, Play, Pause, Eye } from "lucide-react";

interface SubjectNodeData {
  id: string;
  name: string;
  category: string;
  units: number;
  color: number;
  emissive: number;
  distance: number;
  speed: number;
  angle: number;
  size: number;
}

const NODES_DATA: SubjectNodeData[] = [
  { id: "dsa", name: "Data Structures & Algorithms", category: "Computer Science", units: 8, color: 0x38bdf8, emissive: 0x0284c7, distance: 7.5, speed: 0.28, angle: 0, size: 0.8 },
  { id: "toc", name: "Theory of Computation", category: "Discrete Math", units: 6, color: 0xa855f7, emissive: 0x7e22ce, distance: 9.8, speed: 0.21, angle: 1.2, size: 0.75 },
  { id: "os", name: "Operating Systems", category: "Systems Engineering", units: 7, color: 0x10b981, emissive: 0x059669, distance: 12.0, speed: 0.17, angle: 2.4, size: 0.85 },
  { id: "ml", name: "Machine Learning & AI", category: "Applied Intelligence", units: 9, color: 0xf43f5e, emissive: 0xe11d48, distance: 14.2, speed: 0.14, angle: 3.6, size: 0.9 },
  { id: "dbms", name: "Database Systems", category: "Information Architecture", units: 5, color: 0xf59e0b, emissive: 0xd97706, distance: 16.5, speed: 0.11, angle: 4.8, size: 0.78 },
  { id: "qm", name: "Quantum Mechanics & Physics", category: "Natural Sciences", units: 8, color: 0x06b6d4, emissive: 0x0891b2, distance: 18.5, speed: 0.09, angle: 5.7, size: 0.82 },
];

interface KnowledgeUniverse3DProps {
  onSelectSubject: (subjectName: string) => void;
}

export function KnowledgeUniverse3D({ onSelectSubject }: KnowledgeUniverse3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<{ name: string; category: string; units: number; x: number; y: number } | null>(null);

  const sceneState = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    nucleus: THREE.Group;
    satellites: { mesh: THREE.Mesh; data: SubjectNodeData; halo: THREE.Mesh }[];
    starPoints: THREE.Points;
    animationFrameId: number;
    clock: { getDelta: () => number; getElapsedTime: () => number };
    isDragging: boolean;
    prevMousePos: { x: number; y: number };
    rotationVelocity: { x: number; y: number };
    targetRotation: { x: number; y: number };
    raycaster: THREE.Raycaster;
    mouse: THREE.Vector2;
    autoRotateRef: boolean;
  }>({
    scene: null as any,
    camera: null as any,
    renderer: null as any,
    nucleus: null as any,
    satellites: [],
    starPoints: null as any,
    animationFrameId: 0,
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
    isDragging: false,
    prevMousePos: { x: 0, y: 0 },
    rotationVelocity: { x: 0, y: 0 },
    targetRotation: { x: 0.25, y: 0 },
    raycaster: new THREE.Raycaster(),
    mouse: new THREE.Vector2(-999, -999),
    autoRotateRef: true,
  });

  // Keep autoRotate ref synced
  useEffect(() => {
    sceneState.current.autoRotateRef = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 380;

    // ── 1. Scene & Camera ──
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 14, 28);
    camera.lookAt(0, 0, 0);

    // ── 2. Renderer ──
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.className = "copilot-3d-canvas";

    // ── 3. Lights ──
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xa855f7, 3.5, 50);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);

    const secondaryLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
    secondaryLight.position.set(20, 30, 20);
    scene.add(secondaryLight);

    // ── 4. Central AI Nucleus ──
    const nucleus = new THREE.Group();

    // Solid faceted core
    const coreGeo = new THREE.IcosahedronGeometry(2.4, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      emissive: 0x6d28d9,
      roughness: 0.2,
      metalness: 0.85,
      wireframe: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    nucleus.add(coreMesh);

    // Wireframe glowing cage
    const cageGeo = new THREE.IcosahedronGeometry(2.8, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    nucleus.add(cageMesh);

    // Inner glowing ring
    const ringGeo = new THREE.TorusGeometry(3.5, 0.05, 16, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.5;
    nucleus.add(ringMesh);

    scene.add(nucleus);

    // ── 5. Orbit Lines & Satellites ──
    const satellites: { mesh: THREE.Mesh; data: SubjectNodeData; halo: THREE.Mesh }[] = [];

    NODES_DATA.forEach((node) => {
      // Orbit Ring line
      const orbitCurve = new THREE.EllipseCurve(0, 0, node.distance, node.distance, 0, 2 * Math.PI, false, 0);
      const points = orbitCurve.getPoints(96);
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(points);
      const orbitMat = new THREE.LineBasicMaterial({
        color: node.color,
        transparent: true,
        opacity: 0.18,
      });
      const orbitLine = new THREE.Line(orbitGeo, orbitMat);
      orbitLine.rotation.x = Math.PI / 2;
      scene.add(orbitLine);

      // Satellite mesh
      const sphereGeo = new THREE.SphereGeometry(node.size, 24, 24);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: node.color,
        emissive: node.emissive,
        emissiveIntensity: 0.6,
        roughness: 0.25,
        metalness: 0.7,
      });
      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      sphereMesh.userData = { nodeData: node };

      // Halo ring around satellite
      const haloGeo = new THREE.RingGeometry(node.size * 1.3, node.size * 1.5, 32);
      const haloMat = new THREE.MeshBasicMaterial({
        color: node.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.rotation.x = Math.PI / 2;
      sphereMesh.add(haloMesh);

      scene.add(sphereMesh);
      satellites.push({ mesh: sphereMesh, data: node, halo: haloMesh });
    });

    // ── 6. Ambient Starfield ──
    const starCount = 500;
    const starCoords = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starCoords[i] = (Math.random() - 0.5) * 80;
      starCoords[i + 1] = (Math.random() - 0.5) * 60;
      starCoords[i + 2] = (Math.random() - 0.5) * 80;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starCoords, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.2,
      transparent: true,
      opacity: 0.6,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // Save refs
    sceneState.current = {
      ...sceneState.current,
      scene,
      camera,
      renderer,
      nucleus,
      satellites,
      starPoints,
    };

    // ── 7. Animation Loop ──
    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = sceneState.current.clock.getDelta();
      const elapsed = sceneState.current.clock.getElapsedTime();

      // Nucleus rotation and breath
      if (nucleus) {
        nucleus.rotation.y += delta * 0.4;
        nucleus.rotation.x = Math.sin(elapsed * 0.5) * 0.15;
        const scale = 1 + Math.sin(elapsed * 2.2) * 0.04;
        coreMesh.scale.set(scale, scale, scale);
        cageMesh.rotation.y -= delta * 0.25;
        cageMesh.rotation.z += delta * 0.15;
      }

      // Orbit satellites around center
      satellites.forEach(({ mesh, data, halo }) => {
        const curAngle = data.angle + elapsed * data.speed * (sceneState.current.autoRotateRef ? 1 : 0.2);
        mesh.position.x = Math.cos(curAngle) * data.distance;
        mesh.position.z = Math.sin(curAngle) * data.distance;
        mesh.position.y = Math.sin(curAngle * 2 + data.distance) * 0.9;
        mesh.rotation.y += delta * 0.8;
        halo.rotation.z += delta * 0.5;
      });

      // Starfield subtle drift
      if (starPoints) {
        starPoints.rotation.y += delta * 0.02;
      }

      // Smooth camera orbit damping from user drag
      if (!sceneState.current.isDragging) {
        sceneState.current.targetRotation.y += sceneState.current.rotationVelocity.y;
        sceneState.current.targetRotation.x += sceneState.current.rotationVelocity.x;
        sceneState.current.rotationVelocity.x *= 0.92;
        sceneState.current.rotationVelocity.y *= 0.92;
      }

      const dist = 28;
      const rotY = sceneState.current.targetRotation.y;
      const rotX = Math.max(-0.6, Math.min(0.9, sceneState.current.targetRotation.x));
      camera.position.x = Math.sin(rotY) * Math.cos(rotX) * dist;
      camera.position.z = Math.cos(rotY) * Math.cos(rotX) * dist;
      camera.position.y = Math.sin(rotX) * dist + 8;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();
    sceneState.current.animationFrameId = animId;

    // ── 8. Interactive Events (Raycast + Drag Orbit) ──
    const handlePointerDown = (e: MouseEvent) => {
      sceneState.current.isDragging = true;
      sceneState.current.prevMousePos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      sceneState.current.mouse.set(mouseX, mouseY);

      // Orbit drag
      if (sceneState.current.isDragging) {
        const deltaX = e.clientX - sceneState.current.prevMousePos.x;
        const deltaY = e.clientY - sceneState.current.prevMousePos.y;
        sceneState.current.prevMousePos = { x: e.clientX, y: e.clientY };

        sceneState.current.targetRotation.y -= deltaX * 0.006;
        sceneState.current.targetRotation.x += deltaY * 0.006;
        sceneState.current.rotationVelocity = { x: deltaY * 0.001, y: -deltaX * 0.001 };
      }

      // Raycasting for hovered satellite
      sceneState.current.raycaster.setFromCamera(sceneState.current.mouse, camera);
      const meshes = satellites.map((s) => s.mesh);
      const intersects = sceneState.current.raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        const data = hit.userData.nodeData as SubjectNodeData;
        if (data) {
          hit.scale.set(1.25, 1.25, 1.25);
          renderer.domElement.style.cursor = "pointer";
          setHoveredNode({
            name: data.name,
            category: data.category,
            units: data.units,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
        }
      } else {
        satellites.forEach(({ mesh, data }) => {
          mesh.scale.set(1, 1, 1);
        });
        renderer.domElement.style.cursor = sceneState.current.isDragging ? "grabbing" : "grab";
        setHoveredNode(null);
      }
    };

    const handlePointerUp = () => {
      sceneState.current.isDragging = false;
      if (renderer.domElement) {
        renderer.domElement.style.cursor = "grab";
      }
    };

    const handleClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const clickMouse = new THREE.Vector2(mouseX, mouseY);

      sceneState.current.raycaster.setFromCamera(clickMouse, camera);
      const meshes = satellites.map((s) => s.mesh);
      const intersects = sceneState.current.raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        const data = hit.userData.nodeData as SubjectNodeData;
        if (data) {
          // Camera zoom pulse towards clicked node
          onSelectSubject(data.name);
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        sceneState.current.isDragging = true;
        sceneState.current.prevMousePos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (sceneState.current.isDragging && e.touches.length === 1) {
        const deltaX = e.touches[0].clientX - sceneState.current.prevMousePos.x;
        const deltaY = e.touches[0].clientY - sceneState.current.prevMousePos.y;
        sceneState.current.prevMousePos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        sceneState.current.targetRotation.y -= deltaX * 0.007;
        sceneState.current.targetRotation.x += deltaY * 0.007;
      }
    };

    const handleTouchEnd = () => {
      sceneState.current.isDragging = false;
    };

    const domElem = renderer.domElement;
    domElem.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("mouseup", handlePointerUp);
    domElem.addEventListener("click", handleClick);
    domElem.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);

    // ── 9. Resize Handling ──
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

    // ── 10. Cleanup ──
    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      domElem.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mouseup", handlePointerUp);
      domElem.removeEventListener("click", handleClick);
      domElem.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);

      // Dispose Three objects
      coreGeo.dispose();
      coreMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      starGeo.dispose();
      starMat.dispose();

      satellites.forEach(({ mesh, halo }) => {
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
        halo.geometry.dispose();
        if (Array.isArray(halo.material)) {
          halo.material.forEach((m) => m.dispose());
        } else {
          halo.material.dispose();
        }
      });

      renderer.dispose();
      if (container.contains(domElem)) {
        container.removeChild(domElem);
      }
    };
  }, [onSelectSubject]);

  const resetCamera = useCallback(() => {
    sceneState.current.targetRotation = { x: 0.25, y: 0 };
    sceneState.current.rotationVelocity = { x: 0, y: 0 };
  }, []);

  return (
    <div className="copilot-3d-universe-wrap" ref={mountRef}>
      {/* HUD Overlay */}
      <div className="copilot-3d-hud-overlay">
        <div className="copilot-3d-hud-top">
          <div className="copilot-3d-badge">
            <span className="copilot-3d-badge-dot" />
            <span>Interactive 3D Study Universe</span>
          </div>

          <div className="copilot-3d-controls-strip">
            <button
              className="copilot-3d-control-btn"
              onClick={() => setAutoRotate(!autoRotate)}
              title={autoRotate ? "Pause Orbit" : "Resume Orbit"}
            >
              {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{autoRotate ? "Pause Orbit" : "Orbit"}</span>
            </button>

            <button
              className="copilot-3d-control-btn"
              onClick={resetCamera}
              title="Reset View Orientation"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="copilot-3d-hud-bottom">
          <div className="copilot-3d-hint">
            ✦ Drag to orbit 360° • Click any orbiting subject satellite to generate curriculum
          </div>
        </div>
      </div>

      {/* Floating Interactive Hover Tooltip */}
      {hoveredNode && (
        <div
          className="copilot-3d-node-tooltip"
          style={{ left: `${hoveredNode.x}px`, top: `${hoveredNode.y}px` }}
        >
          <div className="copilot-3d-node-tooltip-title">{hoveredNode.name}</div>
          <div className="copilot-3d-node-tooltip-sub">
            {hoveredNode.category} • {hoveredNode.units} Units • Click to Load
          </div>
        </div>
      )}
    </div>
  );
}
