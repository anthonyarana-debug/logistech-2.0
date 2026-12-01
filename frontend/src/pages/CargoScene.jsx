import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import * as THREE from 'three'

const poses = [
  { x: -0.65, y: 0.94, turn: -0.12, scan: 1, received: 0 },
  { x: 0.82, y: 0.94, turn: 0.54, scan: 0, received: 1 },
  { x: 0.04, y: 0.94, turn: -0.26, scan: 0, received: 1 },
]

function cargoTexture(boxId, branch) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#bd8d55'
  ctx.fillRect(0, 0, 512, 512)
  for (let line = 1; line < 512; line += 2) {
    ctx.fillStyle = line % 5 ? '#fff4c710' : '#4a2d0f25'
    ctx.fillRect(line, 0, 1, 512)
  }
  ctx.fillStyle = '#8c612e'
  ctx.fillRect(235, 0, 45, 512)
  ctx.fillStyle = '#a3743c'
  ctx.fillRect(238, 0, 4, 512)
  if (boxId) {
    ctx.fillStyle = '#f3ecd5'
    ctx.fillRect(133, 143, 254, 222)
    ctx.fillStyle = '#14221a'
    ctx.font = '600 28px sans-serif'
    ctx.fillText('LOGISTECH', 151, 188)
    ctx.font = '700 54px monospace'
    ctx.fillText(boxId, 149, 249)
    for (let x = 153; x < 363; x += 5) ctx.fillRect(x, 277, x % 3 + 1, 41)
    ctx.font = '600 17px monospace'
    ctx.fillText(branch.toUpperCase(), 151, 344)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export default function CargoScene({ stage, boxId, branch }) {
  const surface = useRef(null)
  const resources = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const host = surface.current
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
    if (!context) return
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.5))
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0b1a15')
    scene.fog = new THREE.Fog('#0b1a15', 6, 13)
    const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 25)
    camera.position.set(3.7, 3.05, 5.8)
    camera.lookAt(0, 0.96, 0)
    scene.add(new THREE.HemisphereLight('#fff0cb', '#243b2b', 2.3))
    const key = new THREE.DirectionalLight('#fff0ce', 2.2)
    key.position.set(3, 7, 4)
    scene.add(key)
    const rim = new THREE.DirectionalLight('#c5f278', 1.15)
    rim.position.set(-4, 2, -2)
    scene.add(rim)
    const floor = new THREE.GridHelper(16, 26, '#6b955e', '#2a4939')
    floor.position.y = -0.25
    scene.add(floor)

    const steel = new THREE.MeshStandardMaterial({ color: '#426052', roughness: 0.7, metalness: 0.55 })
    const rollers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 2.25, 12), steel, 21)
    const matrix = new THREE.Matrix4().makeRotationX(Math.PI / 2)
    for (let index = 0; index < 21; index++) {
      matrix.setPosition((index - 10) * 0.26, 0, 0)
      rollers.setMatrixAt(index, matrix)
    }
    scene.add(rollers)
    const railShape = new THREE.BoxGeometry(5.65, 0.16, 0.12)
    for (const edge of [-1.17, 1.17]) {
      const rail = new THREE.Mesh(railShape, steel)
      rail.position.set(0, 0.03, edge)
      scene.add(rail)
    }

    const plain = cargoTexture()
    const label = cargoTexture(boxId, branch)
    const cardboard = new THREE.MeshStandardMaterial({ map: plain, roughness: 0.91 })
    const labeled = new THREE.MeshStandardMaterial({ map: label, roughness: 0.93 })
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.72, 1.38),
      [cardboard, cardboard, cardboard, cardboard, labeled, cardboard])
    cargo.position.set(-1.22, 0.94, 0)
    cargo.rotation.y = -0.68
    scene.add(cargo)

    const scanner = new THREE.Mesh(
      new THREE.PlaneGeometry(2.75, 0.035),
      new THREE.MeshBasicMaterial({ color: '#c5f278', opacity: 0, transparent: true, depthWrite: false }),
    )
    scanner.position.set(0, 0.58, 0.71)
    cargo.add(scanner)

    const landing = new THREE.Mesh(
      new THREE.RingGeometry(1.04, 1.09, 52),
      new THREE.MeshBasicMaterial({ color: '#c5f278', opacity: 0, transparent: true, side: THREE.DoubleSide }),
    )
    landing.rotation.x = -Math.PI / 2
    landing.position.set(0, 0.13, 0)
    scene.add(landing)

    const render = () => renderer.render(scene, camera)
    function resize() {
      const { width, height } = host.getBoundingClientRect()
      if (width < 1 || height < 1) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
      render()
    }
    function onLost(event) {
      event.preventDefault()
      setReady(false)
    }
    function onRestored() {
      render()
      setReady(true)
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)
    host.append(canvas)
    const observer = new globalThis.ResizeObserver(resize)
    observer.observe(host)
    resources.current = { cargo, scanner, landing, render }
    resize()
    setReady(true)
    return () => {
      resources.current = null
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      canvas.remove()
      for (const item of [floor, rollers, cargo, scanner, landing]) item.geometry.dispose()
      railShape.dispose()
      rollers.dispose()
      for (const material of [floor.material, steel, cardboard, labeled, scanner.material, landing.material]) material.dispose()
      for (const texture of [plain, label]) texture.dispose()
      renderer.dispose()
    }
  }, [boxId, branch])

  useEffect(() => {
    const scene = resources.current
    if (!scene) return
    const pose = poses[stage]
    const motion = gsap.timeline({ onUpdate: scene.render, defaults: { duration: 0.84, ease: 'power3.inOut' } })
    motion.to(scene.cargo.position, { x: pose.x, y: pose.y, z: stage === 2 ? 0.54 : 0 }, 0)
      .to(scene.cargo.rotation, { y: pose.turn }, 0)
      .to(scene.landing.position, { x: pose.x, z: stage === 2 ? 0.54 : 0 }, 0)
      .to(scene.landing.material, { opacity: pose.received * 0.85, duration: 0.32 }, 0.52)
      .set(scene.scanner.position, { y: 0.67 }, 0)
      .to(scene.scanner.material, { opacity: pose.scan, duration: 0.2 }, 0.32)
      .to(scene.scanner.position, { y: -0.63, duration: 0.72 }, 0.36)
      .to(scene.scanner.material, { opacity: 0, duration: 0.19 }, 0.96)
    return () => motion.kill()
  }, [stage])

  return <div className="trace-cargo-scene" data-ready={ready} data-stage={stage} ref={surface} aria-hidden="true" />
}
