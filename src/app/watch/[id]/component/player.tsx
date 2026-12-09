'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { upNext } from '@/common/util'
import type { Video } from '@/common/youtube'
import { MOON, SUN } from '@/component/element/icon'
import { flipTheme, themeColor } from '@/component/element/theme-button'
import { Avatar } from '@/component/element/video-card'

/* eslint-disable @typescript-eslint/no-explicit-any -- the IFrame API ships no types */
declare global {
  interface Window {
    YT?: any
    onYouTubeIframeAPIReady?: () => void
  }
}

const loadApi = () =>
  new Promise<any>(resolve => {
    if (window.YT?.Player) return resolve(window.YT)
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => (prev?.(), resolve(window.YT))
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      document.head.append(s)
    }
  })

const WATCHED = 'asa:watched'
const AUTOPLAY = 'asa:autoplay'
const THEATER = 'asa:theater'
const readWatched = () => new Set<string>(JSON.parse(localStorage.getItem(WATCHED) ?? '[]'))
const markWatched = (id: string) => {
  const ids = [...readWatched()].filter(x => x !== id)
  localStorage.setItem(WATCHED, JSON.stringify([...ids, id].slice(-2000)))
}

/** Turn YouTube's captions on or off. The captions API is undocumented but stable: load the module, then pick the first track if none is set. */
const applyCaptions = (p: any, on: boolean) => {
  if (!p?.loadModule) return
  if (!on) return p.unloadModule('captions')
  p.loadModule('captions')
  setTimeout(() => {
    const list = p.getOption?.('captions', 'tracklist') ?? []
    const track = p.getOption?.('captions', 'track')
    if (list.length && !track?.languageCode) p.setOption('captions', 'track', list[0])
  }, 800)
}

