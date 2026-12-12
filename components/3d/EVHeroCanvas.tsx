'use client';

import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

export function EVHeroCanvas() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      currentMount.clientWidth / currentMount.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 3, 10);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    currentMount.appendChild(renderer.domElement);

    // Ambient & Directional Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x10b981, 1.5);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    const blueLight = new THREE.PointLight(0x2563eb, 2, 20);
    blueLight.position.set(-5, 2, -2);
    scene.add(blueLight);

    // Ground Route Line Grid
    const gridHelper = new THREE.GridHelper(30, 30, 0x10b981, 0x1e293b);
    gridHelper.position.y = -1;
    scene.add(gridHelper);

    // EV Futuristic Car Body (Geometric Group)
    const carGroup = new THREE.Group();

    // Chassis
    const chassisGeo = new THREE.BoxGeometry(2.4, 0.6, 4.2);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.8,
      roughness: 0.2,
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.position.y = 0.2;
    carGroup.add(chassis);

    // Cabin Glass
    const cabinGeo = new THREE.BoxGeometry(1.8, 0.5, 2.2);
    const cabinMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      transmission: 0.6,
      opacity: 1,
      transparent: true,
      roughness: 0.1,
      ior: 1.5,
    });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 0.75, -0.2);
    carGroup.add(cabin);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 24);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    wheelGeo.rotateZ(Math.PI / 2);

    const positions = [
      [-1.2, 0, 1.4],
      [1.2, 0, 1.4],
      [-1.2, 0, -1.4],
      [1.2, 0, -1.4],
    ];

    positions.forEach(([x, y, z]) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(x, y, z);
      carGroup.add(wheel);
    });

    scene.add(carGroup);

    // Charging Station Hub Symbol
    const hubGeo = new THREE.CylinderGeometry(0.4, 0.5, 3.5, 32);
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.1,
    });
    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.position.set(4, 0.75, -2);
    scene.add(hub);

    // Glowing Charging Cable Ring
    const ringGeo = new THREE.TorusGeometry(0.8, 0.08, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(4, 1.8, -2);
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);

    // Energy Flow Particles
    const particleCount = 60;
    const particleGeo = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = (Math.random() - 0.5) * 10;
      particlePos[i * 3 + 1] = Math.random() * 3;
      particlePos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.12,
      transparent: true,
      opacity: 0.8,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Animation Loop
    let reqId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      reqId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Slow rotation of EV car model
      carGroup.rotation.y = Math.sin(elapsedTime * 0.5) * 0.2 - 0.3;
      carGroup.position.y = Math.sin(elapsedTime * 2) * 0.05;

      // Pulse ring glow
      ring.scale.setScalar(1 + Math.sin(elapsedTime * 3) * 0.08);

      // Rotate particles
      particles.rotation.y = elapsedTime * 0.1;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!currentMount) return;
      camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(reqId);
      window.removeEventListener('resize', handleResize);
      if (currentMount.contains(renderer.domElement)) {
        currentMount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[400px] lg:h-[500px] rounded-3xl overflow-hidden bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border border-slate-800 shadow-2xl">
      <div ref={mountRef} className="w-full h-full" />

      {/* Floating 3D Data Cards Overlay */}
      <div className="absolute top-6 left-6 bg-slate-900/80 backdrop-blur-md border border-emerald-500/30 p-3.5 rounded-2xl shadow-xl flex items-center gap-3">
        <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
        <div>
          <p className="text-xs font-medium text-slate-400">Arrival Battery</p>
          <p className="text-lg font-bold text-emerald-400">24% (Safe Reserve)</p>
        </div>
      </div>

      <div className="absolute bottom-6 right-6 bg-slate-900/80 backdrop-blur-md border border-blue-500/30 p-3.5 rounded-2xl shadow-xl flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold text-xs">
          150kW
        </div>
        <div>
          <p className="text-xs font-medium text-slate-400">Predicted Queue</p>
          <p className="text-sm font-bold text-white">0 Vehicles Waiting (Instant Slot)</p>
        </div>
      </div>
    </div>
  );
}
