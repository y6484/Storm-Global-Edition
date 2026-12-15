import { useEffect, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  ArrowLeft, Camera, ImagePlus, Video, BookOpen, FileText, Hash, X,
  Music2, Play, Pause, RotateCcw, Check, Sparkles, Mic2, Search, LogIn
} from 'lucide-react'
import { supabase } from './lib/supabase'

type CreateStudioProps = { onBack: () => void; onNotice: (message: string) => void }
type Mode = 'photo' | 'video' | 'manga'
type Destination = 'story' | 'post'
type MusicTrack = {
  id: string
  title: string
  artist: string
  audio_url: string
  license_name: string
  license_url: string
  attribution: string | null
}

export default function CreateStudio({ onBack, onNotice }: CreateStudioProps) {
  const [user, setUser] = useState<User | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [mode, setMode] = useState<Mode>('photo')
  const [stage, setStage] = useState<'camera' | 'edit' | 'details'>('camera')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('')
  const [destination, setDestination] = useState<Destination>('post')
  const [musicFile, setMusicFile] = useState<File | null>(null)
  const [musicUrl, setMusicUrl] = useState('')
  const [tracks, setTracks] = useState<MusicTrack[]>([])
  const [selectedTrack, setSelectedTrack] = useState<MusicTrack | null>(null)
  const [musicSearch, setMusicSearch] = useState('')
  const [showMusicLibrary, setShowMusicLibrary] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [cameraReady, setCameraReady] = useState(false)
  const [recording, setRecording] = useState(false)
  const [playingMusic, setPlayingMusic] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const cameraRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const galleryRef = useRef<HTMLInputElement>(null)
  const musicRef = useRef<HTMLInputElement>(null)
  const musicPlayerRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setUser(data.session?.user ?? null)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    supabase.from('music_tracks')
      .select('id,title,artist,audio_url,license_name,license_url,attribution')
      .eq('is_active', true)
      .order('title')
      .then(({ data, error }) => {
        if (error) console.warn('Storm music catalogue:', error.message)
        else setTracks((data ?? []) as MusicTrack[])
      })
  }, [])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    if (!musicFile) { setMusicUrl(''); return }
    const url = URL.createObjectURL(musicFile)
    setMusicUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [musicFile])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop())
  }, [])

  useEffect(() => {
    let cancelled = false
    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('La caméra en direct n’est pas disponible. Utilise Galerie pour choisir un média.')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: mode === 'video',
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
        })
        if (cancelled) { stream.getTracks().forEach(track => track.stop()); return }
        streamRef.current = stream
        if (cameraRef.current) {
          cameraRef.current.srcObject = stream
          await cameraRef.current.play().catch(() => undefined)
        }
        setCameraReady(true)
        setCameraError('')
      } catch {
        setCameraError('Autorise l’accès à la caméra dans les paramètres du téléphone, ou ouvre ta galerie.')
      }
    }
    if (user && stage === 'camera' && mode !== 'manga') void startCamera()
    return () => { cancelled = true }
  }, [stage, mode, user])

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    setCameraReady(false)
  }

  const setSelectedFile = (selected?: File) => {
    if (!selected) return
    const valid = selected.type.startsWith('image/') || selected.type.startsWith('video/') ||
      (mode === 'manga' && selected.type === 'application/pdf')
    if (!valid) { onNotice('Choisis une photo, une vidéo ou un PDF pour un manga.'); return }
    stopCamera()
    setFile(selected)
    setStage('edit')
  }

  const capturePhoto = () => {
    const video = cameraRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !cameraReady) { onNotice('La caméra n’est pas encore prête.'); return }
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(blob => {
      if (blob) setSelectedFile(new File([blob], `storm-photo-${Date.now()}.jpg`, { type: 'image/jpeg' }))
    }, 'image/jpeg', 0.92)
  }

  const startRecording = () => {
    const stream = streamRef.current
    if (!stream || !window.MediaRecorder) { onNotice('Enregistrement non pris en charge ici. Choisis une vidéo dans ta galerie.'); return }
    try {
      chunksRef.current = []
      const recorder = new MediaRecorder(stream)
      recorderRef.current = recorder
      recorder.ondataavailable = event => { if (event.data.size) chunksRef.current.push(event.data) }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'video/webm' })
        setSelectedFile(new File([blob], `storm-video-${Date.now()}.webm`, { type: blob.type }))
      }
      recorder.start()
      setRecording(true)
    } catch { onNotice('Impossible de démarrer l’enregistrement sur cet appareil.') }
  }

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    setRecording(false)
  }

  const changeMode = (next: Mode) => {
    stopCamera()
    setMode(next)
    setFile(null)
    setStage('camera')
  }

  const chooseMusic = (selected?: File) => {
    if (selected && (selected.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg)$/i.test(selected.name))) {
      setMusicFile(selected)
      setSelectedTrack(null)
      setPlayingMusic(false)
    } else if (selected) onNotice('Choisis un fichier audio compatible.')
  }

  const chooseTrack = (track: MusicTrack) => {
    setSelectedTrack(track)
    setMusicFile(null)
    setPlayingMusic(false)
    setShowMusicLibrary(false)
  }

  const toggleMusic = async () => {
    const player = musicPlayerRef.current
    if (!player || (!musicFile && !selectedTrack)) return
    if (playingMusic) {
      player.pause()
      setPlayingMusic(false)
    } else {
      try {
        await player.play()
        setPlayingMusic(true)
      } catch {
        onNotice('Lecture audio impossible sur cet appareil.')
      }
    }
  }

  const openDetails = (next: Destination) => {
    setDestination(next)
    setStage('details')
  }

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault()
    setAuthLoading(true)
    setAuthError('')
    const result = isSignUp
      ? await supabase.auth.signUp({ email: email.trim(), password })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setAuthLoading(false)
    if (result.error) setAuthError(result.error.message)
    else if (isSignUp && !result.data.session) setAuthError('Vérifie ton adresse e-mail pour confirmer ton compte.')
  }

  const publish = async () => {
    if (!user || !file) return
    if (destination === 'story' && !file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      onNotice('Une Story doit être une photo ou une vidéo.')
      return
    }
    setPublishing(true)
    let mediaPath = ''
    let audioPath = ''
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
      mediaPath = `${user.id}/${Date.now()}-${safeName}`
      const mediaUpload = await supabase.storage.from('story-media').upload(mediaPath, file, { upsert: false, contentType: file.type })
      if (mediaUpload.error) throw mediaUpload.error
      const mediaUrl = supabase.storage.from('story-media').getPublicUrl(mediaPath).data.publicUrl

      let uploadedMusicUrl: string | null = null
      if (musicFile) {
        const audioName = musicFile.name.replace(/[^a-zA-Z0-9._-]/g, '-')
        audioPath = `${user.id}/audio-${Date.now()}-${audioName}`
        const audioUpload = await supabase.storage.from('story-media').upload(audioPath, musicFile, { upsert: false, contentType: musicFile.type })
        if (audioUpload.error) throw audioUpload.error
        uploadedMusicUrl = supabase.storage.from('story-media').getPublicUrl(audioPath).data.publicUrl
      }

      const common = {
        caption: caption.trim(),
        music_track_id: selectedTrack?.id ?? null,
        music_url: uploadedMusicUrl,
      }
      if (destination === 'story') {
        const { error } = await supabase.from('stories').insert({
          user_id: user.id,
          media_path: mediaPath,
          media_type: file.type.startsWith('video/') ? 'video' : 'image',
          caption: common.caption,
          music_track_id: common.music_track_id,
          music_url: common.music_url,
        })
        if (error) throw error
        onNotice('Story publiée ! Elle restera visible pendant 24 heures.')
      } else {
        const mediaType = file.type === 'application/pdf' ? 'document' : file.type.startsWith('video/') ? 'video' : 'image'
        const content = [caption.trim(), tags.trim()].filter(Boolean).join('\n\n')
        const { error } = await supabase.from('posts').insert({
          user_id: user.id,
          content,
          media_url: mediaUrl,
          media_type: mediaType,
          visibility: 'public',
          music_track_id: common.music_track_id,
          music_url: common.music_url,
        })
        if (error) throw error
        onNotice('Publication mise en ligne sur Storm !')
      }
      setFile(null)
      setMusicFile(null)
      setSelectedTrack(null)
      setCaption('')
      setTags('')
      setStage('camera')
    } catch (error) {
      if (mediaPath) await supabase.storage.from('story-media').remove([mediaPath])
      if (audioPath) await supabase.storage.from('story-media').remove([audioPath])
      onNotice(error instanceof Error ? `Publication impossible : ${error.message}` : 'Publication impossible. Réessaie.')
    } finally {
      setPublishing(false)
    }
  }

  const filteredTracks = tracks.filter(track =>
    `${track.title} ${track.artist}`.toLowerCase().includes(musicSearch.toLowerCase())
  )

  if (!user) {
    return (
      <section className="storm-create-flow storm-auth-stage">
        <header className="storm-create-top">
          <button className="storm-round-button" onClick={onBack} aria-label="Retour"><ArrowLeft size={20} /></button>
          <strong>Compte Storm</strong><span />
        </header>
        <form className="storm-auth-card" onSubmit={signIn}>
          <div className="storm-auth-icon"><LogIn size={24} /></div>
          <h2>{isSignUp ? 'Rejoins Storm' : 'Connecte-toi à Storm'}</h2>
          <p>Connecte ton compte pour publier des Stories et des créations.</p>
          <label htmlFor="storm-email">Adresse e-mail</label>
          <input id="storm-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="ton@email.com" />
          <label htmlFor="storm-password">Mot de passe</label>
          <input id="storm-password" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={6} required value={password} onChange={e => setPassword(e.target.value)} placeholder="6 caractères minimum" />
          {authError && <p className="storm-auth-error">{authError}</p>}
          <button className="storm-publish-button" type="submit" disabled={authLoading}>{authLoading ? 'Connexion…' : isSignUp ? 'Créer mon compte' : 'Se connecter'}</button>
          <button className="storm-auth-switch" type="button" onClick={() => { setIsSignUp(!isSignUp); setAuthError('') }}>{isSignUp ? 'J’ai déjà un compte' : 'Créer un nouveau compte'}</button>
        </form>
      </section>
    )
  }

  return (
    <section className={`storm-create-flow ${stage === 'camera' ? 'camera-stage' : ''}`}>
      <canvas ref={canvasRef} className="storm-hidden-canvas" />
      {stage === 'camera' ? (
        <>
          <header className="storm-create-top">
            <button className="storm-round-button" onClick={onBack} aria-label="Retour"><ArrowLeft size={20} /></button>
            <strong>Créer</strong>
            <span className="storm-camera-status">{cameraReady ? 'CAMÉRA ACTIVE' : 'STORM CAMERA'}</span>
          </header>
          <div className="storm-camera-view">
            {mode === 'manga' ? (
              <div className="storm-camera-fallback"><BookOpen size={42} /><b>Publier un manga</b><span>Choisis un chapitre PDF ou une image depuis ton téléphone.</span></div>
            ) : (
              <>
                <video ref={cameraRef} className="storm-live-camera" autoPlay muted playsInline />
                {!cameraReady && <div className="storm-camera-fallback"><Camera size={38} /><b>Préparation de la caméra…</b><span>{cameraError || 'Autorise la caméra si ton téléphone le demande.'}</span></div>}
                {cameraError && <div className="storm-camera-warning">{cameraError}</div>}
                {recording && <div className="storm-recording-pill"><i /> ENREGISTREMENT</div>}
              </>
            )}
            <div className="storm-camera-tools">
              <button className="storm-tool-button" onClick={() => galleryRef.current?.click()}><ImagePlus size={19} /><span>Galerie</span></button>
              <div className="storm-capture-zone">
                {mode === 'video' ? (
                  <button className={recording ? 'storm-record-button recording' : 'storm-record-button'} onClick={recording ? stopRecording : startRecording} aria-label={recording ? 'Arrêter' : 'Enregistrer'}><span /></button>
                ) : (
                  <button className="storm-shutter" onClick={capturePhoto} aria-label="Prendre une photo"><span /></button>
                )}
              </div>
              <button className="storm-tool-button" onClick={() => changeMode(mode === 'photo' ? 'video' : 'photo')}><RotateCcw size={19} /><span>{mode === 'photo' ? 'Vidéo' : 'Photo'}</span></button>
            </div>
          </div>
          <input ref={galleryRef} className="storm-hidden-input" type="file" accept={mode === 'video' ? 'video/*' : mode === 'manga' ? 'application/pdf,image/*' : 'image/*,video/*'} onChange={e => setSelectedFile(e.target.files?.[0])} />
          <nav className="storm-create-modes">
            <button className={mode === 'photo' ? 'active' : ''} onClick={() => changeMode('photo')}>PHOTO</button>
            <button className={mode === 'video' ? 'active' : ''} onClick={() => changeMode('video')}>VIDÉO</button>
            <button className={mode === 'manga' ? 'active' : ''} onClick={() => changeMode('manga')}>MANGA PDF</button>
          </nav>
        </>
      ) : stage === 'edit' ? (
        <>
          <header className="storm-create-top">
            <button className="storm-round-button" onClick={() => { setStage('camera'); setFile(null) }} aria-label="Retour"><ArrowLeft size={20} /></button>
            <strong>Modifier</strong>
            <button className="storm-next-button" onClick={() => openDetails('post')}>Suivant <Check size={16} /></button>
          </header>
          <div className="storm-edit-layout">
            <div className="storm-media-preview">
              {file?.type.startsWith('video/') ? <video src={preview} controls playsInline /> :
                file?.type.startsWith('image/') ? <img src={preview} alt="Aperçu du média" /> :
                <div className="storm-pdf-card"><FileText size={45} /><b>{file?.name}</b><span>Document manga sélectionné</span></div>}
            </div>
            <div className="storm-edit-actions">
              <button className="storm-action-row" onClick={() => setShowMusicLibrary(!showMusicLibrary)}><span className="storm-action-icon"><Music2 size={19} /></span><span><b>Bibliothèque musicale</b><small>{selectedTrack ? `${selectedTrack.title} — ${selectedTrack.artist}` : 'Choisir un son autorisé'}</small></span><span className="storm-chevron">›</span></button>
              {showMusicLibrary && (
                <div className="storm-music-library">
                  <div className="storm-music-search"><Search size={16} /><input value={musicSearch} onChange={e => setMusicSearch(e.target.value)} placeholder="Rechercher un titre ou artiste" /></div>
                  {filteredTracks.length ? filteredTracks.map(track => (
                    <button className="storm-track-row" key={track.id} onClick={() => chooseTrack(track)}>
                      <span><b>{track.title}</b><small>{track.artist} · {track.license_name}</small></span><Play size={15} />
                    </button>
                  )) : <p className="storm-music-empty">Aucune chanson autorisée disponible pour le moment. Tu peux choisir un fichier audio personnel.</p>}
                </div>
              )}
              <button className="storm-action-row" onClick={() => musicRef.current?.click()}><span className="storm-action-icon"><Mic2 size={19} /></span><span><b>Importer mon audio</b><small>{musicFile ? musicFile.name : 'Choisir un fichier audio sur le téléphone'}</small></span><span className="storm-chevron">›</span></button>
              {(musicFile || selectedTrack) && (
                <div className="storm-music-player">
                  <button onClick={toggleMusic}>{playingMusic ? <Pause size={16} /> : <Play size={16} />}</button>
                  <span>{selectedTrack ? selectedTrack.title : musicFile?.name}</span>
                  <button onClick={() => { setMusicFile(null); setSelectedTrack(null); setPlayingMusic(false) }} aria-label="Retirer la musique"><X size={16} /></button>
                </div>
              )}
              <audio ref={musicPlayerRef} src={musicUrl || selectedTrack?.audio_url || undefined} onEnded={() => setPlayingMusic(false)} />
              <button className="storm-action-row" onClick={() => galleryRef.current?.click()}><span className="storm-action-icon"><ImagePlus size={19} /></span><span><b>Changer le média</b><small>Choisir une autre photo ou vidéo</small></span><span className="storm-chevron">›</span></button>
              <p className="storm-audio-note"><Mic2 size={14} /> Les sons du catalogue seront affichés avec leur licence et leur attribution.</p>
            </div>
          </div>
          <input ref={galleryRef} className="storm-hidden-input" type="file" accept="image/*,video/*,application/pdf" onChange={e => setSelectedFile(e.target.files?.[0])} />
          <input ref={musicRef} className="storm-hidden-input" type="file" accept="audio/*" onChange={e => chooseMusic(e.target.files?.[0])} />
          <div className="storm-destination-bar"><button onClick={() => openDetails('story')}>Story</button><button className="selected" onClick={() => openDetails('post')}>Publication <span>→</span></button></div>
        </>
      ) : (
        <>
          <header className="storm-create-top">
            <button className="storm-round-button" onClick={() => setStage('edit')} aria-label="Retour"><ArrowLeft size={20} /></button>
            <strong>{destination === 'story' ? 'Ta Story' : 'Nouvelle publication'}</strong>
            <button className="storm-next-button" disabled={publishing} onClick={publish}>{publishing ? 'Envoi…' : 'Partager'} <Check size={16} /></button>
          </header>
          <div className="storm-details-layout">
            <div className="storm-details-preview">
              {file?.type.startsWith('video/') ? <video src={preview} controls playsInline /> :
                file?.type.startsWith('image/') ? <img src={preview} alt="Aperçu" /> :
                <div className="storm-pdf-card"><FileText size={40} /><b>{file?.name}</b></div>}
            </div>
            <div className="storm-details-form">
              <label htmlFor="storm-description">Description</label>
              <textarea id="storm-description" value={caption} onChange={e => setCaption(e.target.value)} placeholder="Écris quelque chose sur ta création…" maxLength={500} rows={5} />
              <div className="storm-description-count">{caption.length}/500</div>
              {destination === 'post' && <>
                <label htmlFor="storm-hashtags"><Hash size={15} /> Hashtags</label>
                <input id="storm-hashtags" value={tags} onChange={e => setTags(e.target.value)} placeholder="#manga #art #storm" />
              </>}
              <div className="storm-share-choice">
                <button className={destination === 'story' ? 'selected' : ''} onClick={() => setDestination('story')}>Story <small>Visible pendant 24 h</small></button>
                <button className={destination === 'post' ? 'selected' : ''} onClick={() => setDestination('post')}>Publication <small>Sur ton profil et le fil</small></button>
              </div>
              <button className="storm-publish-button" disabled={publishing} onClick={publish}><Sparkles size={17} /> {publishing ? 'Publication…' : destination === 'story' ? 'Partager la Story' : 'Publier'}</button>
              <p className="storm-local-note">Ta création sera envoyée sur Storm avec les règles de ton compte.</p>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
