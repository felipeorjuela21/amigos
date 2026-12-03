'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { WebGPURenderer } from 'three/webgpu'

export function GiftScene() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(0, 0.1, 7)

    let renderer: WebGPURenderer | null = null
    let resizeObserver: ResizeObserver | null = null
    let animationId = 0
    let disposed = false
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const compactViewport = window.matchMedia('(max-width: 720px)')
    const meshes: THREE.Mesh[] = []
    const ornaments: THREE.Mesh[] = []

    scene.add(new THREE.AmbientLight(0xffffff, 2.1))
    const keyLight = new THREE.DirectionalLight(0xffe7c8, 3.3)
    keyLight.position.set(-3, 4, 6)
    scene.add(keyLight)
    const fillLight = new THREE.PointLight(0xffd9c9, 2.4, 14)
    fillLight.position.set(3, -1, 4)
    scene.add(fillLight)

    const gift = new THREE.Group()
    const boxMaterial = new THREE.MeshStandardMaterial({ color: 0xe85d62, roughness: 0.42, metalness: 0.05 })
    const ribbonMaterial = new THREE.MeshStandardMaterial({ color: 0xf4bd58, roughness: 0.3, metalness: 0.25 })
    const addMesh = (mesh: THREE.Mesh, target: THREE.Object3D = gift) => {
      target.add(mesh)
      meshes.push(mesh)
      return mesh
    }
    const box = addMesh(new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.8, 1.75), boxMaterial))
    box.position.y = -0.35
    const lid = addMesh(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.34, 1.92), ribbonMaterial))
    lid.position.y = 0.65
    const frontRibbon = addMesh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.7, 1.79), ribbonMaterial))
    frontRibbon.position.set(0, -0.35, 0.02)
    const topRibbon = addMesh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 1.96), ribbonMaterial))
    topRibbon.position.set(0, 0.84, 0)

    const loopGeometry = new THREE.TorusGeometry(0.32, 0.085, 10, 22, Math.PI * 1.8)
    const leftLoop = addMesh(new THREE.Mesh(loopGeometry, ribbonMaterial))
    leftLoop.position.set(-0.15, 1.12, 0.03)
    leftLoop.rotation.z = 0.55
    leftLoop.rotation.x = -0.12
    const rightLoop = addMesh(new THREE.Mesh(loopGeometry, ribbonMaterial))
    rightLoop.position.set(0.15, 1.12, 0.03)
    rightLoop.rotation.z = Math.PI - 0.55
    rightLoop.rotation.x = -0.12
    const knot = addMesh(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), ribbonMaterial))
    knot.position.set(0, 1.08, 0.12)
    scene.add(gift)

    const accentColors = [0xf4bd58, 0xffffff, 0x7fcfae, 0xf59a9d]
    for (let index = 0; index < 15; index += 1) {
      const ornament = new THREE.Mesh(
        new THREE.SphereGeometry(index % 4 === 0 ? 0.055 : 0.032, 10, 8),
        new THREE.MeshStandardMaterial({ color: accentColors[index % accentColors.length], roughness: 0.3, metalness: 0.15 }),
      )
      const angle = (index / 15) * Math.PI * 2
      const radius = 2.05 + (index % 3) * 0.12
      ornament.position.set(Math.cos(angle) * radius, Math.sin(angle) * 1.7, (index % 4) * 0.12 - 0.15)
      ornaments.push(ornament)
      addMesh(ornament, scene)
    }

    const cleanupScene = () => {
      meshes.forEach((mesh) => {
        mesh.geometry.dispose()
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        materials.forEach((material) => material.dispose())
      })
      scene.traverse((object) => {
        if (object instanceof THREE.Light) object.dispose?.()
      })
    }

    const run = async () => {
      const nextRenderer = new WebGPURenderer({ alpha: true, antialias: true })
      await nextRenderer.init()
      if (disposed) {
        nextRenderer.dispose()
        return
      }
      renderer = nextRenderer
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      renderer.setSize(container.clientWidth, container.clientHeight)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.className = 'gift-canvas'
      container.dataset.ready = 'true'
      container.appendChild(renderer.domElement)

      resizeObserver = new ResizeObserver(() => {
        if (!renderer) return
        const { clientWidth, clientHeight } = container
        if (!clientWidth || !clientHeight) return
        camera.aspect = clientWidth / clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(clientWidth, clientHeight)
      })
      resizeObserver.observe(container)

      let frame = 0
      const draw = () => {
        if (!renderer || disposed) return
        if (!reducedMotion.matches && !compactViewport.matches) {
          const time = performance.now() * 0.0006
          gift.rotation.y = Math.sin(time) * 0.13
          gift.rotation.x = Math.sin(time * 0.7) * 0.035
          gift.position.y = Math.sin(time * 1.4) * 0.065
          ornaments.forEach((ornament, index) => {
            ornament.position.y += Math.sin(time * 2 + index) * 0.0007
            ornament.scale.setScalar(0.88 + (Math.sin(time * 2.3 + index * 2) + 1) * 0.1)
          })
        }
        renderer.render(scene, camera)
        frame += 1
        if ((!reducedMotion.matches && !compactViewport.matches) || frame < 2) animationId = window.requestAnimationFrame(draw)
      }
      draw()
    }

    run().catch(() => {
      container.dataset.ready = 'false'
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(animationId)
      resizeObserver?.disconnect()
      renderer?.dispose()
      container.querySelector('.gift-canvas')?.remove()
      container.dataset.ready = 'false'
      cleanupScene()
    }
  }, [])

  return <div className="gift-scene" ref={mountRef} aria-hidden="true"><div className="gift-fallback"><span className="fallback-sparkle fallback-sparkle-one">✧</span><span className="fallback-sparkle fallback-sparkle-two">✦</span><div className="fallback-gift"><span className="fallback-bow" /><span className="fallback-ribbon" /></div><span className="fallback-sparkle fallback-sparkle-three">✧</span></div></div>
}
