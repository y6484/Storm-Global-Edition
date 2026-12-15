import { useEffect, useRef, useState } from 'react'
import {
  Activity, Bell, Bookmark, Camera, ChevronDown, Compass, Flame, Heart, Home,
  ImagePlus, MessageCircle, MoreHorizontal, Music2, Plus, Search, Share2, ShieldCheck,
  Sparkles, UserRound, Video, Volume2, VolumeX, WandSparkles, X, Zap, Menu, Wallet,
  Clock3, Download, QrCode, Settings, Lock, Repeat2, Grid3X3
} from 'lucide-react'

type Post = {
  id: number
  creator: string
  handle: string
  avatar: string
  title: string
  caption: string
  tags: string[]
  image: string
  likes: number
  comments: number
  time: string
  accent: string
  kind: 'image' | 'video' | 'text'
  videoUrl?: string
}

const initialPosts: Post[] = [
  {
    id: 1, creator: 'Aiko Studio', handle: '@aikostudio',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=96&h=96&fit=crop&crop=faces',
    title: 'NEON DISTRICT', caption: 'Une nouvelle histoire commence. Vous êtes prêts pour le prochain chapitre ?',
    tags: ['art', 'manga', 'original'], image: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1200&auto=format&fit=crop',
    likes: 24800, comments: 831, time: 'il y a 2 h', accent: 'violet', kind: 'image'
  },
  {
    id: 2, creator: 'Kairo Motion', handle: '@kairomotion',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&fit=crop&crop=faces',
    title: 'BEYOND THE SKY', caption: 'Quelques secondes de notre prochain court-métrage animé.',
    tags: ['animation', 'motion', 'creative'], image: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1200&auto=format&fit=crop',
    likes: 15200, comments: 402, time: 'il y a 5 h', accent: 'cyan', kind: 'video', videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'
  },
  {
    id: 3, creator: 'Mina Creates', handle: '@minacreates',
    avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=96&h=96&fit=crop&crop=faces',
    title: 'CREATOR NOTES', caption: 'Le secret : commencer, apprendre, recommencer. Partagez vos projets !',
    tags: ['creator', 'community'], image: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=1200&auto=format&fit=crop',
    likes: 9700, comments: 216, time: 'il y a 1 j', accent: 'pink', kind: 'text'
  },
]

const navItems = [
  { label: 'Accueil', icon: Home },
  { label: 'Découvrir', icon: Compass },
  { label: 'Studio créateur', icon: WandSparkles },
  { label: 'Messages', icon: MessageCircle },
  { label: 'Profil', icon: UserRound },
]

function compact(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : String(value)
}