const clock = (s: number) => {
  s = Math.floor(s)
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

const Icon = ({ d, size = 24, flip }: { d: string; size?: number; flip?: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    aria-hidden
    style={flip ? { transform: 'scaleX(-1)' } : undefined}
  >
    <path d={d} fillRule="evenodd" />
  </svg>
)
const PLAY = 'M8 5v14l11-7z'
const PAUSE = 'M6 19h4V5H6v14zm8-14v14h4V5h-4z'
const PREV = 'M6 6h2v12H6zm3.5 6 8.5 6V6z'
const NEXT = 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z'
const REWIND = 'M11 18V6l-8.5 6 8.5 6zm.5-6 8.5 6V6l-8.5 6z'
const FORWARD = 'M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z'
const CC = // subtitles off: outline
  'M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H5V6h14v12zM7 15h3c.55 0 1-.45 1-1v-1H9.5v.5h-2v-3h2v.5H11v-1c0-.55-.45-1-1-1H7c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1zm7 0h3c.55 0 1-.45 1-1v-1h-1.5v.5h-2v-3h2v.5H18v-1c0-.55-.45-1-1-1h-3c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1z'
const CC_ON = // subtitles on: filled, like YouTube
  'M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z'
const GEAR =
  'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z'
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]
const FULL = 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z'
const CLOSE = 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'
const VOLUME_UP =
  'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z'
const VOLUME_OFF =
  'M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z'
const SPEED_ICON =
  'M20.38 8.57l-1.23 1.85a8 8 0 0 1-.22 7.58H5.07A8 8 0 0 1 15.58 6.85l1.85-1.23A10 10 0 0 0 3.35 19a2 2 0 0 0 1.72 1h13.85a2 2 0 0 0 1.74-1 10 10 0 0 0-.27-10.44zm-9.79 6.84a2 2 0 0 0 2.83 0l5.66-8.49-8.49 5.66a2 2 0 0 0 0 2.83z'
const QUALITY_ICON =
  'M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 14H5V6h14v12zM7.5 15H9v-2h2v2h1.5V9H11v2.5H9V9H7.5v6zm6.5 0h3a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1h-3v6zm1.5-1.5v-3h1.5v3h-1.5z'
const LEFT_ARROW = 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z'
// YouTube's own overlay inside the video (title, logo, "More videos") fades after about 6 s: hide ours with it.
const HIDE_MS = 6000
const BACK_ARROW = 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z'
const QUALITY_LABEL: Record<string, string> = {
  tiny: '144p',
  small: '240p',
  medium: '360p',
  large: '480p',
  hd720: '720p',
  hd1080: '1080p',
  hd1440: '1440p',
  hd2160: '2160p',
  highres: '4K+'
}
const THEATER_ICON = 'M2 6h20v12H2V6zm2 2v8h16V8H4z' // wide box: video takes the whole width
const DEFAULT_ICON = 'M2 6h20v12H2V6zm2 2v8h10V8H4zm12 0v8h4V8h-4z' // box with a side column: video plus Up Next beside it
const EXIT_FULL = 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z'

export default function Player({
  startId,
  sequence,
  avatars,
  lists
}: {
  startId: string
  sequence: Video[]
  avatars: Record<string, string>
  lists: { id: string; title: string; ids: string[] }[] // channels and playlists with their video ids, for the drawer filter
}) {
  const router = useRouter()
  // Phone upright has no navbar on this page: this goes back to where the video was opened from, or home.
  const leave = () => (window.history.length > 1 ? router.back() : router.push('/'))
  const box = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const player = useRef<any>(null)
  const currentRef = useRef(startId)
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [current, setCurrent] = useState(startId)
  const [watched, setWatched] = useState<Set<string>>(new Set())
  const [playing, setPlaying] = useState(false)
  const [buffering, setBuffering] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [scrub, setScrub] = useState<number | null>(null) // seconds while dragging the bar
  const [shown, setShown] = useState(true)
  const [theater, setTheater] = useState(false) // desktop: wide video with Up Next below, like YouTube's theater mode
  const [drawer, setDrawer] = useState(false)
  const [only, setOnly] = useState<string[]>([]) // drawer channel filter; empty = all
  const [isFull, setIsFull] = useState(false)
  const [canFull, setCanFull] = useState(false)
  // "Fill": the player covers the whole screen without the Fullscreen API (iPhone has none for web pages).
  // On by itself when a phone turns sideways; the full-screen button toggles it.
  const [fill, setFill] = useState(false)
  const [upright, setUpright] = useState(true)
  // Full screen asked for while the phone is upright: web pages can't rotate an iPhone, so the player turns itself
  // 90° to look sideways (also works with rotation lock on). Turning the phone for real switches to plain fill.
  const turned = fill && upright
  // Browsers paint the strip beside the Dynamic Island with the theme colour: black while the video fills the screen.
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', fill ? '#000000' : themeColor())
    return () => meta?.setAttribute('content', themeColor())
  }, [fill])
  // Sideways: stop the page reaching under the Dynamic Island. iOS then keeps an equal strip on both sides of the
  // screen, and YouTube's player inside the frame no longer squeezes its picture away from the island.
  const sidewaysFill = fill && !turned
  useEffect(() => {
    const vp = document.querySelector('meta[name="viewport"]')
    const cover = vp?.getAttribute('content') ?? ''
    if (!vp || !sidewaysFill) return
    vp.setAttribute('content', cover.replace(/,\s*viewport-fit=cover/, ''))
    return () => vp.setAttribute('content', cover)
  }, [sidewaysFill])
  // Page-wide styles for the watch page (no navbar on upright phones, black page while filling the screen).
  // Classes on <html>, not CSS :has(.asa-player): after Back, Next keeps this page in the DOM, hidden, so :has would
  // still match on Home. Effects are cleaned up when the page is hidden, so these go away with it.
  useEffect(() => {
    document.documentElement.classList.add('asa-watching')
    return () => document.documentElement.classList.remove('asa-watching')
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('asa-filled', fill)
    return () => document.documentElement.classList.remove('asa-filled')
  }, [fill])
  const [unturn, setUnturn] = useState(false) // leaving the turned view: spin back (globals.css)
  const full = isFull || fill
  const [error, setError] = useState('')
  const failures = useRef(0)
  const [trail, setTrail] = useState<string[]>([]) // videos played before this one, for the previous button
  const [cc, setCc] = useState(false)
  const [auto, setAuto] = useState(false) // autoplay the next video when one ends; off by default
  const autoRef = useRef(false)
  const [rate, setRate] = useState(1)
  const [volume, setVolume] = useState(100) // desktop sound control; YouTube keeps it across videos
  const [muted, setMuted] = useState(false)
  const [remain, setRemain] = useState(false) // time: "0:12 / 2:13" or time left "-2:01 / 2:13", like YouTube
  const [menu, setMenu] = useState<false | 'main' | 'speed'>(false) // settings card: the list, or the speed choices
  const [quality, setQuality] = useState('') // what YouTube is streaming, e.g. "hd720" (read only: the embed can't change it)
  const ccHold = useRef(0) // ticks (250 ms) to leave CC alone after a click, so the sync below doesn't fight it
  const [fx, setFx] = useState<{ side: -1 | 1; secs: number } | null>(null) // double-tap seek ripple
  const ccRef = useRef(false)
  const ccFor = useRef('') // video the caption setting was last applied to
  const rateRef = useRef(1)
  const lastTap = useRef(0)
  const seekUntil = useRef(0)
  const fxTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    let alive = true
    const advance = (p: any, finished: boolean) => {
      if (!alive) return // left the player while a skip was pending
      if (finished) markWatched(currentRef.current)
      const seen = readWatched()
      setWatched(seen)
      const [next] = upNext(sequence, currentRef.current, seen, 1)
      if (!next) return
      const from = currentRef.current // read now: the updater below runs after currentRef moves on
      setTrail(t => [...t, from])
      currentRef.current = next.id
      setCurrent(next.id)
      setTime(0)
      setError('')
      history.replaceState(null, '', `/watch/${next.id}`)
      p.loadVideoById(next.id)
    }
    loadApi().then(YT => {
      if (!alive || !host.current) return
      setWatched(readWatched())
      setCanFull(!!document.fullscreenEnabled)
      autoRef.current = localStorage.getItem(AUTOPLAY) === '1'
      setAuto(autoRef.current)
      setTheater(localStorage.getItem(THEATER) === '1')
      player.current = new YT.Player(host.current, {
        videoId: startId,
        width: '100%',
        height: '100%',
        // controls=0: no YouTube controls; rel=0, fs=0, disablekb=1, iv_load_policy=3: no related, fullscreen, keyboard, annotations.
        playerVars: {
          controls: 0,
          rel: 0,
          fs: 0,
          disablekb: 1,
          iv_load_policy: 3,
          playsinline: 1,
          autoplay: 1,
          modestbranding: 1,
          cc_load_policy: 0
        },
        events: {
          // iPhone (and some Android browsers) only start a video with sound right after a tap. If it hasn't
          // started a moment after loading, start it muted, like YouTube, and offer "Tap to unmute".
          onReady: (e: { target: any }) => {
            setTimeout(() => {
              const state = e.target.getPlayerState?.()
              if (!alive || (state !== -1 && state !== YT.PlayerState.CUED)) return
              e.target.mute()
              e.target.playVideo()
              setMuted(true)
            }, 1200)
          },
          onStateChange: (e: { data: number; target: any }) => {
            setPlaying(e.data === YT.PlayerState.PLAYING)
            setBuffering(e.data === YT.PlayerState.BUFFERING)
            if (e.data === YT.PlayerState.PLAYING) {
              failures.current = 0
              setError('')
              setMuted(!!e.target.isMuted?.()) // the browser may start a video muted
              setVolume(e.target.getVolume?.() ?? 100)
              // Speed carries over to every video, like YouTube. Captions start off on every video.
              if (e.target.getPlaybackRate?.() !== rateRef.current) e.target.setPlaybackRate?.(rateRef.current)
              if (ccFor.current !== currentRef.current) {
                ccFor.current = currentRef.current
                ccRef.current = false
                setCc(false)
                applyCaptions(e.target, false)
              }
            }
            // Video ended: with autoplay on, move to the next allowlisted video before YouTube's end screen can be used.
            if (e.data === YT.PlayerState.ENDED) {
              if (autoRef.current) advance(e.target, true)
              else {
                // Autoplay off: stop here; the play button replays it.
                markWatched(currentRef.current)
                setWatched(readWatched())
              }
            }
          },
          // YouTube refused the video (deleted, private, embedding disabled): say so, then skip it.
          onError: (e: { target: any }) => {
            failures.current += 1
            if (failures.current >= sequence.length) return setError('No videos can be played right now.')
            setError('This video can’t be played. Moving to the next one…')
            setTimeout(() => advance(e.target, false), 2500)
          }
        }
      })
    })
    const tick = setInterval(() => {
      const p = player.current
      if (!p?.getCurrentTime) return
      setTime(p.getCurrentTime())
      setDuration(p.getDuration())
      setQuality(p.getPlaybackQuality?.() ?? '')
      // CC off means off: some videos (or the viewer's YouTube settings) switch captions on by themselves, so switch them back.
      if (ccHold.current > 0) ccHold.current--
      else if (!ccRef.current && p.getOption?.('captions', 'track')?.languageCode) {
        p.unloadModule?.('captions')
        ccHold.current = 6 // give it a moment before checking again
      }
    }, 250)
    // Leaving full screen (button, Esc, or turning the phone upright): back to the top, video in view.
    const toTop = () => window.scrollTo({ top: 0 })
    const onFull = () => {
      setIsFull(!!document.fullscreenElement)
      if (!document.fullscreenElement) toTop()
    }
    document.addEventListener('fullscreenchange', onFull)
    const sideways = matchMedia('(orientation: landscape) and (max-height: 500px)')
    const onTurn = () => {
      setFill(sideways.matches)
      setUpright(!sideways.matches)
    }
    onTurn()
    sideways.addEventListener('change', onTurn)
    const onUpright = () => !sideways.matches && toTop()
    sideways.addEventListener('change', onUpright)
    addEventListener('resize', onTurn)
    return () => {
      alive = false
      clearInterval(tick)
      clearTimeout(hideTimer.current)
      document.removeEventListener('fullscreenchange', onFull)
      sideways.removeEventListener('change', onTurn)
      sideways.removeEventListener('change', onUpright)
      removeEventListener('resize', onTurn)
      player.current?.destroy?.()
    }
  }, [startId, sequence])

  // Controls fade out 3 s after the last touch while playing, like YouTube.
  const poke = () => {
    setShown(true)
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setShown(false), HIDE_MS)
  }
  const visible = shown || !playing || !!error || scrub !== null
  // Once a video starts (from home, Up Next, autoplay), the controls fade out 3 s later on their own.
  // Only the first start of each video counts: YouTube pauses to load right after starting, and that
  // mustn't restart the countdown (it made the first fade take ~6 s instead of 3).
  const autoHidFor = useRef('')
  useEffect(() => {
    if (!playing || autoHidFor.current === current) return
    autoHidFor.current = current
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setShown(false), HIDE_MS)
  }, [playing, current])
  const toggleMute = () => {
    const p = player.current
    if (muted || volume === 0) {
      p?.unMute?.()
      if (volume === 0) {
        p?.setVolume?.(50)
        setVolume(50)
      }
      setMuted(false)
    } else {
      p?.mute?.()
      setMuted(true)
    }
  }
  const changeVolume = (v: number) => {
    const p = player.current
    p?.setVolume?.(v)
    if (v > 0) p?.unMute?.()
    setVolume(v)
    setMuted(v === 0)
  }
  const toggleTheater = () =>
    setTheater(t => {
      localStorage.setItem(THEATER, t ? '0' : '1')
      return !t
    })

  const toggle = () => {
    const p = player.current
    if (!p?.getPlayerState) return
    if (playing) p.pauseVideo()
    else p.playVideo()
    poke()
  }
  const seekTo = (s: number) => {
    const t = Math.max(0, Math.min(s, duration || 0))
    setTime(t)
    player.current?.seekTo?.(t, true)
  }
  const skip = (d: number) => {
    seekTo(time + d)
    poke()
  }
  // Switch to another allowlisted video in place (More Videos, next, previous).
  const go = (id: string, remember = true) => {
    const from = currentRef.current // read now: the updater below runs after currentRef moves on
    if (remember) setTrail(t => [...t, from])
    setDrawer(false)
    setMenu(false)
    currentRef.current = id
    setCurrent(id)
    setTime(0)
    setError('')
    history.replaceState(null, '', `/watch/${id}`)
    player.current?.loadVideoById?.(id)
  }

  const pick = (id: string) => go(id)
  const goNext = () => {
    if (next[0]) go(next[0].id)
    poke()
  }
  const goPrev = () => {
    const id = trail.at(-1)
    if (!id) return
    setTrail(t => t.slice(0, -1))
    go(id, false)
    poke()
  }

  const toggleCc = () => {
    const on = !cc
    setCc(on)
    ccRef.current = on
    ccHold.current = 6
    ccFor.current = currentRef.current
    applyCaptions(player.current, on)
    poke()
  }
  const toggleAuto = () => {
    autoRef.current = !auto
    setAuto(autoRef.current)
    localStorage.setItem(AUTOPLAY, autoRef.current ? '1' : '0')
    poke()
  }
  const chooseRate = (r: number) => {
    setRate(r)
    rateRef.current = r
    player.current?.setPlaybackRate?.(r)
    setMenu('main')
    poke()
  }

  // Tap: show/hide controls. Double tap (and further quick taps) on the left or right half: back or forward 10 s, like YouTube.
  const tap = (e: { clientX: number; timeStamp: number }) => {
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) return (toggle(), poke()) // mouse: click plays/pauses, like YouTube
    const now = e.timeStamp
    const r = box.current!.getBoundingClientRect()
    const side: -1 | 1 = e.clientX - r.left < r.width / 2 ? -1 : 1
    if (now < seekUntil.current || now - lastTap.current < 300) {
      lastTap.current = 0
      seekUntil.current = now + 700
      seekTo((player.current?.getCurrentTime?.() ?? time) + side * 10)
      setShown(false)
      setFx(f => (f && f.side === side ? { side, secs: f.secs + 10 } : { side, secs: 10 }))
      clearTimeout(fxTimer.current)
      fxTimer.current = setTimeout(() => setFx(null), 700)
      return
    }
    lastTap.current = now
    if (visible && playing) setShown(false)
    else poke()
  }

  const fullscreen = () => {
    if (document.fullscreenElement)
      document
        .exitFullscreen()
        .then(() => (screen.orientation as { unlock?: () => void }).unlock?.()) // Android: follow the phone again
        .catch(() => {})
    else if (fill) {
      setFill(false) // back to the normal page
      window.scrollTo({ top: 0 })
      if (turned) {
        setUnturn(true)
        setTimeout(() => setUnturn(false), 350)
      }
    } else if (canFull)
      box.current?.requestFullscreen().then(
        // Android: turn the picture sideways too
        () => (screen.orientation as { lock?: (o: string) => Promise<void> }).lock?.('landscape').catch(() => {}),
        () => setFill(true) // refused: cover the screen instead
      )
    else setFill(true)
    poke()
  }

  const at = (e: PointerEvent) => {
    const r = bar.current!.getBoundingClientRect()
    // Turned player: the bar runs down the screen.
    const f = turned ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width
    return Math.max(0, Math.min(1, f)) * (duration || 0)
  }
  const shownTime = scrub ?? time
  const pct = duration ? (shownTime / duration) * 100 : 0

  const video = sequence.find(v => v.id === current)!
  // Videos change in place (Up Next, autoplay, More Videos) without a page load: keep the tab title in step.
  useEffect(() => {
    document.title = `${video.title} · Asa YouTube`
  }, [video.title])

  const next = upNext(sequence, current, watched, 12)
  // Drawer: up to 30 unwatched-first videos, optionally limited to the picked channels.
  const chips = lists
  const picked = new Set(lists.filter(l => only.includes(l.id)).flatMap(l => l.ids))
  const drawerVideos = upNext(only.length ? sequence.filter(v => picked.has(v.id)) : sequence, current, watched, 30)
  const toggleOnly = (id: string) => setOnly(o => (o.includes(id) ? o.filter(x => x !== id) : [...o, id]))
  const chip = (on: boolean) =>
    `h-9 shrink-0 truncate rounded-lg px-3 text-sm font-medium max-w-56 ${on ? 'bg-white text-neutral-900' : 'bg-white/15 active:bg-white/25'}`
  const more = !error && next.length > 0 // our own "more videos", shown with the controls

  // Shared by the phone layout (top-right / bottom corners) and the desktop bottom bar.
  // Autoplay switch, YouTube style: a track with a play/pause knob.
  const autoBtn = (
    <button
      role="switch"
      aria-checked={auto}
      aria-label="Autoplay"
      onClick={toggleAuto}
      className="grid h-11 w-14 place-items-center rounded-full desktop:size-9 hover:bg-white/10 active:bg-white/20"
    >
      <span
        className={`relative h-3.5 w-9 rounded-full desktop:h-3 desktop:w-7 ${auto ? 'bg-white/70' : 'bg-white/30'}`}
      >
        <span
          className={`absolute top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full transition-[left] duration-150 desktop:size-4 ${auto ? 'left-4 desktop:left-3 bg-white text-neutral-900' : 'left-0 bg-neutral-300 text-neutral-700'}`}
        >
          <Icon d={auto ? PLAY : PAUSE} size={12} />
        </span>
      </span>
    </button>
  )
  const ccBtn = (
    <button
      onClick={toggleCc}
      aria-pressed={cc}
      aria-label="Subtitles"
      className="relative grid size-11 place-items-center rounded-full desktop:size-9 hover:bg-white/10 active:bg-white/20"
    >
      <Icon d={cc ? CC_ON : CC} />
    </button>
  )
  const gearBtn = (
    <button
      onClick={() => (setMenu('main'), poke())}
      aria-label="Settings"
      className="grid size-11 place-items-center rounded-full desktop:size-9 hover:bg-white/10 active:bg-white/20"
    >
      <Icon d={GEAR} />
    </button>
  )
  const theaterBtn = !full && (
    <button
      onClick={toggleTheater}
      aria-label={theater ? 'Default view' : 'Theater mode'}
      title={theater ? 'Default view' : 'Theater mode'}
      className="hidden size-9 place-items-center rounded-full hover:bg-white/10 lg:grid"
    >
      <Icon d={theater ? DEFAULT_ICON : THEATER_ICON} />
    </button>
  )
  // "More Videos" opens the drawer of other allowlisted videos; shown whenever the controls are.
  const moreBtn = more && (
    <button
      onClick={() => setDrawer(true)}
      className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-black/60 py-1.5 pr-1.5 pl-4 phone-portrait:hidden phone-landscape:-translate-y-2 text-sm font-medium hover:bg-black/70 active:bg-black/80 desktop:bg-black/30 desktop:backdrop-blur-sm desktop:hover:bg-black/40"
    >
      More Videos
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        referrerPolicy="no-referrer"
        src={next[0].thumb}
        alt=""
        width={56}
        height={32}
        className="h-8 w-14 rounded-full object-cover"
      />
    </button>
  )
  const fullBtn = (
    <button
      onClick={fullscreen}
      aria-label={full ? 'Exit full screen' : 'Full screen'}
      className="grid size-11 place-items-center rounded-full desktop:size-9 hover:bg-white/10 active:bg-white/20"
    >
      <Icon d={full ? EXIT_FULL : FULL} />
    </button>
  )

  return (
    // Phones and tablets: video, details, Up Next stacked. Desktop (lg), like YouTube:
    // default view = video with details below and Up Next in a right column; theater = full-width video, both below it.
    // Like YouTube, YouTube's rule: the video fills the width beside Up Next but is never taller than the screen minus 216px (header, margins, title); edges stay 16px and Up Next takes any space left over.
    <main
      className={`mx-auto w-full max-w-5xl lg:grid lg:max-w-none lg:grid-cols-[1rem_minmax(0,calc((100dvh-216px)*16/9))_1rem_minmax(400px,1fr)_1rem] ${theater ? 'lg:grid-rows-[auto_auto_1fr]' : 'lg:grid-rows-[auto_1fr]'}`}
    >
      <div
        ref={box}
        className={`asa-player ${fill ? 'asa-fill' : ''} ${turned ? 'asa-turn' : ''} ${unturn ? 'asa-unturn z-50' : ''} relative aspect-video max-h-[calc(100dvh-3rem)] sm:max-h-[calc(100dvh-3.5rem)] w-full touch-manipulation select-none overflow-hidden bg-black phone-portrait:overflow-visible [&_iframe]:size-full ${
          theater
            ? 'lg:col-span-full lg:row-start-1 lg:aspect-auto lg:h-[min(56.25vw,calc(100dvh-10rem))]'
            : 'lg:col-start-2 lg:row-start-1 lg:mt-4 lg:rounded-xl'
        }`}
      >
        <div className="asa-video absolute inset-0">
          <div ref={host} />
        </div>

        {/* Lock layer: every tap on the video lands here and never reaches YouTube. */}
        <div className="absolute inset-0" onClick={tap} onMouseMove={poke} />

        {fx && (
          <div
            aria-live="polite"
            className={`pointer-events-none absolute inset-y-0 flex w-2/5 flex-col items-center justify-center gap-1 bg-white/15 text-white ${fx.side < 0 ? 'left-0 rounded-r-[50%]' : 'right-0 rounded-l-[50%]'}`}
          >
            <Icon d={fx.side < 0 ? REWIND : FORWARD} size={28} />
            <span className="text-xs font-medium">{fx.secs} seconds</span>
          </div>
        )}

        {error ? (
          <p
            role="alert"
            className="pointer-events-none absolute inset-0 m-auto h-fit w-fit max-w-[80%] rounded-lg bg-black/80 px-4 py-3 text-center text-sm text-white"
          >
            {error}
          </p>
        ) : (
          buffering &&
          !visible && (
            <span
              aria-label="Loading"
              className="pointer-events-none absolute inset-0 m-auto size-12 animate-spin rounded-full border-4 border-white/30 border-t-white"
            />
          )
        )}

        <div
          className={`pointer-events-none absolute inset-0 bg-black/40 desktop:bg-transparent desktop:bg-linear-to-t desktop:from-black/40 desktop:to-transparent desktop:to-20% transition-opacity duration-200 ${visible && !error ? 'opacity-100' : 'opacity-0'}`}
        />

        {/* Behind the title (phone landscape, full screen): a dark band that also hides YouTube's own title bar. */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-black/90 via-black/60 to-transparent transition-opacity duration-200 ${full ? 'block' : 'hidden'} ${visible && !error ? 'opacity-100' : 'opacity-0'}`}
        />

        {/* Controls live inside the safe area, so a curved or notched screen never cuts them off in landscape. */}
        <div className="asa-safe">
          {/* Started muted (see onReady): one tap brings the sound back. Shown even while the other controls are hidden. */}
          {muted && !error && (
            <button
              onClick={() => {
                player.current?.unMute?.()
                if (volume === 0) player.current?.setVolume?.(50)
                setMuted(false)
              }}
              className="absolute top-2 left-2 flex h-9 items-center gap-2 rounded-full bg-black/60 pr-4 pl-3 text-sm font-medium text-white active:bg-black/80 phone-landscape:top-12 phone-portrait:standalone:left-14 desktop:hidden"
            >
              <Icon d={VOLUME_OFF} size={20} /> Tap to Unmute
            </button>
          )}
          {/* Always rendered so the buttons fade with the dim layer; hidden = see-through and untouchable (inert). */}
          <div
            inert={!(visible && !error)}
            className={`asa-controls absolute inset-0 transition-opacity duration-200 ${visible && !error ? 'opacity-100' : 'opacity-0'}`}
          >
            <div className="absolute inset-x-0 inset-y-0 mx-auto my-auto flex h-fit w-fit items-center gap-10 desktop:hidden">
              <button
                onClick={goPrev}
                disabled={!trail.length}
                aria-label="Previous video"
                className="grid size-14 place-items-center rounded-full text-white active:bg-white/20 disabled:opacity-40"
              >
                <Icon d={PREV} size={36} />
              </button>
              <button
                onClick={toggle}
                aria-label={playing ? 'Pause' : 'Play'}
                className="grid size-16 place-items-center rounded-full bg-black/40 text-white active:bg-black/60"
              >
                {buffering ? (
                  <span
                    className="size-10 animate-spin rounded-full border-4 border-white/30 border-t-white"
                    aria-hidden
                  />
                ) : (
                  <Icon d={playing ? PAUSE : PLAY} size={40} />
                )}
              </button>
              <button
                onClick={goNext}
                disabled={!next.length}
                aria-label="Next video"
                className="grid size-14 place-items-center rounded-full text-white active:bg-white/20 disabled:opacity-40"
              >
                <Icon d={NEXT} size={36} />
              </button>
            </div>

            {/* Back (phone upright from the Home Screen, where the navbar is hidden). */}
            <button
              onClick={leave}
              aria-label="Back"
              className={`absolute top-1 left-1 hidden size-11 place-items-center rounded-full text-white active:bg-white/20 ${turned ? '' : 'phone-portrait:standalone:grid'}`}
            >
              <Icon d={LEFT_ARROW} />
            </button>
            {/* Title over the video when the page title below can't be seen: phone landscape and full screen, like YouTube. */}
            <p
              className={`absolute top-3 right-44 left-3 truncate text-base font-medium text-white drop-shadow desktop:right-3 ${full ? 'block' : 'hidden'}`}
            >
              {video.title}
            </p>
            <div className="absolute top-1 right-1 flex text-white desktop:hidden">
              {autoBtn}
              {ccBtn}
              {gearBtn}
            </div>

            <div className="absolute inset-x-0 bottom-3 flex items-center justify-between gap-2 px-3 text-white desktop:hidden">
              <button
                onClick={() => (setRemain(r => !r), poke())}
                aria-label={remain ? 'Show elapsed time' : 'Show time left'}
                className="-ml-2 min-h-11 rounded-full px-2 text-xs font-medium tabular-nums active:bg-white/20"
              >
                {remain ? `-${clock(Math.max(0, duration - shownTime))}` : clock(shownTime)}{' '}
                <span className="text-white/70">/ {clock(duration)}</span>
              </button>
              {moreBtn}
              {fullBtn}
            </div>

            {/* Desktop: YouTube's bottom bar, controls grouped in dark rounded badges. */}
            <div className="absolute inset-x-0 bottom-2 hidden items-center gap-2 px-3 text-white desktop:flex">
              <span className="flex h-11 items-center rounded-full bg-black/30 px-1 backdrop-blur-sm">
                <button
                  onClick={toggle}
                  aria-label={playing ? 'Pause' : 'Play'}
                  className="grid size-9 place-items-center rounded-full hover:bg-white/10"
                >
                  <Icon d={playing ? PAUSE : PLAY} size={28} />
                </button>
              </span>
              {/* Sound: click mutes, the slider opens on hover. */}
              <span className="group/vol flex h-11 items-center rounded-full bg-black/30 px-1 backdrop-blur-sm">
                <button
                  onClick={toggleMute}
                  aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
                  className="grid size-9 place-items-center rounded-full hover:bg-white/10"
                >
                  <Icon d={muted || volume === 0 ? VOLUME_OFF : VOLUME_UP} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={muted ? 0 : volume}
                  onChange={e => changeVolume(Number(e.target.value))}
                  aria-label="Volume"
                  className="w-0 accent-white opacity-0 transition-[width,opacity,margin] duration-200 group-focus-within/vol:mr-4 group-focus-within/vol:w-16 group-focus-within/vol:opacity-100 group-hover/vol:mr-4 group-hover/vol:w-16 group-hover/vol:opacity-100"
                />
              </span>
              <button
                onClick={() => setRemain(r => !r)}
                aria-label={remain ? 'Show elapsed time' : 'Show time left'}
                className="flex h-11 items-center rounded-full bg-black/30 px-4 text-sm tabular-nums backdrop-blur-sm hover:bg-black/40"
              >
                {remain ? `-${clock(Math.max(0, duration - shownTime))}` : clock(shownTime)}{' '}
                <span className="ml-1 text-white/70">/ {clock(duration)}</span>
              </button>
              <span className="flex-1" />
              {moreBtn}
              <span className="flex h-11 items-center gap-1 rounded-full bg-black/30 px-1 backdrop-blur-sm">
                {autoBtn}
                {ccBtn}
                {gearBtn}
                {theaterBtn}
                {fullBtn}
              </span>
            </div>
          </div>

          {/* Seek bar along the bottom edge: thin red line while hidden (gone in phone landscape, like YouTube full screen), draggable with a dot while shown. */}
          <div
            ref={bar}
            role="slider"
            tabIndex={0}
            aria-label="Video position"
            aria-valuemin={0}
            aria-valuemax={Math.floor(duration)}
            aria-valuenow={Math.floor(shownTime)}
            aria-valuetext={`${clock(shownTime)} of ${clock(duration)}`}
            onKeyDown={e => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
              e.preventDefault()
              skip(e.key === 'ArrowLeft' ? -5 : 5)
            }}
            onPointerDown={e => {
              if (!visible) return poke()
              e.currentTarget.setPointerCapture(e.pointerId)
              setScrub(at(e))
            }}
            onPointerMove={e => scrub !== null && setScrub(at(e))}
            onPointerUp={e => {
              if (scrub === null) return
              seekTo(at(e))
              setScrub(null)
              poke()
            }}
            onPointerCancel={() => setScrub(null)}
            className={`absolute inset-x-0 bottom-0 flex items-end ${visible ? `h-7 pb-1.5 desktop:bottom-16 desktop:px-3 ${turned ? '' : 'phone-portrait:pb-0'}` : 'h-1 phone-landscape:hidden'}`}
          >
            <div className="relative h-[3px] w-full bg-white/30">
              <div className="h-full bg-[#ff0033]" style={{ width: `${pct}%` }} />
              {visible && (
                <div
                  className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff0033]"
                  style={{ left: `${pct}%` }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Settings card, like YouTube: subtitles, playback speed, quality. Tap outside to close. */}
        {menu && (
          <div
            className="absolute inset-0 grid place-items-center bg-black/50 p-3 phone-portrait:fixed phone-portrait:z-50 phone-portrait:place-items-end phone-portrait:p-0"
            onClick={() => setMenu(false)}
          >
            <div
              role="dialog"
              aria-label="Settings"
              onClick={e => e.stopPropagation()}
              className="max-h-full w-full max-w-[300px] overflow-y-auto rounded-2xl bg-neutral-900 p-2 text-white shadow-xl phone-portrait:max-w-none phone-portrait:animate-[asa-sheet-up_200ms_ease-out] phone-portrait:rounded-b-none phone-portrait:pb-[max(env(safe-area-inset-bottom),0.75rem)]" /* phone upright: a bottom sheet over the page, like the YouTube app */
            >
              <div className={`flex items-center justify-between ${menu === 'speed' ? 'pb-3' : 'pb-1'}`}>
                {menu === 'speed' ? (
                  <button
                    onClick={() => setMenu('main')}
                    className="flex h-11 items-center gap-1 rounded-full pr-3 pl-2 text-sm font-medium hover:bg-white/10 active:bg-white/20"
                  >
                    <Icon d={BACK_ARROW} size={20} /> Playback Speed
                  </button>
                ) : (
                  <h2 className="pl-4 text-base font-medium">Settings</h2>
                )}
                <button
                  onClick={() => setMenu(false)}
                  aria-label="Close"
                  className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10 active:bg-white/20"
                >
                  <Icon d={CLOSE} size={20} />
                </button>
              </div>
              {menu === 'speed' ? (
                <div className="grid grid-cols-3 gap-3 px-2 pb-2">
                  {SPEEDS.map(r => (
                    <button
                      key={r}
                      aria-pressed={rate === r}
                      onClick={() => chooseRate(r)}
                      className={`h-11 rounded-lg text-sm font-medium ${rate === r ? 'bg-white text-neutral-900' : 'bg-white/10 hover:bg-white/15 active:bg-white/20'}`}
                    >
                      {r === 1 ? 'Normal' : `${r}x`}
                    </button>
                  ))}
                </div>
              ) : (
                <ul className="space-y-1 text-sm">
                  {/* Upright phone from the Home Screen: no navbar on this page, so the light/dark switch lives here, like the YouTube app's settings. */}
                  <li className="hidden phone-portrait:standalone:block">
                    <button
                      onClick={flipTheme}
                      aria-label="Theme: tap to switch light or dark"
                      className="flex min-h-12 w-full items-center gap-4 rounded-lg px-4 py-2 hover:bg-white/10 active:bg-white/20"
                    >
                      {/* The current theme: sun for light, moon for dark. */}
                      <span className="dark:hidden">
                        <Icon d={SUN} size={20} />
                      </span>
                      <span className="hidden dark:block">
                        <Icon d={MOON} size={20} />
                      </span>
                      <span className="flex-1 text-left">Theme</span>
                      <span className="text-white/70">
                        <span className="dark:hidden">Light</span>
                        <span className="hidden dark:inline">Dark</span>
                      </span>
                    </button>
                  </li>
                  <li>
                    <button
                      role="switch"
                      aria-checked={cc}
                      onClick={toggleCc}
                      className="flex min-h-12 w-full items-center gap-4 rounded-lg px-4 py-2 hover:bg-white/10 active:bg-white/20"
                    >
                      <Icon d={cc ? CC_ON : CC} size={20} />
                      <span className="flex-1 text-left">Subtitles/CC</span>
                      <span className="text-white/70">{cc ? 'On' : 'Off'}</span>
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setMenu('speed')}
                      className="flex min-h-12 w-full items-center gap-4 rounded-lg px-4 py-2 hover:bg-white/10 active:bg-white/20"
                    >
                      <Icon d={SPEED_ICON} size={20} />
                      <span className="flex-1 text-left">Playback Speed</span>
                      <span className="text-white/70">{rate === 1 ? 'Normal' : `${rate}x`}</span>
                    </button>
                  </li>
                  <li className="flex min-h-12 items-center gap-4 px-4 py-2 text-white/70">
                    {/* ponytail: read only. YouTube's embed ignores quality requests (setPlaybackQuality is a no-op); it picks quality from player size and connection. */}
                    <Icon d={QUALITY_ICON} size={20} />
                    <span className="flex-1">
                      Quality
                      <span className="block text-xs text-white/50">Chosen by YouTube</span>
                    </span>
                    <span>Auto{QUALITY_LABEL[quality] ? ` (${QUALITY_LABEL[quality]})` : ''}</span>
                  </li>
                </ul>
              )}
            </div>
          </div>
        )}

        {/* "More Videos" drawer (phone in landscape only): slides up over the whole player; only allowlisted videos, played in place. */}
        <div
          role="dialog"
          aria-label="More videos"
          inert={!drawer}
          className={`asa-drawer absolute inset-0 flex flex-col justify-center bg-neutral-900/95 text-white transition-[translate,visibility] duration-300 ease-out ${drawer ? 'visible translate-y-0' : 'invisible translate-y-full'}`}
        >
          <div className="flex items-center justify-between pl-4">
            <h2 className="text-base font-medium">More Videos</h2>
            <button
              onClick={() => setDrawer(false)}
              aria-label="Close"
              className="grid size-11 shrink-0 place-items-center rounded-full active:bg-white/20"
            >
              <Icon d={CLOSE} />
            </button>
          </div>
          <div
            role="group"
            aria-label="Filter by channel"
            className="mt-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
          >
            <button aria-pressed={!only.length} onClick={() => setOnly([])} className={chip(!only.length)}>
              All
            </button>
            {chips.length > 1 &&
              chips.map(c => (
                <button
                  key={c.id}
                  aria-pressed={only.includes(c.id)}
                  onClick={() => toggleOnly(c.id)}
                  className={chip(only.includes(c.id))}
                >
                  {c.title}
                </button>
              ))}
          </div>
          <div className="flex min-h-0 items-start gap-3 overflow-x-auto px-4 pt-3 [scrollbar-width:none]">
            {drawerVideos.length === 0 && (
              <p className="mx-auto text-sm text-white/70">No other videos from these channels.</p>
            )}
            {drawerVideos.map(v => (
              // ~44% wide: two big thumbnails fit, a third peeks in to show the row scrolls.
              <button
                key={v.id}
                onClick={() => pick(v.id)}
                aria-label={v.title}
                className="w-[44%] max-w-96 shrink-0 text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  referrerPolicy="no-referrer"
                  src={v.thumb}
                  alt=""
                  width={320}
                  height={180}
                  loading="lazy"
                  className="aspect-video w-full rounded-xl bg-neutral-800 object-cover"
                />
                <span className="mt-2 line-clamp-2 text-sm leading-5">{v.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-3 pt-3 pb-4 lg:col-start-2 lg:row-start-2 lg:self-start lg:px-0">
        <h1 className="text-lg leading-6 font-semibold">{video.title}</h1>
        <div className="mt-3 flex items-center gap-3">
          <Avatar src={avatars[video.channelId]} name={video.channelTitle} />
          <span className="text-sm font-medium">{video.channelTitle}</span>
        </div>
      </div>

      {next.length > 0 && (
        <section
          aria-label="Up next"
          className={`border-t border-neutral-200 px-3 pt-3 lg:border-t-0 lg:px-0 ${theater ? 'lg:col-start-2 lg:col-end-5 lg:row-start-3 lg:pt-2' : 'lg:col-start-4 lg:row-span-2 lg:row-start-1 lg:pt-4'}`}
        >
          <h2 className="mb-3 text-sm font-medium text-neutral-600">
            Up Next {auto && <span className="font-normal">· plays automatically</span>}
          </h2>
          {/* 6 videos everywhere. Desktop default view: a column beside the video; theater: one full-width row of cards. */}
          <div className={theater ? 'lg:-mx-2 lg:grid lg:grid-cols-6 lg:gap-x-2' : ''}>
            {next.slice(0, 6).map(v => (
              // Tap to play it here, in place (it never leaves the allowed list).
              <button
                key={v.id}
                onClick={() => {
                  pick(v.id)
                  window.scrollTo({ top: 0, behavior: 'smooth' }) // phone: bring the player back into view
                }}
                className={`-mx-2 mb-1 flex w-[calc(100%+1rem)] gap-3 rounded-xl p-2 text-left hover:bg-neutral-100 active:bg-neutral-200 ${theater ? 'lg:mx-0 lg:w-full lg:flex-col lg:gap-2' : ''}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  referrerPolicy="no-referrer"
                  src={v.thumb}
                  alt=""
                  width={160}
                  height={90}
                  loading="lazy"
                  className={`aspect-video w-40 shrink-0 rounded-lg bg-neutral-200 object-cover ${theater ? 'lg:w-full lg:rounded-xl' : ''}`}
                />
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm leading-5 font-medium">{v.title}</p>
                  <p className="mt-1 text-xs text-neutral-600">{v.channelTitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
