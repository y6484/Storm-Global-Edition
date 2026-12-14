import { useMemo, useState } from 'react'
import { ArrowUpRight, Bookmark, Flame, Image, Search, Sparkles, TrendingUp, UserPlus, Video, X } from 'lucide-react'

type DiscoverItem = {
  id: number
  type: 'Vidéo' | 'Manga' | 'Art' | 'Webtoon'
  title: string
  creator: string
  handle: string
  image: string
  views: string
  tag: string
}

const items: DiscoverItem[] = [
  { id: 1, type: 'Manga', title: 'Les gardiens du crépuscule', creator: 'Aiko Studio', handle: '@aikostudio', image: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=900&auto=format&fit=crop', views: '24,8 k', tag: 'Fantasy' },
  { id: 2, type: 'Vidéo', title: 'Une ville, mille lumières', creator: 'Kairo Motion', handle: '@kairomotion', image: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900&auto=format&fit=crop', views: '18,2 k', tag: 'Animation' },
  { id: 3, type: 'Art', title: 'Portrait — étude de lumière', creator: 'Mina Creates', handle: '@minacreates', image: 'https://images.unsplash.com/photo-1547891654-e66ed7ebb968?w=900&auto=format&fit=crop', views: '12,4 k', tag: 'Illustration' },
  { id: 4, type: 'Webtoon', title: 'Au-delà des étoiles', creator: 'Noah Draws', handle: '@noahdraws', image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=900&auto=format&fit=crop', views: '9,6 k', tag: 'Aventure' },
  { id: 5, type: 'Vidéo', title: 'Créer son premier univers', creator: 'Studio 09', handle: '@studio09', image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=900&auto=format&fit=crop', views: '8,1 k', tag: 'Création' },
  { id: 6, type: 'Manga', title: 'Chroniques de la lune', creator: 'Lina Art', handle: '@linaart', image: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=900&auto=format&fit=crop', views: '7,3 k', tag: 'Mystère' },
]

const categories = ['Tout', 'Vidéos', 'Mangas', 'Webtoons', 'Art']

export default function Discover() {
  const [category, setCategory] = useState('Tout')
  const [search, setSearch] = useState('')
  const [following, setFollowing] = useState<string[]>([])
  const [saved, setSaved] = useState<number[]>([])
  const [selected, setSelected] = useState<DiscoverItem | null>(null)

  const filtered = useMemo(() => items.filter(item => {
    const matchesCategory = category === 'Tout' ||
      (category === 'Vidéos' && item.type === 'Vidéo') ||
      (category === 'Mangas' && item.type === 'Manga') ||
      (category === 'Webtoons' && item.type === 'Webtoon') ||
      (category === 'Art' && item.type === 'Art')
    const haystack = (item.title + ' ' + item.creator + ' ' + item.tag + ' ' + item.type).toLowerCase()
    return matchesCategory && haystack.includes(search.toLowerCase())
  }), [category, search])

  const toggleFollow = (handle: string) => setFollowing(current =>
    current.includes(handle) ? current.filter(value => value !== handle) : [...current, handle]
  )
  const toggleSaved = (id: number) => setSaved(current =>
    current.includes(id) ? current.filter(value => value !== id) : [...current, id]
  )

  return (
    <div className="content-wrap discover-content">
      <section className="discover-hero">
        <div className="discover-hero-copy">
          <div className="eyebrow"><span className="live-pulse" /> EXPLORE STORM</div>
          <h1>Il y a toujours<br /><span>un monde à découvrir.</span></h1>
          <p>Explore les créations, les histoires et les talents de la communauté.</p>
          <label className="discover-search">
            <Search size={18} />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Rechercher une œuvre, un créateur..." />
            {search && <button aria-label="Effacer la recherche" onClick={() => setSearch('')}><X size={15} /></button>}
          </label>
        </div>
        <div className="discover-hero-art" aria-hidden="true">
          <div className="discover-glow" />
          <div className="discover-orbit discover-orbit-a" />
          <div className="discover-orbit discover-orbit-b" />
          <div className="discover-hero-symbol"><Sparkles size={42} /></div>
          <span className="discover-float discover-float-a"><Video size={14} /> Vidéos</span>
          <span className="discover-float discover-float-b"><Image size={14} /> Illustrations</span>
        </div>
      </section>

      <section className="discover-trending">
        <div className="discover-section-title">
          <div><span className="discover-kicker"><TrendingUp size={14} /> CE QUI BOUGE</span><h2>Les tendances du moment</h2></div>
          <span className="discover-live">Mis en avant</span>
        </div>
        <div className="discover-trend-chips">
          {['#StormOriginal', '#MangaWorld', '#DigitalArt', '#Animation'].map((tag, index) =>
            <button key={tag} onClick={() => setSearch(tag.slice(1))}><span>0{index + 1}</span>{tag}<ArrowUpRight size={14} /></button>
          )}
        </div>
      </section>

      <section className="discover-results">
        <div className="discover-section-title discover-results-heading">
          <div><span className="discover-kicker"><Flame size={14} /> À EXPLORER</span><h2>Découvre ton prochain coup de cœur</h2></div>
          <span className="discover-result-count">{filtered.length} contenus</span>
        </div>
        <div className="discover-categories" aria-label="Catégories">
          {categories.map(value => <button key={value} className={category === value ? 'discover-category active' : 'discover-category'} onClick={() => setCategory(value)}>{value}</button>)}
        </div>
        <div className="discover-grid">
          {filtered.map(item => (
            <article className="discover-card" key={item.id}>
              <button className="discover-card-image" onClick={() => setSelected(item)} aria-label={'Voir ' + item.title}>
                <img src={item.image} alt="" loading="lazy" />
                <span className="discover-type">{item.type}</span>
                <span className="discover-image-open"><ArrowUpRight size={17} /></span>
              </button>
              <div className="discover-card-body">
                <div className="discover-card-tag">{item.tag} <span>·</span> {item.views} vues</div>
                <button className="discover-card-title" onClick={() => setSelected(item)}>{item.title}</button>
                <div className="discover-card-footer">
                  <div className="discover-creator"><span>{item.creator.slice(0, 1)}</span><div><b>{item.creator}</b><small>{item.handle}</small></div></div>
                  <button className={following.includes(item.handle) ? 'discover-follow following' : 'discover-follow'} onClick={() => toggleFollow(item.handle)}>{following.includes(item.handle) ? 'Suivi' : 'Suivre'}</button>
                  <button className={saved.includes(item.id) ? 'discover-save saved' : 'discover-save'} aria-label="Enregistrer" onClick={() => toggleSaved(item.id)}><Bookmark size={16} fill={saved.includes(item.id) ? 'currentColor' : 'none'} /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
        {filtered.length === 0 && <div className="discover-empty">Aucun contenu trouvé. Essaie un autre mot-clé ou une autre catégorie.</div>}
      </section>

      <section className="discover-creators">
        <div className="discover-section-title"><div><span className="discover-kicker"><UserPlus size={14} /> NOUVEAUX TALENTS</span><h2>Des créateurs à rencontrer</h2></div></div>
        <div className="discover-creator-list">
          {[
            ['Lina Art', '@linaart', 'Illustration & manga', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces'],
            ['Kairo Motion', '@kairomotion', 'Vidéo & animation', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces'],
            ['Mina Creates', '@minacreates', 'Art & histoires', 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=100&h=100&fit=crop&crop=faces'],
          ].map(([name, handle, bio, avatar]) => (
            <div className="discover-creator-card" key={handle}>
              <img src={avatar} alt="" />
              <div><b>{name}</b><small>{handle}</small><p>{bio}</p></div>
              <button className={following.includes(handle) ? 'discover-follow following' : 'discover-follow'} onClick={() => toggleFollow(handle)}>{following.includes(handle) ? 'Suivi' : 'Suivre'}</button>
            </div>
          ))}
        </div>
      </section>

      {selected && <div className="discover-modal-backdrop" onClick={() => setSelected(null)}>
        <div className="discover-modal" role="dialog" aria-modal="true" aria-label={selected.title} onClick={event => event.stopPropagation()}>
          <button className="discover-modal-close" onClick={() => setSelected(null)} aria-label="Fermer"><X size={19} /></button>
          <img src={selected.image} alt="" />
          <div><span className="discover-type modal-type">{selected.type}</span><h2>{selected.title}</h2><p>Une création de {selected.creator}. Les contenus seront reliés aux publications réelles de la communauté dans une prochaine étape.</p><button className="discover-modal-action" onClick={() => toggleFollow(selected.handle)}>{following.includes(selected.handle) ? 'Ne plus suivre' : 'Suivre le créateur'}</button></div>
        </div>
      </div>}
    </div>
  )
}
