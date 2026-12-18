"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { planets } from "@/lib/content";
import { makeChart, sunLayout, type SolarFrame } from "./solar-layout";
import {
  pigmentTexture,
  pencilShading,
  inkContours,
  sketchedRings,
} from "./planet-ink";

export default function SolarCanvas({
  active,
  paused,
  reduced,
  onReady,
  onFailure,
  onFrame,
}: {
  active: number;
  paused: boolean;
  reduced: boolean;
  onReady: () => void;
  onFailure: () => void;
  onFrame: (frame: SolarFrame) => void;
}) {
  const stopped = useRef(paused);
  useEffect(() => {
    stopped.current = paused;
  }, [paused]);
  const host = useRef<HTMLDivElement>(null),
    selected = useRef(active);
  useEffect(() => {
    selected.current = active;
  }, [active]);
  useEffect(() => {
    if (!host.current) return;
    const target = host.current;
    let renderer: THREE.WebGLRenderer;
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
      if (!context) {
        onFailure();
        return;
      }
      renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
    } catch {
      onFailure();
      return;
    }
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.35 : 1.6),
    );
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    target.appendChild(renderer.domElement);
    const scene = new THREE.Scene(),
      camera = new THREE.OrthographicCamera(-500, 500, 250, -250, 0.1, 2000);
    camera.position.z = 900;
    // Region: physical spheres with baked pigment and hand-drawn construction lines.
    scene.add(new THREE.AmbientLight("#fff6e4", 0.38));
    const light = new THREE.DirectionalLight("#fff8ed", 2.0);
    light.position.set(-500, 300, 380);
    scene.add(light);
    const geometry = new THREE.SphereGeometry(1, 40, 28);
    const vertices = geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      const irregularity =
        1 + Math.sin(x * 13 + y * 7) * Math.cos(z * 11) * 0.006;
      vertices.setXYZ(i, x * irregularity, y * irregularity, z * irregularity);
    }
    geometry.computeVertexNormals();
    const gradientMap = pencilShading();
    const surfaces: THREE.Mesh<THREE.SphereGeometry, THREE.MeshToonMaterial>[] =
      [];
    const meshes = planets.map((planet, i) => {
      const body = new THREE.Group();
      const surface = new THREE.Mesh(
        geometry,
        new THREE.MeshToonMaterial({
          map: pigmentTexture(planet.color, i + 1, planet.world),
          gradientMap,
        }),
      );
      surface.rotation.order = "ZXY";
      surface.rotation.z = [0.03, -0.09, 0.28, -0.24, -0.1, -0.34, 1.28, 0.27][
        i
      ];
      surfaces.push(surface);
      body.add(surface, inkContours(i + 1));
      scene.add(body);
      return body;
    });
    meshes[5].add(sketchedRings());
    meshes[6].add(sketchedRings(true));
    const sun = new THREE.Group();
    const sunSurface = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: { pigment: { value: pigmentTexture("#e7a443", 31) } },
        vertexShader: `
          varying vec2 vMap;
          varying float facing;
          void main(){
            vMap=uv;
            facing=max(0.,normalize(normalMatrix*normal).z);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        // Solar limb darkening keeps the centre luminous through the pencil marks.
        fragmentShader: `
          uniform sampler2D pigment;
          varying vec2 vMap;
          varying float facing;
          void main(){
            float limb=1.0-clamp(facing,0.,1.);
            vec3 wash = texture2D(pigment,vMap).rgb;
            gl_FragColor=vec4(wash*mix(vec3(1.09,1.14,1.03),vec3(.69,.24,.14),pow(limb,1.5)),1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
    sun.add(sunSurface, inkContours(31, true));
    scene.add(sun);
    let elapsed = 0,
      chart: ReturnType<typeof makeChart>;
    let w = 1000,
      h = 490,
      frame = 0,
      visible = true,
      last = 0,
      completed = false;
    let forceDraw = true,
      drawnSelection = -1;
    function resize() {
      forceDraw = true;
      w = target.clientWidth;
      h = target.clientHeight;
      chart = makeChart(w, h);
      renderer.setSize(w, h);
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(target);
    resize();
    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: "100px" },
    );
    intersection.observe(target);
    function draw(time: number) {
      frame = requestAnimationFrame(draw);
      if (!visible || document.hidden || time - last < (reduced ? 0 : 32))
        return;
      if (
        completed &&
        (reduced || stopped.current) &&
        drawnSelection === selected.current &&
        !forceDraw
      ) {
        last = time;
        return;
      }
      drawnSelection = selected.current;
      forceDraw = false;
      if (!completed || !stopped.current)
        elapsed += Math.min(90, time - (last || time));
      last = time;
      const points = chart.points(Math.max(0, elapsed - 1450), reduced);
      const progress = reduced || completed ? 1 : Math.min(1, elapsed / 1450);
      const travel = Math.min(1, progress / 0.78);
      const ease = travel * travel * (3 - 2 * travel);
      const solar = sunLayout(w, h);
      sun.position.set(
        THREE.MathUtils.lerp(0, solar.x - w / 2, ease),
        THREE.MathUtils.lerp(0, h / 2 - solar.y, ease),
        70,
      );
      sun.scale.setScalar(
        THREE.MathUtils.lerp(Math.min(w, h) * 0.34, solar.radius, ease),
      );
      if (!reduced) sunSurface.rotation.y = elapsed * 0.000105;
      meshes.forEach((mesh, i) => {
        const point = points[i];
        // The solar disc sits in front of the far side of the orbits.
        const reveal = Math.min(
          1,
          Math.max(0, (progress - 0.74 - i * 0.012) / 0.15),
        );
        mesh.visible = reveal > 0 && point.x + point.radius * 2.2 > 0;
        mesh.position.set(point.x - w / 2, h / 2 - point.y, 0);
        const destinationScale =
          reveal * point.radius * (selected.current === i ? 1.06 : 1);
        mesh.scale.setScalar(
          reduced ||
            stopped.current ||
            progress < 1 ||
            mesh.scale.x > point.radius * 1.11
            ? destinationScale
            : mesh.scale.x + (destinationScale - mesh.scale.x) * 0.15,
        );
        if (!reduced) {
          // Keep coastlines and the two storm systems in view during the tour.
          const turn = elapsed * 0.000075;
          surfaces[i].rotation.y =
            i === 2
              ? 0.72 * Math.sin(turn)
              : i === 4 || i === 7
                ? 0.38 * Math.sin(turn)
                : turn * (1 + i * 0.06);
        }
      });
      onFrame({ points, width: w, height: h });
      renderer.render(scene, camera);
      if (progress === 1 && !completed) {
        completed = true;
        onReady();
      }
    }
    frame = requestAnimationFrame(draw);
    function lost(event: Event) {
      event.preventDefault();
      onFailure();
    }
    renderer.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      // Materials and geometry are shared by pencil strokes; dispose each once.
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          geometries.add(object.geometry);
          const collection = Array.isArray(object.material)
            ? object.material
            : [object.material];
          collection.forEach((material: THREE.Material) =>
            materials.add(material),
          );
        }
      });
      geometries.forEach((item) => item.dispose());
      materials.forEach((material) => {
        if (
          material instanceof THREE.MeshToonMaterial ||
          material instanceof THREE.MeshBasicMaterial
        )
          material.map?.dispose();
        material.dispose();
      });
      sunSurface.material.uniforms.pigment.value.dispose();
      gradientMap.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduced, onReady, onFailure, onFrame]);
  return <div ref={host} className="solar-canvas" aria-hidden="true" />;
}
