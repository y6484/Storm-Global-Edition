import { useState } from 'react'
import { Camera, Grid3X3, Image, LockKeyhole, Pencil, Play, Plus, Settings, UserRound } from 'lucide-react'

type ProfileProps = { onNotice: (message: string) => void }

export default function Profile({ onNotice }: ProfileProps) {
  const [tab, setTab] = useState<'publications' | 'videos' | 'about'>('publications')

  return (
    <div className="content-wrap profile-page">
      <div className="profile-page-heading">
        <div><span className="profile-kicker">ESPACE CRÉATEUR</span><h1>Mon profil</h1><p>Présente ton univers à la communauté Storm.</p></div>
        <button className="profile-settings" onClick={() => onNotice('Les paramètres du profil seront disponibles après la connexion.')} aria-label="Paramètres"><Settings size={18} /></button>
      </div>

      <section className="creator-profile-card">
        <div className="creator-cover">
          <span className="cover-label">STORM CREATOR</span>
          <button className="cover-edit" onClick={() => onNotice('La modification de la couverture sera activée après la connexion.')}><Camera size={15} /> Modifier la couverture</button>
        </div>
        <div className="creator-profile-info">
          <div className="creator-profile-avatar">S<button aria-label="Modifier la photo" onClick={() => onNotice('La modification de la photo sera activée après la connexion.')}><Camera size={13} /></button></div>
          <div className="creator-profile-actions">
            <button className="profile-edit-button" onClick={() => onNotice('Tu pourras modifier ton profil après avoir créé ton compte.')}><Pencil size={15} /> Modifier le profil</button>
            <button className="profile-more-button" onClick={() => onNotice('Les options du profil arriveront bientôt.')}><Settings size={17} /></button>
          </div>
          <div className="creator-profile-name"><h2>Ton nom de créateur</h2><span>@ton_identifiant</span></div>
          <p className="creator-bio">Présente-toi en quelques mots. Partage ici ton univers, tes mangas et tes créations.</p>
          <div className="creator-profile-stats">
            <div><strong>0</strong><span>publications</span></div>
            <div><strong>0</strong><span>abonnés</span></div>
            <div><strong>0</strong><span>abonnements</span></div>
          </div>
          <div className="creator-profile-link"><UserRound size={14} /> Profil créateur Storm</div>
        </div>
      </section>

      <section className="profile-content-panel">
        <div className="profile-content-tabs">
          <button className={tab === 'publications' ? 'selected' : ''} onClick={() => setTab('publications')}><Grid3X3 size={16} /> Publications</button>
          <button className={tab === 'videos' ? 'selected' : ''} onClick={() => setTab('videos')}><Play size={16} /> Vidéos</button>
          <button className={tab === 'about' ? 'selected' : ''} onClick={() => setTab('about')}><UserRound size={16} /> À propos</button>
        </div>
        {tab === 'about' ? (
          <div className="profile-empty-state"><UserRound size={28} /><strong>Ton histoire commence ici</strong><p>Ta biographie et les informations de ton profil apparaîtront dans cet espace.</p></div>
        ) : (
          <div className="profile-empty-state"><div className="profile-empty-icon">{tab === 'videos' ? <Play size={25} /> : <Image size={25} />}</div><strong>Aucune {tab === 'videos' ? 'vidéo' : 'publication'} pour le moment</strong><p>Quand tu partageras tes créations, elles apparaîtront ici.</p><button onClick={() => onNotice('Connecte-toi pour publier ta première création.')}><Plus size={16} /> Créer une publication</button></div>
        )}
      </section>
    </div>
  )
}
