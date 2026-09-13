"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import type { DifficultyLevel } from "@/lib/copilot-types";

interface HologramCompass3DProps {
  difficulty?: DifficultyLevel;
  isCompleted?: boolean;
  celebrating?: boolean;
}

export function HologramCompass3D({
  difficulty = "medium",
  isCompleted = false,
  celebrating = false,
}: HologramCompass3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const celebrationRef = useRef<boolean>(celebrating);

  useEffect(() => {
    celebrationRef.current = celebrating;
  }, [celebrating]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const size = 68;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 4.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.className = "copilot-hologram-canvas";

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xa855f7, 2.5);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    // Color based on completion / difficulty
    let mainColor = 0xa855f7; // purple
    let emissiveColor = 0x6d28d9;

    if (isCompleted) {
      mainColor = 0x10b981; // emerald
      emissiveColor = 0x059669;
    } else if (difficulty === "easy") {
      mainColor = 0x06b6d4; // cyan
      emissiveColor = 0x0891b2;
    } else if (difficulty === "hard") {
      mainColor = 0xf43f5e; // rose
      emissiveColor = 0xbe123c;
    }

    // Geometry selection based on difficulty
    let geo: THREE.BufferGeometry;
    let wireGeo: THREE.BufferGeometry;

    if (difficulty === "easy") {
      geo = new THREE.OctahedronGeometry(1.0, 0);
      wireGeo = new THREE.OctahedronGeometry(1.2, 0);
    } else if (difficulty === "hard") {
      geo = new THREE.TorusKnotGeometry(0.65, 0.22, 48, 8);
      wireGeo = new THREE.TorusKnotGeometry(0.72, 0.24, 32, 6);
    } else {
      geo = new THREE.DodecahedronGeometry(1.0, 0);
      wireGeo = new THREE.DodecahedronGeometry(1.22, 0);
    }

    const mat = new THREE.MeshStandardMaterial({
      color: mainColor,
      emissive: emissiveColor,
      roughness: 0.2,
      metalness: 0.85,
    });
    const mesh = new THREE.Mesh(geo, mat);

    const wireMat = new THREE.MeshBasicMaterial({
      color: mainColor,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);

    const group = new THREE.Group();
    group.add(mesh);
    group.add(wireMesh);
    scene.add(group);

    // ── Celebration Particle Burst System ──
    const particleCount = 120;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleVelocities: THREE.Vector3[] = [];

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = 0;
      particlePositions[i * 3 + 1] = 0;
      particlePositions[i * 3 + 2] = 0;

      const dir = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      ).normalize().multiplyScalar(Math.random() * 3.5 + 1.5);
      particleVelocities.push(dir);
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x10b981,
      size: 0.15,
      transparent: true,
      opacity: 0,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let celebrationProgress = 0;
    let animId = 0;
    let lastTime = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const delta = Math.min((now - lastTime) * 0.001, 0.1);
      lastTime = now;

      group.rotation.x += delta * 0.7;
      group.rotation.y += delta * 1.1;
      wireMesh.rotation.z -= delta * 0.5;

      // Handle celebration burst
      if (celebrationRef.current) {
        celebrationProgress += delta * 1.6;
        particleMat.opacity = Math.max(0, 1 - celebrationProgress);

        const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
        const array = posAttr.array as Float32Array;

        for (let i = 0; i < particleCount; i++) {
          const vel = particleVelocities[i];
          array[i * 3] += vel.x * delta;
          array[i * 3 + 1] += vel.y * delta;
          array[i * 3 + 2] += vel.z * delta;
        }
        posAttr.needsUpdate = true;
      } else {
        celebrationProgress = 0;
        particleMat.opacity = 0;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      geo.dispose();
      mat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [difficulty, isCompleted]);

  return (
    <div
      ref={mountRef}
      className="copilot-hologram-compass"
      title={`Topic Geometry • Difficulty: ${difficulty} • ${isCompleted ? "Mastered" : "In Progress"}`}
    />
  );
}
