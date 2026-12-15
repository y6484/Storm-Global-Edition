import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Camera, ImagePlus, Video, BookOpen, FileText, Hash, X,
  Music2, Play, Pause, RotateCcw, Check, Sparkles, Upload, Mic2
} from 'lucide-react'

type CreateStudioProps = { onBack: () => void; onNotice: (message: string) => void }
type Mode = 'photo' | 'video' | 'manga'
type Destination = 'story' | 'post'

export default function CreateStudio({ onBack, onNotice }: CreateStudioProps) {
  const [mode, setMode] = useState<Mode>('photo')
  const [stage, setStage] = useState<'camera' | 'edit' | 'details'>('camera')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [musicUrl, setMusicUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState('')
  const [destination, setDestination] = useState<Destination>('post')
  const [music, setMusic] = useState<File | null>(null)
  const [cameraError, setCameraError] = useState('')
  const [cameraReady, setCameraReady] = useState(false)
  const [recording, setRecording] = useState(false)
  const [playingMusic, setPlayingMusic] = useState(false)
  const cameraRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const galleryRef = useRef<HTMLInputElement>(null)
  const musicRef = useRef<HTMLInputElement>(null)
  const musicPlayerRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    let cancelled = false
    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('La caméra en direct n’est pas disponible dans ce navigateur. Utilise Galerie pour choisir un média.')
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
        setCameraError('Autorise l’accès à la caméra dans ton téléphone, ou ouvre ta galerie.')
      }
    }
    if (stage === 'camera' && mode !== 'manga') void startCamera()
    return () => { cancelled = true }
  }, [stage, mode])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    if (!music) { setMusicUrl(''); return }
    const url = URL.createObjectURL(music)
    setMusicUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [music])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop())
  }, [])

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
      if (!blob) return
      setSelectedFile(new File([blob], `storm-photo-${Date.now()}.jpg`, { type: 'image/jpeg' }))
    }, 'image/jpeg', 0.92)
  }

  const startRecording = () => {
    const stream = streamRef.current
    if (!stream || !window.MediaRecorder) { onNotice('L’enregistrement vidéo n’est pas pris en charge ici. Choisis une vidéo dans ta galerie.'); return }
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
    if (selected && (selected.type.startsWith('audio/') || /\\.(mp3|m4a|aac|wav|ogg)$/i.test(selected.name))) {
      setMusic(selected)
      setPlayingMusic(false)
    } else if (selected) onNotice('Choisis un fichier audio compatible.')
  }

  const toggleMusic = async () => {
    const player = musicPlayerRef.current
    if (!player || !music) return
    if (playingMusic) { player.pause(); setPlayingMusic(false) }
    else { await player.play().catch(() => onNotice('Lecture audio impossible sur cet appareil.')); setPlayingMusic(true) }
  }

  const openDetails = (next: Destination) => {
    setDestination(next)
    setStage('details')
  }

  const finish = () => {
    onNotice(destination === 'story'
      ? 'Ton aperçu de Story est prêt. La publication des Stories sera activée avec le serveur.'
      : 'Ta publication est prête en aperçu. La mise en ligne sera activée après connexion au serveur.')
  }

  const reset = () => {
    setFile(null); setMusic(null); setCaption(''); setTags(''); setStage('camera')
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
                  <button className="storm-shutter" onClick={mode === 'photo' ? capturePhoto : () => galleryRef.current?.click()} aria-label="Prendre une photo"><span /></button>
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
              <button className="storm-action-row" onClick={() => musicRef.current?.click()}><span className="storm-action-icon"><Music2 size={19} /></span><span><b>Ajouter un son</b><small>{music ? music.name : 'Choisir une musique sur ton téléphone'}</small></span><ArrowLeft className="storm-chevron" size={17} /></button>
              {music && <div className="storm-music-player"><button onClick={toggleMusic}>{playingMusic ? <Pause size={16} /> : <Play size={16} />}</button><span>{music.name}</span><button onClick={() => { setMusic(null); setPlayingMusic(false) }} aria-label="Retirer la musique"><X size={16} /></button></div>}
              <button className="storm-action-row" onClick={() => galleryRef.current?.click()}><span className="storm-action-icon"><ImagePlus size={19} /></span><span><b>Changer le média</b><small>Choisir une autre photo ou vidéo</small></span><ArrowLeft className="storm-chevron" size={17} /></button>
              <p className="storm-audio-note"><Mic2 size={14} /> Les musiques intégrées de Storm arriveront avec une bibliothèque de sons autorisés. Pour l’instant, tu peux sélectionner un fichier audio de ton appareil.</p>
            </div>
          </div>
          <input ref={galleryRef} className="storm-hidden-input" type="file" accept="image/*,video/*" onChange={e => setSelectedFile(e.target.files?.[0])} />
          <input ref={musicRef} className="storm-hidden-input" type="file" accept="audio/*" onChange={e => chooseMusic(e.target.files?.[0])} />
          <audio ref={musicPlayerRef} src={musicUrl || undefined} onEnded={() => setPlayingMusic(false)} />
          <div className="storm-destination-bar"><button onClick={() => openDetails('story')}>Story</button><button className="selected" onClick={() => openDetails('post')}>Publication <span>→</span></button></div>
        </>
      ) : (
        <>
          <header className="storm-create-top">
            <button className="storm-round-button" onClick={() => setStage('edit')} aria-label="Retour"><ArrowLeft size={20} /></button>
            <strong>{destination === 'story' ? 'Ta Story' : 'Nouvelle publication'}</strong>
            <button className="storm-next-button" onClick={finish}>Partager <Check size={16} /></button>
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
              <label htmlFor="storm-hashtags"><Hash size={15} /> Hashtags</label>
              <input id="storm-hashtags" value={tags} onChange={e => setTags(e.target.value)} placeholder="#manga #art #storm" />
              <div className="storm-share-choice">
                <button className={destination === 'story' ? 'selected' : ''} onClick={() => setDestination('story')}>Story <small>Visible pendant 24 h</small></button>
                <button className={destination === 'post' ? 'selected' : ''} onClick={() => setDestination('post')}>Publication <small>Sur ton profil et le fil</small></button>
              </div>
              <button className="storm-publish-button" onClick={finish}><Sparkles size={17} /> {destination === 'story' ? 'Partager la Story' : 'Publier'}</button>
              <p className="storm-local-note">Aperçu local uniquement : l’envoi réel sera activé après connexion du service de publication.</p>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
