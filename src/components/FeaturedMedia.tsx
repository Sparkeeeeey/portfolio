import { useEffect, useRef } from 'react'
import { asset } from '../asset'
import type { Media } from '../data'

/** Picture or silent looping video in the featured tile. */
export default function FeaturedMedia({ media }: { media: Media }) {
  const video = useRef<HTMLVideoElement>(null)

  // Play while on screen, pause while off screen. React doesn't write the `muted` attribute, and iOS only
  // autoplays muted video, so it is set on the element too.
  useEffect(() => {
    const el = video.current
    if (!el) return
    el.muted = true
    el.defaultMuted = true
    let visible = true
    const play = () => {
      if (visible && document.visibilityState === 'visible') el.play().catch(() => {}) // blocked (e.g. low power mode): the poster stays
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) play()
      else el.pause()
    })
    io.observe(el)
    document.addEventListener('visibilitychange', play)
    play()
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', play)
    }
  }, [])

  if (!media.video)
    return (
      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-[12px]">
        <img
          src={asset(media.src)}
          alt={media.alt}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
      </div>
    )

  // The video always fills the height, centered: narrow tiles trim its empty sides, and wide ones continue its
  // background gradient (same colors as in the video). Its side edges fade out so no seam shows.
  const fade = 'linear-gradient(to right, transparent, black 3%, black 97%, transparent)'
  return (
    <div className="relative aspect-[4/5] max-h-[34rem] w-full overflow-hidden rounded-[12px] lg:aspect-auto lg:max-h-none lg:min-h-[260px] lg:flex-1">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#f7f5f0,#dfdcd3)] transition-transform duration-700 group-hover:scale-[1.03]">
        <video
          ref={video}
          src={asset(media.src)}
          poster={media.poster && asset(media.poster)}
          aria-label={media.alt}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          className="pointer-events-none absolute left-1/2 top-0 aspect-[1000/1360] h-full w-auto max-w-none -translate-x-1/2"
          style={{ maskImage: fade, WebkitMaskImage: fade }}
        />
      </div>
    </div>
  )
}