export default function App() {
  const [activeNav, setActiveNav] = useState('Accueil')
  const [feed, setFeed] = useState('Pour toi')
  const [contentFilter, setContentFilter] = useState<'all' | 'video' | 'image' | 'text'>('all')
  const [liked, setLiked] = useState<number[]>([])
  const [saved, setSaved] = useState<number[]>([])
  const [following, setFollowing] = useState<string[]>([])
  const [muted, setMuted] = useState(true)
  const [query, setQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [notice, setNotice] = useState('')
  const [studioOpen, setStudioOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileTab, setProfileTab] = useState('Publications')
  const [studioMode, setStudioMode] = useState<'video' | 'photo' | 'story'>('video')
  const [studioPreview, setStudioPreview] = useState('')
  const [studioPreviewIsImage, setStudioPreviewIsImage] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const cameraRef = useRef<HTMLVideoElement>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const feedRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!cameraActive) return
    let cancelled = false
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' }, audio: studioMode === 'video' })
      .then(stream => {
        if (cancelled) { stream.getTracks().forEach(track => track.stop()); return }
        mediaStreamRef.current = stream
        if (cameraRef.current) { cameraRef.current.srcObject = stream; void cameraRef.current.play().catch(() => undefined) }
        setCameraError('')
      })
      .catch(() => setCameraError('Caméra indisponible ou autorisation refusée. Tu peux choisir un média dans ta galerie.'))
    return () => { cancelled = true; mediaStreamRef.current?.getTracks().forEach(track => track.stop()); mediaStreamRef.current = null }
  }, [cameraActive, studioMode])

  useEffect(() => {
    const root = feedRef.current
    if (!root) return
    const videos = Array.from(root.querySelectorAll('video'))
    if (!('IntersectionObserver' in window)) return
    let activeVideo: HTMLVideoElement | null = null
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const video = entry.target as HTMLVideoElement
        if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
          activeVideo = video
          videos.forEach(other => { if (other !== video) other.pause() })
          if (!document.hidden) void video.play().catch(() => undefined)
        } else {
          video.pause()
          if (activeVideo === video) activeVideo = null
        }
      })
    }, { root, threshold: [0, 0.35, 0.65, 1] })
    const handleVisibilityChange = () => {
      if (document.hidden) {
        videos.forEach(video => video.pause())
      } else if (activeVideo && root.contains(activeVideo)) {
        void activeVideo.play().catch(() => undefined)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    videos.forEach(video => observer.observe(video))
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      observer.disconnect()
      videos.forEach(video => video.pause())
    }
  }, [query, contentFilter])

  const openStudio = () => { setStudioOpen(true); setCameraActive(false); setCameraError('') }
  const closeStudio = () => { setStudioOpen(false); setCameraActive(false); setStudioPreview('') }
  const handleMedia = (file?: File) => { if (!file) return; setStudioPreview(URL.createObjectURL(file)); setStudioPreviewIsImage(file.type.startsWith('image/')); setCameraActive(false) }
  const toggle = (list: number[], id: number, setter: (next: number[]) => void) =>
    setter(list.includes(id) ? list.filter(item => item !== id) : [...list, id])

  const visiblePosts = initialPosts.filter(post =>
    (contentFilter === 'all' || post.kind === contentFilter) &&
    `${post.creator} ${post.caption} ${post.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setActiveNav('Accueil')}>
          <span className="brand-mark"><Zap size={22} fill="currentColor" /></span>
          <span>STORM<span className="brand-light">GLOBAL</span><small>ÉDITION</small></span>
        </a>
        <div className="side-label">ESPACE PRINCIPAL</div>
        <nav className="side-nav">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={activeNav === label ? 'nav-item active' : 'nav-item'} onClick={() => setActiveNav(label)}>
              <Icon size={19} /><span>{label}</span>{label === 'Messages' && <i className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="side-divider" />
        <div className="side-label">TES UNIVERS</div>
        <button className="nav-item"><Flame size={19} /><span>Tendances</span></button>
        <button className="nav-item"><Bookmark size={19} /><span>Favoris</span></button>
        <button className="nav-item"><Activity size={19} /><span>Activité</span></button>
        <div className="sidebar-promo">
          <div className="promo-icon"><Sparkles size={18} /></div>
          <strong>Libère ta créativité.</strong>
          <p>Découvre les outils du Studio Storm.</p>
          <button onClick={() => setActiveNav('Studio créateur')}>Explorer le studio <span>↗</span></button>
        </div>
        <div className="sidebar-footer"><ShieldCheck size={14} /> Un espace pour tous les créateurs</div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Zap size={18} fill="currentColor" /></span> STORM</div>
          <div className="mobile-feed-switch">
            <button className={feed === 'Abonnements' ? 'mobile-feed-tab active' : 'mobile-feed-tab'} onClick={() => setFeed('Abonnements')}>Abonnements</button>
            <button className={feed === 'Pour toi' ? 'mobile-feed-tab active' : 'mobile-feed-tab'} onClick={() => setFeed('Pour toi')}>Pour toi</button>
          </div>
          <div className="breadcrumb"><span>Découvrir</span><span className="crumb-slash">/</span><strong>{activeNav}</strong></div>
          <div className="top-actions">
            {showSearch && <input className="search-input" autoFocus placeholder="Rechercher un créateur..." value={query} onChange={e => setQuery(e.target.value)} />}
            <button className="icon-button" aria-label="Rechercher" onClick={() => setShowSearch(!showSearch)}><Search size={19} /></button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotice('Tes notifications apparaîtront ici quand ton compte sera connecté.')}><Bell size={19} /><i /></button>
            <button className="create-button" onClick={openStudio}><Plus size={18} /> <span>Créer</span></button>
            <button className="menu-trigger" aria-label="Ouvrir le menu" onClick={() => setMenuOpen(true)}><Menu size={20}/></button>
            <button className="mini-avatar" aria-label="Ouvrir mon profil" onClick={() => setActiveNav('Profil')}>S</button>
          </div>
        </header>

        <div className={`content-wrap home-content ${activeNav === 'Profil' ? 'content-hidden' : ''}`}>
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="live-pulse" /> LE MONDE DES CRÉATEURS</div>
              <h1>Ton univers.<br /><span>Sans limites.</span></h1>
              <p>Découvre les idées, les histoires et les talents qui font vibrer le monde.</p>
            </div>
            <div className="welcome-art" aria-hidden="true">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="art-core"><Zap size={38} fill="currentColor" /></div>
              <span className="float-chip chip-one"><Video size={14} /> Vidéo</span>
              <span className="float-chip chip-two"><Sparkles size={14} /> Créativité</span>
            </div>
          </section>

          <section className="stories-section">
            <div className="section-heading"><div><h2>À la une</h2><p>Les créateurs que tu pourrais aimer</p></div><button className="text-link">Tout voir <span>→</span></button></div>
            <div className="stories">
              <button className="story add-story" onClick={() => { setStudioMode('story'); openStudio() }}><span className="story-ring add-ring"><Plus size={22} /></span><span>Ta story</span></button>
              {[
                ['Lina Art','https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop&crop=faces','story-violet'],
                ['Kairo','https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&crop=faces','story-cyan'],
                ['Mina','https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=120&h=120&fit=crop&crop=faces','story-pink'],
                ['Noah FX','https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&h=120&fit=crop&crop=faces','story-orange'],
                ['Studio 09','https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&crop=faces','story-green'],
              ].map(([name, src, color]) => <button className="story" key={name} onClick={() => setNotice(`La story de ${name} sera disponible avec les comptes connectés.`)}><span className={`story-ring ${color}`}><img src={src} alt="" /></span><span>{name}</span></button>)}
            </div>
          </section>

          <section className="feed-section">
            <div className="feed-heading">
              <div><h2>Ton fil</h2><p>Du contenu sélectionné pour toi</p></div>
              <div className="feed-tabs">
                {['Pour toi','Abonnements','Tendances'].map(tab => <button key={tab} onClick={() => setFeed(tab)} className={feed === tab ? 'feed-tab selected' : 'feed-tab'}>{tab}</button>)}
              </div>
            </div>

            {feed === 'Abonnements' && <div className="feed-note">Les publications des créateurs que tu suis apparaîtront ici après connexion.</div>}
            {feed === 'Tendances' && <div className="trending-strip"><Flame size={16} /> En ce moment : <b>#StormOriginal</b><b>#DigitalArt</b><b>#Animation</b></div>}

            <div className="content-filters" aria-label="Filtrer les publications">
              {([['all', 'Tout'], ['video', 'Vidéos'], ['image', 'Photos'], ['text', 'Textes']] as const).map(([value, label]) => (
                <button key={value} className={contentFilter === value ? 'content-filter active' : 'content-filter'} onClick={() => setContentFilter(value)}>{label}</button>
              ))}
            </div>
            <div className="post-list" ref={feedRef}>
              {visiblePosts.map(post => {
                const isLiked = liked.includes(post.id)
                const isSaved = saved.includes(post.id)
                const isFollowing = following.includes(post.handle)
                return (
                  <article className={`post-card immersive-card kind-${post.kind}`} key={post.id}>
                    <div className="post-top">
                      <img className="avatar" src={post.avatar} alt="" />
                      <div className="creator-meta"><strong>{post.creator} <ShieldCheck size={13} className="verified" /></strong><span>{post.handle} · {post.time}</span></div>
                      <button className="more-button" aria-label="Plus d'options"><MoreHorizontal size={21} /></button>
                    </div>
                    <div className="post-copy"><h3>{post.title}</h3><p>{post.caption}</p><div className="tags">{post.tags.map(tag => <span key={tag}>#{tag}</span>)}</div></div>
                    {post.kind === 'text' ? (
                      <div className="text-post-visual">
                        <span className="text-post-kicker"><Sparkles size={14} /> PENSÉE DE CRÉATEUR</span>
                        <p>« {post.caption} »</p>
                        <span className="text-post-signature">— {post.creator}</span>
                      </div>
                    ) : (
                      <div className={`post-visual visual-${post.accent} ${post.kind === 'video' ? 'video-post' : ''}`}>
                        {post.kind === 'video' && post.videoUrl
                          ? <video src={post.videoUrl} poster={post.image} muted={muted} loop playsInline preload="metadata" />
                          : <img src={post.image} alt={post.title} loading="lazy" />}
                        <div className="visual-shade" />
                        <div className="visual-label"><span><span className="live-pulse" /> {post.kind === 'video' ? 'STORM VIDEO' : 'STORM SPOTLIGHT'}</span><b>{post.title}</b></div>
                        {post.kind === 'video' && <button className="sound-button" aria-label="Activer ou couper le son" onClick={() => setMuted(!muted)}>{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>}
                        <span className="visual-index">{post.kind === 'video' ? 'VIDÉO' : 'PHOTO'}</span>
                      </div>
                    )}
                    <div className="post-actions">
                      <div className="action-group">
                        <button className={isLiked ? 'post-action liked' : 'post-action'} onClick={() => toggle(liked, post.id, setLiked)}><Heart size={19} fill={isLiked ? 'currentColor' : 'none'} /><span>{compact(post.likes + (isLiked ? 1 : 0))}</span></button>
                        <button className="post-action" onClick={() => setNotice('Les commentaires seront disponibles après connexion.')}><MessageCircle size={19} /><span>{compact(post.comments)}</span></button>
                        <button className="post-action" onClick={() => setNotice('Le partage sera activé dans la prochaine étape.')}><Share2 size={18} /><span>Partager</span></button>
                      </div>
                      <div className="action-group">
                        <button className={isFollowing ? 'follow-button following' : 'follow-button'} onClick={() => setFollowing(isFollowing ? following.filter(item => item !== post.handle) : [...following, post.handle])}>{isFollowing ? 'Abonné' : 'Suivre'}</button>
                        <button className={isSaved ? 'post-action saved' : 'post-action'} aria-label="Enregistrer" onClick={() => toggle(saved, post.id, setSaved)}><Bookmark size={19} fill={isSaved ? 'currentColor' : 'none'} /></button>
                      </div>
                    </div>
                  </article>
                )
              })}
              {visiblePosts.length === 0 && <div className="empty-state">Aucun résultat pour « {query} ».</div>}
            </div>
          </section>
        </div>
        {activeNav === 'Profil' && <section className="creator-profile-page">
          <div className="creator-cover"><span>STORM CREATOR</span><button onClick={() => setNotice('La personnalisation de la couverture sera disponible avec ton compte.')}>Modifier la couverture</button></div>
          <div className="creator-profile-head">
            <div className="creator-profile-avatar">S<span className="online-dot"/></div>
            <div className="creator-profile-actions"><button onClick={() => setNotice('Le partage du profil sera activé bientôt.')}><Share2 size={16}/> Partager</button><button className="profile-edit" onClick={() => setNotice('La modification du profil sera disponible après connexion.')}><Settings size={16}/> Modifier le profil</button></div>
            <h1>Mon profil créateur</h1><p>@stormcreator · Créateur Manga Storm</p>
            <div className="profile-stats"><div><b>0</b><span>Suivis</span></div><div><b>0</b><span>Abonnés</span></div><div><b>{initialPosts.length}</b><span>J'aime</span></div></div>
            <p className="profile-bio">Bienvenue dans mon univers créatif ✨ Manga, dessins, histoires et animations.</p>
          </div>
          <div className="profile-tabs">
            {['Publications','Privé','Reposts','Favoris','J’aime'].map((tab, i) => { const Icon = [Grid3X3,Lock,Repeat2,Bookmark,Heart][i]; return <button key={tab} className={profileTab===tab?'selected':''} onClick={()=>setProfileTab(tab)}><Icon size={19}/><span>{tab}</span></button> })}
          </div>
          {profileTab === 'Publications' ? <div className="profile-post-grid">{initialPosts.map(post=><button key={post.id} className="profile-post-tile" onClick={()=>setNotice('La lecture détaillée de cette publication sera reliée au profil créateur.')}><img src={post.image} alt={post.title}/><span><Video size={14}/>{compact(post.likes)}</span></button>)}</div> : <div className="profile-empty"><Bookmark size={25}/><b>{profileTab}</b><span>Ton espace {profileTab.toLowerCase()} apparaîtra ici.</span></div>}
        </section>}
      </main>

      <aside className="right-rail">
        <div className="rail-card profile-card"><div className="profile-cover"><span>STORM MEMBER</span></div><div className="profile-body"><div className="profile-avatar">S</div><strong>Bienvenue sur Storm</strong><span>Ton prochain chapitre commence ici.</span><button onClick={() => setNotice('La création de compte sera branchée à Supabase à la prochaine étape.')}>Créer mon compte <span>→</span></button></div></div>
        <div className="rail-card trend-card"><div className="rail-title"><h3>En tendance</h3><Flame size={17} /></div>{[['#StormOriginal','12,8 k publications'],['#DigitalArt','8,4 k publications'],['#MangaWorld','6,1 k publications'],['#MotionDesign','4,9 k publications']].map(([tag, count], i) => <button className="trend-row" key={tag} onClick={() => {setQuery(tag.slice(1));setShowSearch(true)}}><span className="trend-number">0{i+1}</span><span><b>{tag}</b><small>{count}</small></span><MoreHorizontal size={17} /></button>)}</div>
        <div className="rail-card creator-card"><div className="creator-icon"><WandSparkles size={20} /></div><div><b>Le Studio Storm</b><p>Des outils pour donner vie à tes idées.</p></div><button onClick={() => setActiveNav('Studio créateur')}>Découvrir <ChevronDown size={14} /></button></div>
        <div className="rail-footer">À propos · Règles · Confidentialité<br />© 2026 STORM GLOBAL ÉDITION</div>
      </aside>


      {menuOpen && <div className="storm-menu-backdrop" onClick={()=>setMenuOpen(false)}>
        <aside className="storm-menu" onClick={e=>e.stopPropagation()}>
          <div className="storm-menu-head"><b>Menu Manga Storm</b><button onClick={()=>setMenuOpen(false)} aria-label="Fermer le menu"><X size={20}/></button></div>
          <div className="storm-menu-group"><span>RESSOURCES</span><button onClick={()=>{setMenuOpen(false);setNotice('Ton portefeuille apparaîtra ici après activation des paiements.')}}><Wallet/>Portefeuille<ChevronDown/></button></div>
          <div className="storm-menu-group"><span>OUTILS PERSONNELS</span><button onClick={()=>{setMenuOpen(false);setNotice('Ton centre des activités affichera tes interactions.')}}><Clock3/>Centre des activités<ChevronDown/></button><button onClick={()=>{setMenuOpen(false);setNotice('Les vidéos hors ligne seront disponibles après activation du téléchargement.')}}><Download/>Vidéos hors ligne<ChevronDown/></button><button onClick={()=>{setMenuOpen(false);setNotice('Ton code QR de profil sera généré avec ton compte.')}}><QrCode/>Ton code QR<ChevronDown/></button></div>
          <div className="storm-menu-group"><span>CRÉATION ET PROFESSIONNEL</span><button onClick={()=>{setMenuOpen(false);setActiveNav('Studio créateur')}}><WandSparkles/>Studio créateur<ChevronDown/></button><button onClick={()=>{setMenuOpen(false);setNotice('Les outils de promotion seront activés plus tard.')}}><Flame/>Promouvoir<ChevronDown/></button></div>
          <div className="storm-menu-group"><button onClick={()=>{setMenuOpen(false);setNotice('Les paramètres du compte seront disponibles après connexion.')}}><Settings/>Paramètres et confidentialité<ChevronDown/></button></div>
        </aside>
      </div>}
      {studioOpen && <div className="studio-backdrop" role="presentation" onClick={closeStudio}>
        <section className="studio-panel" role="dialog" aria-modal="true" aria-label="Studio de création Storm" onClick={e => e.stopPropagation()}>
          <header className="studio-header"><div><span className="studio-kicker"><Sparkles size={14}/> STORM CREATOR STUDIO</span><h2>Crée quelque chose.</h2><p>Ton idée mérite de prendre vie.</p></div><button className="studio-close" onClick={closeStudio} aria-label="Fermer"><X size={21}/></button></header>
          <div className="studio-tabs">
            {([['video','Vidéo',Video],['photo','Photo',ImagePlus],['story','Story',Sparkles]] as const).map(([mode,label,Icon]) => <button key={mode} className={studioMode===mode?'studio-tab active':'studio-tab'} onClick={()=>{setStudioMode(mode);setCameraActive(false)}}><Icon size={17}/>{label}</button>)}
          </div>
          <div className="studio-workspace">
            <div className="studio-preview">
              {cameraActive ? <video ref={cameraRef} className="studio-camera-video" autoPlay muted playsInline/> : studioPreview ? (studioPreviewIsImage ? <img className="studio-camera-video" src={studioPreview} alt="Aperçu du média sélectionné"/> : <video className="studio-camera-video" src={studioPreview} controls playsInline/>) : <div className="studio-empty-preview"><div className="studio-camera-icon"><Camera size={30}/></div><b>{studioMode==='story'?'Prépare ta story':studioMode==='photo'?'Capture ton moment':'Lance ta création vidéo'}</b><span>Utilise ta caméra ou importe un média.</span></div>}
              {cameraError && <div className="studio-error">{cameraError}</div>}
            </div>
            <div className="studio-actions">
              <button className="studio-action primary" onClick={()=>{setStudioPreview('');setStudioPreviewIsImage(false);setCameraError('');setCameraActive(true)}}><Camera size={19}/><span><b>Ouvrir la caméra</b><small>Utiliser la caméra de ton appareil</small></span></button>
              <label className="studio-action"><ImagePlus size={19}/><span><b>Galerie</b><small>Choisir une photo ou vidéo</small></span><input type="file" accept={studioMode==='photo'?'image/*':studioMode==='video'?'video/*':'image/*,video/*'} onChange={e=>handleMedia(e.target.files?.[0])}/></label>
              <button className="studio-action" onClick={()=>setNotice('La bibliothèque musicale Storm sera connectée à un catalogue dont les droits de diffusion sont vérifiés.')}><Music2 size={19}/><span><b>Ajouter une musique</b><small>Bibliothèque musicale Storm</small></span><span className="studio-soon">EN PRÉPARATION</span></button>
            </div>
          </div>
          <footer className="studio-footer"><span>Les médias restent sur ton appareil tant que tu ne les publies pas.</span><button disabled={!studioPreview} onClick={()=>setNotice('Sélection prête. La publication sera activée avec le stockage sécurisé et les comptes créateurs.')}>Continuer <span>→</span></button></footer>
        </section>
      </div>}
      {notice && <div className="toast" role="status"><span>{notice}</span><button onClick={() => setNotice('')}>OK</button></div>}
      <nav className="mobile-nav">
        {[['Accueil',Home],['Découvrir',Compass],['Créer',Plus],['Messages',MessageCircle],['Profil',UserRound]].map(([label, Icon]) => {
          const NavIcon = Icon as typeof Home
          return <button key={label as string} className={activeNav === label ? 'mobile-nav-active' : ''} onClick={() => label === 'Créer' ? openStudio() : setActiveNav(label as string)}><NavIcon size={20} /><span>{label as string}</span></button>
        })}
      </nav>
    </div>
  )
}